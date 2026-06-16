// Raw wire shape from the openfootball/worldcup.json feed (the 2026 file). This
// is the ONLY external feed the app fetches at runtime, and only for match
// results — team metadata is the hardcoded TEAMS constant (see data/teams.ts).
// These types are internal to the data layer; the rest of the app only sees the
// normalized domain types.

export interface OfScore {
  ft: number[]; // full-time [home, away]
  ht?: number[]; // half-time
}

export interface OfMatch {
  round: string; // "Matchday 1".."Matchday 17" | "Round of 32" | "Quarter-final" | "Final" | ...
  num?: number; // FIFA match number — present on knockout matches only
  date: string; // "2026-06-11"
  time: string; // "13:00 UTC-6" — clock + explicit offset
  team1: string; // real name for group matches; bracket placeholder ("2A","W99","L101") until resolved
  team2: string;
  score?: OfScore; // present only once the match has been played
  group?: string; // "Group A".."Group L"; absent/null for knockout
  ground?: string;
}

export interface OfFeed {
  name: string;
  matches: OfMatch[];
}
