"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { applyAction, initialState, normalizeState, RuleError, type Action, type AdventureState } from "../adventure/state";
import { getSupabase } from "../supabase/client";
import { useSession } from "./session";

/**
 * Adventures: reading them, live updates, and saving moves.
 *
 * A move is applied with the game's rules (lib/adventure/state.ts) and saved
 * only if nobody else saved in between (the version number). If the other
 * player got there first, the newest state is fetched and the same move is
 * applied to it, a few times at most.
 */

export interface AdventureRow {
  id: string;
  created_by: string;
  partner_id: string;
  status: "invited" | "active" | "ended";
  state: unknown;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface LogLine {
  id: string;
  user_id: string;
  kind: string;
  summary: string;
  created_at: string;
}

const KEYS = {
  all: ["adventures"] as const,
  log: (id: string) => ["adventures", id, "log"] as const,
};

export function isAdventuresNotSetUp(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  return Boolean(e && (e.code === "PGRST205" || e.code === "42P01" || /adventure/i.test(e.message ?? "")));
}

export const ADVENTURES_NOT_SET_UP = "Adventures aren't switched on yet: the newest database file has to be run in Supabase (see README).";

const COLUMNS = "id, created_by, partner_id, status, state, version, created_at, updated_at";

/** All the viewer's adventures (row-level security keeps it to theirs), kept live. */
export function useAdventures() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: KEYS.all,
    queryFn: async (): Promise<AdventureRow[]> => {
      const { data, error } = await getSupabase().from("adventures").select(COLUMNS).order("updated_at", { ascending: false });
      if (error) throw error;
      return data as AdventureRow[];
    },
    retry: (count, error) => !isAdventuresNotSetUp(error) && count < 1,
  });

  // Live: the other player's moves appear as they happen. (A channel of its own, so a missing table only affects this.)
  useEffect(() => {
    const supabase = getSupabase();
    const channel = supabase
      .channel("adventure-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "adventures" }, () => {
        void queryClient.invalidateQueries({ queryKey: KEYS.all });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "adventure_log" }, (payload) => {
        const id = (payload.new as { adventure_id?: string }).adventure_id;
        if (id) void queryClient.invalidateQueries({ queryKey: KEYS.log(id) });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    adventures: query.data ?? EMPTY,
    isLoading: query.isLoading,
    notSetUp: query.isError && isAdventuresNotSetUp(query.error),
    isError: query.isError,
  };
}
const EMPTY: AdventureRow[] = [];

/** The other player in an adventure. */
export function partnerOf(row: Pick<AdventureRow, "created_by" | "partner_id">, me: string): string {
  return row.created_by === me ? row.partner_id : row.created_by;
}

/** An adventure's state, made whole. */
export function stateOf(row: AdventureRow): AdventureState {
  return normalizeState(row.state, [row.created_by, row.partner_id]);
}

export function useAdventureLog(id: string | null) {
  const query = useQuery({
    queryKey: KEYS.log(id ?? ""),
    enabled: Boolean(id),
    queryFn: async (): Promise<LogLine[]> => {
      const { data, error } = await getSupabase()
        .from("adventure_log")
        .select("id, user_id, kind, summary, created_at")
        .eq("adventure_id", id!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as LogLine[];
    },
  });
  return query.data ?? NO_LINES;
}
const NO_LINES: LogLine[] = [];

function explain(error: { code?: string; message?: string }): Error {
  if (isAdventuresNotSetUp(error) && error.code !== "P0001") return new Error(ADVENTURES_NOT_SET_UP);
  return new Error(error.message ?? "Couldn't save that.");
}

export function useAdventureActions(myName: string, partnerName = "") {
  const queryClient = useQueryClient();
  const { userId } = useSession();
  return useMemo(() => {
    const refresh = () => queryClient.invalidateQueries({ queryKey: KEYS.all });
    const patch = (row: AdventureRow) =>
      queryClient.setQueryData<AdventureRow[]>(KEYS.all, (old) => (old ? old.map((r) => (r.id === row.id ? row : r)) : old));
    const fetchRow = async (id: string): Promise<AdventureRow> => {
      const { data, error } = await getSupabase().from("adventures").select(COLUMNS).eq("id", id).single();
      if (error) throw explain(error);
      return data as AdventureRow;
    };

    return {
      /** Start a new adventure with a friend: under way at once (the friend is told). */
      start: async (partnerId: string): Promise<string> => {
        const supabase = getSupabase();
        let { data, error } = await supabase.from("adventures").insert({ partner_id: partnerId, status: "active" }).select("id").single();
        // A database without the newest file only allows invitations: start it as one.
        if (error?.code === "42501") ({ data, error } = await supabase.from("adventures").insert({ partner_id: partnerId, status: "invited" }).select("id").single());
        if (error || !data) throw explain(error ?? {});
        void refresh();
        return data.id as string;
      },

      /** Say yes to an invitation (from before adventures started right away): the adventure begins. */
      accept: async (row: AdventureRow): Promise<void> => {
        const state = initialState([row.created_by, row.partner_id]);
        const { error } = await getSupabase()
          .from("adventures")
          .update({ status: "active", state, version: row.version + 1 })
          .eq("id", row.id)
          .eq("version", row.version);
        void refresh();
        if (error) throw explain(error);
      },

      /** Decline an invitation, cancel one, or leave an adventure (it's deleted for both). */
      remove: async (id: string): Promise<void> => {
        queryClient.setQueryData<AdventureRow[]>(KEYS.all, (old) => (old ? old.filter((r) => r.id !== id) : old));
        const { error } = await getSupabase().from("adventures").delete().eq("id", id);
        void refresh();
        if (error) throw explain(error);
      },

      /**
       * Make a move. Returns the summary line. Throws a RuleError (words for
       * the player) when the rules don't allow it.
       */
      act: async (row: AdventureRow, action: Action): Promise<string> => {
        let current = row;
        for (let attempt = 0; attempt < 4; attempt++) {
          const partner = partnerOf(current, userId);
          const { state, summary, quiet } = applyAction(stateOf(current), userId, partner, action);
          const { data, error } = await getSupabase()
            .from("adventures")
            .update({ state, version: current.version + 1 })
            .eq("id", current.id)
            .eq("version", current.version)
            .select(COLUMNS);
          if (error && error.code !== "40001") throw explain(error);
          if (!error && data && data.length === 1) {
            patch(data[0] as AdventureRow);
            const line = summary.replaceAll("{me}", myName || "Someone").replaceAll("{partner}", partnerName || "their friend");
            const kind = action.type === "story-answer" ? "story" : action.type;
            // The log is for reading back (and tells the other player); a failure here doesn't undo the move.
            // Small moves (moving furniture, wallpaper) aren't logged.
            if (!quiet)
              void getSupabase()
              .from("adventure_log")
              .insert({ adventure_id: current.id, kind, summary: line.length > 300 ? `${line.slice(0, 299)}…` : line })
              .then(() => queryClient.invalidateQueries({ queryKey: KEYS.log(current.id) }));
            return line;
          }
          // Someone else saved first: try again on the newest state.
          current = await fetchRow(current.id);
        }
        throw new RuleError("The adventure is busy: try again in a moment.");
      },
    };
  }, [myName, partnerName, queryClient, userId]);
}
