"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cleanAnswers, noAnswers, type Answers } from "../personality/score";
import { getSupabase } from "../supabase/client";
import { keys } from "./keys";
import { useSession } from "./session";

/**
 * A person's answers to the owl and the alpaca (src/lib/personality), kept
 * on their account so the results are the same in every adventure. Private
 * unless shared with the friends they're on adventures with.
 *
 * Before the database file for this (20261203000100_personality.sql) has
 * been run, your own answers are kept on this device instead, and moved to
 * your account once it's there.
 */
export interface Personality {
  answers: Answers;
  shared: boolean;
  /** Kept on this device only (the database isn't set up for it yet). */
  local: boolean;
}

const localKey = (userId: string) => `wheet-nature:${userId}`;

function readLocal(userId: string): Answers {
  try {
    return cleanAnswers(JSON.parse(localStorage.getItem(localKey(userId)) ?? "{}"));
  } catch {
    return noAnswers();
  }
}

function writeLocal(userId: string, answers: Answers) {
  try {
    localStorage.setItem(localKey(userId), JSON.stringify(answers));
  } catch {
    // Private browsing or full: answers just aren't kept.
  }
}

const isEmpty = (a: Answers) => !Object.keys(a.owl).length && !Object.keys(a.type).length && !Object.keys(a.ennea).length;

/** The table isn't there yet (the database file hasn't been run). */
function missingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || /personalities/.test(error.message ?? "");
}

/** Someone's answers: your own (always), or a friend's (if they share them with you; otherwise null). */
export function usePersonality(userId: string | null | undefined) {
  const { userId: me } = useSession();
  const own = userId === me;
  return useQuery({
    queryKey: keys.personality(userId ?? "none"),
    enabled: Boolean(userId),
    queryFn: async (): Promise<Personality | null> => {
      const { data, error } = await getSupabase().from("personalities").select("answers, shared").eq("user_id", userId!).maybeSingle();
      if (error) {
        if (own && missingTable(error)) return { answers: readLocal(me), shared: false, local: true };
        if (!own) return null;
        throw error;
      }
      if (!data) {
        if (!own) return null;
        // Answers kept on this device from before: move them to the account.
        const local = readLocal(me);
        if (!isEmpty(local)) await getSupabase().from("personalities").upsert({ user_id: me, answers: local, shared: false, updated_at: new Date().toISOString() });
        return { answers: local, shared: false, local: false };
      }
      return { answers: cleanAnswers(data.answers), shared: Boolean(data.shared), local: false };
    },
  });
}

/** Save your answers (and whether you share them). */
export function useSavePersonality() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (next: { answers: Answers; shared: boolean }) => {
      queryClient.setQueryData<Personality | null>(keys.personality(userId), (old) => ({ ...next, local: old?.local ?? false }));
      const { error } = await getSupabase().from("personalities").upsert({ user_id: userId, answers: next.answers, shared: next.shared, updated_at: new Date().toISOString() });
      if (error) {
        if (missingTable(error)) {
          writeLocal(userId, next.answers);
          const kept: Personality = { answers: next.answers, shared: false, local: true };
          queryClient.setQueryData<Personality | null>(keys.personality(userId), kept);
          return;
        }
        throw error;
      }
    },
    onError: () => queryClient.invalidateQueries({ queryKey: keys.personality(userId) }),
  });
}
