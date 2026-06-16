// Core domain types — framework-free. These are the normalized shapes the rest
// of the app works with. The wire format from the external API is normalized into
// these in app/data/worldcup-api.ts (the single place that knows the API shape).

export type KnockoutRound = "r32" | "r16" | "qf" | "sf" | "third" | "final";
export type MatchType = "group" | KnockoutRound;

export interface Team {
  id: string;
  name: string;
  fifaCode: string; // e.g. "MEX"
  iso2: string; // lowercase, e.g. "mx"
  flag: string; // emoji, e.g. "🇲🇽"
  group: string; // "A".."L"
}

export interface Match {
  id: string;
  type: MatchType;
  matchday: number;
  group: string | null; // null for knockout rounds
  homeTeamId: string | null; // null when unresolved (wire "0")
  awayTeamId: string | null;
  homeLabel: string; // bracket wiring fallback, e.g. "Winner Group A"
  awayLabel: string;
  homeScore: number | null;
  awayScore: number | null;
  finished: boolean;
  kickoff: Date | null;
}

export interface GroupStanding {
  group: string;
  teams: Array<{
    teamId: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    points: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
  }>;
}

// Organiser correction applied over fetched match data, keyed by match id. Lets
// the sweepstake keep scoring if the upstream feed lags or is wrong. Any field
// left undefined falls through to the fetched value.
export interface MatchOverride {
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  finished?: boolean;
}

export interface Participant {
  id: string;
  name: string;
}

export interface Draw {
  seed: number;
  createdAt: number; // epoch ms
  assignments: Record<string, string>; // teamId -> participantId
}

export interface TeamProgress {
  teamId: string;
  groupPoints: number;
  furthestRound: MatchType; // furthest round the team appeared in (resolved)
  eliminated: boolean;
  champion: boolean;
  wonThirdPlace: boolean;
  points: number; // sweepstakes points (see scoring-config)
  nextMatchId: string | null; // earliest upcoming match the team plays in
}

export interface LeaderboardEntry {
  participant: Participant;
  teamIds: string[];
  totalPoints: number;
  aliveCount: number; // teams not yet eliminated
  hasChampion: boolean;
  breakdown: TeamProgress[];
  rank: number; // dense rank (ties share a rank)
}
