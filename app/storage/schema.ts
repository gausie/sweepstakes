import type { ScoringMode } from "~/domain/scoring-config";
import type {
  Draw,
  GroupStanding,
  Match,
  MatchOverride,
  Participant,
  Team,
} from "~/domain/types";

// Bump when the persisted shape changes in a non-backward-compatible way and add
// an upgrade branch in `migrate`.
export const SCHEMA_VERSION = 1;

export const STORAGE_KEY = "wg-sweepstakes:v1";

// How long before fetched data is considered stale (30 minutes).
export const STALE_MS = 30 * 60 * 1000;

export interface CachedData {
  teams: Team[];
  matches: Match[];
  standings: GroupStanding[];
  fetchedAt: number; // epoch ms
}

export interface SweepstakesState {
  version: number;
  participants: Participant[];
  draw: Draw | null;
  overrides: Record<string, MatchOverride>;
  scoringMode: ScoringMode;
  cache: CachedData | null;
}

export function defaultState(): SweepstakesState {
  return {
    version: SCHEMA_VERSION,
    participants: [],
    draw: null,
    overrides: {},
    scoringMode: "cumulative",
    cache: null,
  };
}

function reviveCache(raw: unknown): CachedData | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  if (!Array.isArray(c.teams) || !Array.isArray(c.matches)) return null;
  // Match.kickoff is a Date, which JSON serializes to an ISO string — revive it.
  const matches = (c.matches as Match[]).map((m) => ({
    ...m,
    kickoff: m.kickoff ? new Date(m.kickoff) : null,
  }));
  return {
    teams: c.teams as Team[],
    matches,
    standings: Array.isArray(c.standings) ? (c.standings as GroupStanding[]) : [],
    fetchedAt: typeof c.fetchedAt === "number" ? c.fetchedAt : 0,
  };
}

// Turn an arbitrary parsed payload into a valid SweepstakesState. Tolerant of
// missing/old fields so a stale localStorage blob never crashes the app.
export function migrate(raw: unknown): SweepstakesState {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Record<string, unknown>;

  return {
    version: SCHEMA_VERSION,
    participants: Array.isArray(s.participants) ? (s.participants as Participant[]) : base.participants,
    draw: (s.draw as Draw | null) ?? null,
    overrides:
      s.overrides && typeof s.overrides === "object"
        ? (s.overrides as Record<string, MatchOverride>)
        : base.overrides,
    scoringMode: s.scoringMode === "furthest" ? "furthest" : "cumulative",
    cache: reviveCache(s.cache),
  };
}
