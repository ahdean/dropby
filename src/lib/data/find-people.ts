"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { getSupabase } from "../supabase/client";
import { keys } from "./keys";
import { useSession } from "./session";

/**
 * Finding people on wheet by phone number, and connection requests.
 *
 * Lookups go through find_people_by_phone (exact numbers only, people who
 * allow it, a daily cap); requests through request_connection and friends.
 * See supabase/migrations/20261202000100_find_people.sql.
 */

export type FoundStatus = "connected" | "requested" | "incoming" | "none";

export interface FoundPerson {
  /** As stored: "12025550123". */
  phone: string;
  id: string;
  name: string;
  avatar_url: string | null;
  status: FoundStatus;
}

export interface ConnectionRequest {
  id: string;
  name: string;
  avatar_url: string | null;
  direction: "incoming" | "outgoing";
  created_at: string;
}

export const FIND_NOT_SET_UP = "Finding people isn't switched on yet: the newest database file has to be run in Supabase (see README).";

function isNotSetUp(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === "PGRST202" || error.code === "42883" || error.code === "42703"));
}

function explain(error: { code?: string; message?: string }): Error {
  return new Error(isNotSetUp(error) ? FIND_NOT_SET_UP : (error.message ?? "Something went wrong."));
}

/** "+12025550123" or "(202) 555-0123" → "12025550123", the form lookups answer with. */
export function storedForm(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `1${digits}` : digits;
}

/** Look up who has these numbers (any number of them: sent 500 at a time). */
export async function findPeopleByPhone(phones: string[]): Promise<FoundPerson[]> {
  const unique = [...new Set(phones.map(storedForm))];
  const found: FoundPerson[] = [];
  for (let i = 0; i < unique.length; i += 500) {
    const { data, error } = await getSupabase().rpc("find_people_by_phone", { _phones: unique.slice(i, i + 500) });
    if (error) throw explain(error);
    found.push(...(data as FoundPerson[]));
  }
  return found;
}

/** Requests to me and from me, kept fresh by the bell's live updates. */
export function useConnectionRequests() {
  const query = useQuery({
    queryKey: keys.connectionRequests,
    queryFn: async (): Promise<ConnectionRequest[]> => {
      const { data, error } = await getSupabase().rpc("get_connection_requests");
      if (error) throw error;
      return data as ConnectionRequest[];
    },
    retry: (count, error) => !isNotSetUp(error as { code?: string }) && count < 1,
  });
  const requests = query.data ?? NONE;
  return {
    incoming: useMemo(() => requests.filter((r) => r.direction === "incoming"), [requests]),
    outgoing: useMemo(() => requests.filter((r) => r.direction === "outgoing"), [requests]),
    notSetUp: query.isError && isNotSetUp(query.error as { code?: string }),
  };
}
const NONE: ConnectionRequest[] = [];

export function useRequestActions() {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const refresh = () =>
      Promise.all(
        [keys.connectionRequests, keys.connections, keys.mutuals, keys.profiles, keys.blocks, keys.notifications].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    const supabase = getSupabase();
    return {
      /** Ask to connect: "requested", or "connected" if they'd already asked you. */
      request: async (target: string): Promise<"requested" | "connected"> => {
        const { data, error } = await supabase.rpc("request_connection", { target });
        void refresh();
        if (error) throw explain(error);
        return data as "requested" | "connected";
      },
      /** Yes or no to someone's request. */
      answer: async (from: string, accept: boolean): Promise<void> => {
        const { error } = await supabase.rpc("answer_connection_request", { _from: from, _accept: accept });
        void refresh();
        if (error) throw explain(error);
      },
      cancel: async (to: string): Promise<void> => {
        const { error } = await supabase.rpc("cancel_connection_request", { _to: to });
        void refresh();
        if (error) throw explain(error);
      },
    };
  }, [queryClient]);
}

/** Whether people who have my number can find me (null until known, or before the database file is run). */
export function useFindable() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: keys.findable,
    queryFn: async (): Promise<boolean | null> => {
      const { data, error } = await getSupabase().from("profiles").select("findable").eq("id", userId).single();
      if (error) {
        if (isNotSetUp(error)) return null;
        throw error;
      }
      return (data as { findable: boolean }).findable;
    },
  });
  const update = useMutation({
    mutationFn: async (findable: boolean) => {
      const { error } = await getSupabase().from("profiles").update({ findable }).eq("id", userId);
      if (error) throw explain(error);
    },
    onMutate: (findable) => queryClient.setQueryData(keys.findable, findable),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.findable }),
  });
  return { findable: query.data ?? null, setFindable: update.mutateAsync };
}
