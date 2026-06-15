import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { applyOverrides, fetchWorldCupData } from "~/data/worldcup-api";
import { runDraw as computeDraw, teamsByParticipant } from "~/domain/draw";
import { buildLeaderboard } from "~/domain/scoring";
import { SCORING, type ScoringMode } from "~/domain/scoring-config";
import type {
  LeaderboardEntry,
  Match,
  MatchOverride,
  Participant,
  Team,
} from "~/domain/types";
import {
  SCHEMA_VERSION,
  STALE_MS,
  STORAGE_KEY,
  defaultState,
  migrate,
  type SweepstakesState,
} from "./schema";
import { useLocalStorage } from "./useLocalStorage";

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export interface SweepstakesContextValue {
  state: SweepstakesState;
  participants: Participant[];
  teams: Team[];
  matches: Match[]; // with organiser overrides applied
  teamMap: Map<string, Team>;
  leaderboard: LeaderboardEntry[];
  lastUpdated: number | null;
  isStale: boolean;
  isLoaded: boolean;
  refreshing: boolean;
  error: string | null;

  addParticipant: (name: string) => void;
  removeParticipant: (id: string) => void;
  runDraw: () => void;
  clearDraw: () => void;
  setScoringMode: (mode: ScoringMode) => void;
  setOverride: (matchId: string, override: MatchOverride | null) => void;
  refresh: () => Promise<void>;
  reset: () => void;

  exportState: () => string;
  importState: (raw: string) => { ok: boolean; error?: string };

  teamsForParticipant: (participantId: string) => string[];
}

// The portion of state worth sharing/backing up — players, the draw, scoring
// choice and any overrides. The cached results feed is excluded: it's large and
// re-fetched on load.
interface ShareableState {
  version: number;
  participants: Participant[];
  draw: SweepstakesState["draw"];
  overrides: SweepstakesState["overrides"];
  scoringMode: ScoringMode;
}

const SweepstakesContext = createContext<SweepstakesContextValue | null>(null);

export function SweepstakesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useLocalStorage<SweepstakesState>(
    STORAGE_KEY,
    defaultState(),
    { migrate },
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teams = state.cache?.teams ?? [];
  const rawMatches = state.cache?.matches ?? [];

  const matches = useMemo(
    () => applyOverrides(rawMatches, state.overrides),
    [rawMatches, state.overrides],
  );

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const leaderboard = useMemo(() => {
    if (!state.draw) return [];
    return buildLeaderboard(state.participants, state.draw, teams, matches, {
      ...SCORING,
      mode: state.scoringMode,
    });
  }, [state.draw, state.participants, teams, matches, state.scoringMode]);

  const addParticipant = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        participants: [...prev.participants, { id: makeId(), name: trimmed }],
      }));
    },
    [setState],
  );

  const removeParticipant = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        participants: prev.participants.filter((p) => p.id !== id),
        // Removing someone invalidates an existing draw (assignments point at ids).
        draw: null,
      }));
    },
    [setState],
  );

  const runDraw = useCallback(() => {
    setState((prev) => {
      const teamIds = (prev.cache?.teams ?? []).map((t) => t.id);
      if (teamIds.length === 0 || prev.participants.length === 0) return prev;
      const draw = computeDraw(
        teamIds,
        prev.participants.map((p) => p.id),
      );
      return { ...prev, draw };
    });
  }, [setState]);

  const clearDraw = useCallback(() => {
    setState((prev) => ({ ...prev, draw: null }));
  }, [setState]);

  const setScoringMode = useCallback(
    (mode: ScoringMode) => setState((prev) => ({ ...prev, scoringMode: mode })),
    [setState],
  );

  const setOverride = useCallback(
    (matchId: string, override: MatchOverride | null) => {
      setState((prev) => {
        const next = { ...prev.overrides };
        if (override === null) delete next[matchId];
        else next[matchId] = override;
        return { ...prev, overrides: next };
      });
    },
    [setState],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const data = await fetchWorldCupData();
      setState((prev) => ({
        ...prev,
        cache: { ...data, fetchedAt: Date.now() },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load results");
    } finally {
      setRefreshing(false);
    }
  }, [setState]);

  const reset = useCallback(() => setState(defaultState()), [setState]);

  const exportState = useCallback((): string => {
    const shareable: ShareableState = {
      version: SCHEMA_VERSION,
      participants: state.participants,
      draw: state.draw,
      overrides: state.overrides,
      scoringMode: state.scoringMode,
    };
    return JSON.stringify(shareable, null, 2);
  }, [state.participants, state.draw, state.overrides, state.scoringMode]);

  const importState = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return { ok: false, error: "That file isn’t valid JSON." };
      }
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !Array.isArray((parsed as Record<string, unknown>).participants)
      ) {
        return { ok: false, error: "This doesn’t look like a sweepstake export." };
      }
      const migrated = migrate(parsed);
      // Keep the already-loaded results; the export never carries them.
      setState((prev) => ({ ...migrated, cache: prev.cache }));
      return { ok: true };
    },
    [setState],
  );

  const teamsForParticipant = useCallback(
    (participantId: string) =>
      state.draw ? teamsByParticipant(state.draw)[participantId] ?? [] : [],
    [state.draw],
  );

  const lastUpdated = state.cache?.fetchedAt ?? null;
  const value: SweepstakesContextValue = {
    state,
    participants: state.participants,
    teams,
    matches,
    teamMap,
    leaderboard,
    lastUpdated,
    isStale: lastUpdated === null || Date.now() - lastUpdated > STALE_MS,
    isLoaded: state.cache !== null,
    refreshing,
    error,
    addParticipant,
    removeParticipant,
    runDraw,
    clearDraw,
    setScoringMode,
    setOverride,
    refresh,
    reset,
    exportState,
    importState,
    teamsForParticipant,
  };

  return <SweepstakesContext value={value}>{children}</SweepstakesContext>;
}

export function useSweepstakes(): SweepstakesContextValue {
  const ctx = useContext(SweepstakesContext);
  if (!ctx) {
    throw new Error("useSweepstakes must be used within a SweepstakesProvider");
  }
  return ctx;
}
