import type { KnockoutRound, MatchType } from "./types";

// The ONE place sweepstakes scoring rules live. Tune freely.
//
// Round progression order. "third" (3rd-place playoff) is deliberately excluded:
// reaching it doesn't grant a new round — those teams already reached "sf". The
// 3rd-place win is rewarded separately via `thirdPlacePlayoffWin`.
export const ROUND_ORDER: MatchType[] = [
  "group",
  "r32",
  "r16",
  "qf",
  "sf",
  "final",
];

// How knockout points accrue:
//  - "cumulative": a team banks the points for EVERY round it advanced through
//    (reaching the final = r32 + r16 + qf + sf + final).
//  - "furthest": a team scores only the value of the furthest round reached.
export type ScoringMode = "cumulative" | "furthest";

export interface ScoringConfig {
  mode: ScoringMode;
  pointsPerGroupWin: number;
  pointsPerGroupDraw: number;
  reachRound: Record<Exclude<KnockoutRound, "third">, number>;
  thirdPlacePlayoffWin: number;
  champion: number;
}

export const SCORING: ScoringConfig = {
  mode: "cumulative",

  // Group stage, per finished group match.
  pointsPerGroupWin: 3,
  pointsPerGroupDraw: 1,

  // Points for reaching each knockout round (see `mode` for how they combine).
  reachRound: {
    r32: 4,
    r16: 8,
    qf: 16,
    sf: 24,
    final: 30,
  },

  // Bonuses on top of the round points.
  thirdPlacePlayoffWin: 4,
  champion: 50,
};

export function roundIndex(round: MatchType): number {
  return ROUND_ORDER.indexOf(round);
}
