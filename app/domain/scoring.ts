import { teamsByParticipant } from "./draw";
import { ROUND_ORDER, SCORING, type ScoringConfig, roundIndex } from "./scoring-config";
import type {
  KnockoutRound,
  LeaderboardEntry,
  Match,
  MatchType,
  Participant,
  Draw,
  Team,
  TeamProgress,
} from "./types";

function isResolved(m: Match): boolean {
  return m.homeTeamId !== null && m.awayTeamId !== null;
}

function playsIn(m: Match, teamId: string): boolean {
  return m.homeTeamId === teamId || m.awayTeamId === teamId;
}

type Outcome = "win" | "loss" | "draw" | "unknown";

// Result of a finished, resolved match from one team's perspective. Knockout
// ties with equal scores are "unknown" (penalties aren't in the data) and never
// count as a win or a loss.
function outcomeFor(m: Match, teamId: string): Outcome {
  if (!m.finished || m.homeScore === null || m.awayScore === null) return "unknown";
  if (!playsIn(m, teamId)) return "unknown";
  const own = m.homeTeamId === teamId ? m.homeScore : m.awayScore;
  const opp = m.homeTeamId === teamId ? m.awayScore : m.homeScore;
  if (own > opp) return "win";
  if (own < opp) return "loss";
  return "draw";
}

export function computeTeamProgress(
  team: Team,
  matches: Match[],
  config: ScoringConfig = SCORING,
): TeamProgress {
  const played = matches.filter((m) => isResolved(m) && playsIn(m, team.id));

  // Group points from finished group matches.
  let groupPoints = 0;
  for (const m of played) {
    if (m.type !== "group" || !m.finished) continue;
    const outcome = outcomeFor(m, team.id);
    if (outcome === "win") groupPoints += config.pointsPerGroupWin;
    else if (outcome === "draw") groupPoints += config.pointsPerGroupDraw;
  }

  // Furthest round reached = highest ROUND_ORDER round the team appears in as a
  // resolved participant (whether or not that match has been played yet).
  let furthestRound: MatchType = "group";
  for (const m of played) {
    const idx = roundIndex(m.type);
    if (idx > roundIndex(furthestRound)) furthestRound = m.type;
  }

  const champion = played.some((m) => m.type === "final" && outcomeFor(m, team.id) === "win");
  const wonThirdPlace = played.some(
    (m) => m.type === "third" && outcomeFor(m, team.id) === "win",
  );

  // Elimination: lost a knockout match, or finished the group stage without
  // reaching the Round of 32 (only once the R32 bracket has actually been drawn,
  // to avoid false positives during the gap between groups and knockouts).
  const lostKnockout = played.some(
    (m) => m.type !== "group" && outcomeFor(m, team.id) === "loss",
  );
  const groupMatches = matches.filter((m) => m.type === "group" && m.group === team.group);
  const groupComplete = groupMatches.length > 0 && groupMatches.every((m) => m.finished);
  const bracketDrawn = matches.some((m) => m.type === "r32" && isResolved(m));
  const reachedR32 = played.some((m) => m.type === "r32");
  const eliminatedInGroup = groupComplete && bracketDrawn && !reachedR32;
  const eliminated = !champion && (lostKnockout || eliminatedInGroup);

  // Points: group + knockout round points (cumulative or furthest) + bonuses.
  let points = groupPoints;
  const furthestIdx = roundIndex(furthestRound);
  if (furthestIdx > 0) {
    if (config.mode === "cumulative") {
      for (const round of ROUND_ORDER) {
        if (round === "group") continue;
        if (roundIndex(round) <= furthestIdx) {
          points += config.reachRound[round as Exclude<KnockoutRound, "third">];
        }
      }
    } else {
      points += config.reachRound[furthestRound as Exclude<KnockoutRound, "third">];
    }
  }
  if (wonThirdPlace) points += config.thirdPlacePlayoffWin;
  if (champion) points += config.champion;

  // Next upcoming match the team is scheduled to play.
  const upcoming = played
    .filter((m) => !m.finished)
    .sort((a, b) => {
      const at = a.kickoff?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bt = b.kickoff?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return at - bt || Number(a.id) - Number(b.id);
    });

  return {
    teamId: team.id,
    groupPoints,
    furthestRound,
    eliminated,
    champion,
    wonThirdPlace,
    points,
    nextMatchId: upcoming[0]?.id ?? null,
  };
}

export function buildLeaderboard(
  participants: Participant[],
  draw: Draw,
  teams: Team[],
  matches: Match[],
  config: ScoringConfig = SCORING,
): LeaderboardEntry[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const byParticipant = teamsByParticipant(draw);

  const entries: Omit<LeaderboardEntry, "rank">[] = participants.map((participant) => {
    const teamIds = byParticipant[participant.id] ?? [];
    const breakdown = teamIds
      .map((id) => teamMap.get(id))
      .filter((t): t is Team => t !== undefined)
      .map((t) => computeTeamProgress(t, matches, config));

    return {
      participant,
      teamIds,
      breakdown,
      totalPoints: breakdown.reduce((sum, b) => sum + b.points, 0),
      aliveCount: breakdown.filter((b) => !b.eliminated).length,
      hasChampion: breakdown.some((b) => b.champion),
    };
  });

  entries.sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.aliveCount - a.aliveCount ||
      a.participant.name.localeCompare(b.participant.name),
  );

  // Standard competition rank: ties on totalPoints share a rank, the next rank skips.
  let lastPoints: number | null = null;
  let rank = 0;
  return entries.map((entry, index) => {
    if (entry.totalPoints !== lastPoints) {
      rank = index + 1;
      lastPoints = entry.totalPoints;
    }
    return { ...entry, rank };
  });
}

export const KNOCKOUT_ROUNDS: KnockoutRound[] = ["r32", "r16", "qf", "sf", "third", "final"];
export { ROUND_ORDER };
