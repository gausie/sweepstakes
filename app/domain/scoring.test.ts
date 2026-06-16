import { describe, expect, it } from "vitest";
import { buildLeaderboard, computeTeamProgress } from "./scoring";
import { SCORING, type ScoringConfig } from "./scoring-config";
import type { Match, MatchType, Participant, Team, Draw } from "./types";

const FURTHEST: ScoringConfig = { ...SCORING, mode: "furthest" };
const CUMULATIVE: ScoringConfig = { ...SCORING, mode: "cumulative" };

function team(id: string, group = "A"): Team {
  return { id, name: `Team ${id}`, fifaCode: id, iso2: "xx", flag: "", group };
}

let matchId = 0;
function match(p: {
  type: MatchType;
  home: string | null;
  away: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  finished?: boolean;
  group?: string | null;
  kickoff?: Date | null;
}): Match {
  matchId += 1;
  return {
    id: String(matchId),
    type: p.type,
    matchday: 1,
    group: p.group ?? (p.type === "group" ? "A" : null),
    homeTeamId: p.home,
    awayTeamId: p.away,
    homeLabel: "",
    awayLabel: "",
    homeScore: p.homeScore ?? null,
    awayScore: p.awayScore ?? null,
    finished: p.finished ?? false,
    kickoff: p.kickoff ?? null,
  };
}

// A finished, fully-played 4-team group where `winnerId` wins all and the other
// listed teams are arranged so the group is "complete".
function finishedGroup(group: string, ids: [string, string, string, string]): Match[] {
  const [a, b, c, d] = ids;
  const pairs: Array<[string, string, number, number]> = [
    [a, b, 1, 0],
    [a, c, 1, 0],
    [a, d, 1, 0],
    [b, c, 0, 0],
    [b, d, 0, 0],
    [c, d, 0, 0],
  ];
  return pairs.map(([h, aw, hs, as_]) =>
    match({ type: "group", group, home: h, away: aw, homeScore: hs, awayScore: as_, finished: true }),
  );
}

describe("computeTeamProgress — group stage", () => {
  it("awards win and draw points", () => {
    const matches = [
      match({ type: "group", home: "1", away: "2", homeScore: 2, awayScore: 0, finished: true }),
      match({ type: "group", home: "1", away: "3", homeScore: 1, awayScore: 1, finished: true }),
      match({ type: "group", home: "1", away: "4", homeScore: 0, awayScore: 0, finished: true, group: "A" }),
    ];
    const p = computeTeamProgress(team("1"), matches);
    expect(p.groupPoints).toBe(SCORING.pointsPerGroupWin + 2 * SCORING.pointsPerGroupDraw);
    expect(p.points).toBe(p.groupPoints);
    expect(p.furthestRound).toBe("group");
  });

  it("ignores unfinished matches", () => {
    const matches = [
      match({ type: "group", home: "1", away: "2", homeScore: 9, awayScore: 0, finished: false }),
    ];
    expect(computeTeamProgress(team("1"), matches).groupPoints).toBe(0);
  });
});

describe("computeTeamProgress — knockout progression", () => {
  it("tracks the furthest round reached and its points (both modes)", () => {
    const matches = [
      match({ type: "r32", home: "1", away: "2", homeScore: 1, awayScore: 0, finished: true }),
      match({ type: "r16", home: "1", away: "3", homeScore: 2, awayScore: 1, finished: true }),
      match({ type: "qf", home: "1", away: "4", homeScore: 0, awayScore: 0, finished: false }), // slotted, not yet played
    ];
    expect(computeTeamProgress(team("1"), matches, FURTHEST).furthestRound).toBe("qf");
    // Furthest: only the QF value.
    expect(computeTeamProgress(team("1"), matches, FURTHEST).points).toBe(SCORING.reachRound.qf);
    // Cumulative: r32 + r16 + qf.
    expect(computeTeamProgress(team("1"), matches, CUMULATIVE).points).toBe(
      SCORING.reachRound.r32 + SCORING.reachRound.r16 + SCORING.reachRound.qf,
    );
    expect(computeTeamProgress(team("1"), matches).eliminated).toBe(false);
  });

  it("detects the champion via the final and awards the bonus", () => {
    const matches = [
      match({ type: "final", home: "1", away: "2", homeScore: 3, awayScore: 1, finished: true }),
    ];
    const winner = computeTeamProgress(team("1"), matches, FURTHEST);
    const loser = computeTeamProgress(team("2"), matches, FURTHEST);
    expect(winner.champion).toBe(true);
    expect(winner.eliminated).toBe(false);
    expect(winner.points).toBe(SCORING.reachRound.final + SCORING.champion);
    expect(loser.champion).toBe(false);
    expect(loser.eliminated).toBe(true); // lost the final
    expect(loser.points).toBe(SCORING.reachRound.final);
  });

  it("scores the third-place playoff independently of the semi-final", () => {
    const matches = [
      match({ type: "sf", home: "1", away: "2", homeScore: 0, awayScore: 1, finished: true }), // team 1 lost SF
      match({ type: "third", home: "1", away: "3", homeScore: 2, awayScore: 0, finished: true }), // team 1 wins 3rd
    ];
    const p = computeTeamProgress(team("1"), matches, FURTHEST);
    expect(p.furthestRound).toBe("sf"); // "third" is not a progression round
    expect(p.wonThirdPlace).toBe(true);
    expect(p.points).toBe(SCORING.reachRound.sf + SCORING.thirdPlacePlayoffWin);
  });

  it("ignores unresolved knockout matches (team id 0 -> null)", () => {
    const matches = [
      match({ type: "r32", home: null, away: null, finished: false }),
      match({ type: "r16", home: null, away: null, finished: false }),
    ];
    const p = computeTeamProgress(team("1"), matches);
    expect(p.furthestRound).toBe("group");
    expect(p.points).toBe(0);
  });

  it("marks a knockout loser as eliminated", () => {
    const matches = [
      match({ type: "r32", home: "1", away: "2", homeScore: 0, awayScore: 1, finished: true }),
    ];
    expect(computeTeamProgress(team("2"), matches).eliminated).toBe(false);
    expect(computeTeamProgress(team("1"), matches).eliminated).toBe(true);
  });
});

describe("computeTeamProgress — group elimination", () => {
  it("eliminates a team that finished its group but is absent from the drawn R32", () => {
    const groupA = finishedGroup("A", ["1", "2", "3", "4"]);
    // R32 bracket drawn; team "4" did not make it, team "1" did.
    const r32 = [
      match({ type: "r32", home: "1", away: "9", finished: false }),
    ];
    const matches = [...groupA, ...r32];
    expect(computeTeamProgress(team("4", "A"), matches).eliminated).toBe(true);
    expect(computeTeamProgress(team("1", "A"), matches).eliminated).toBe(false);
  });

  it("does NOT eliminate on a finished group before the R32 bracket is drawn", () => {
    const groupA = finishedGroup("A", ["1", "2", "3", "4"]);
    expect(computeTeamProgress(team("4", "A"), groupA).eliminated).toBe(false);
  });
});

describe("computeTeamProgress — next match", () => {
  it("returns the earliest upcoming match the team plays in", () => {
    const matches = [
      match({ type: "group", home: "1", away: "2", finished: true, homeScore: 1, awayScore: 0 }),
      match({ type: "group", home: "1", away: "3", finished: false, kickoff: new Date("2026-06-20T18:00:00Z") }),
      match({ type: "group", home: "4", away: "1", finished: false, kickoff: new Date("2026-06-15T18:00:00Z") }),
    ];
    const p = computeTeamProgress(team("1"), matches);
    const next = matches.find((m) => m.id === p.nextMatchId);
    expect(next?.kickoff?.toISOString()).toBe("2026-06-15T18:00:00.000Z");
  });
});

describe("buildLeaderboard", () => {
  const participants: Participant[] = [
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
  ];
  const teams = [team("1"), team("2"), team("3"), team("4")];
  const draw: Draw = {
    seed: 1,
    createdAt: 0,
    assignments: { "1": "alice", "2": "alice", "3": "bob", "4": "bob" },
  };

  it("sorts by points and assigns ranks", () => {
    // Alice's team 1 is champion; Bob's teams do nothing.
    const matches = [
      match({ type: "final", home: "1", away: "5", homeScore: 1, awayScore: 0, finished: true }),
    ];
    const board = buildLeaderboard(participants, draw, teams, matches, FURTHEST);
    expect(board[0].participant.id).toBe("alice");
    expect(board[0].rank).toBe(1);
    expect(board[0].hasChampion).toBe(true);
    expect(board[0].totalPoints).toBe(SCORING.reachRound.final + SCORING.champion);
    expect(board[1].participant.id).toBe("bob");
    expect(board[1].rank).toBe(2);
  });

  it("shares a rank when participants are tied on points", () => {
    const board = buildLeaderboard(participants, draw, teams, []);
    expect(board[0].totalPoints).toBe(0);
    expect(board[1].totalPoints).toBe(0);
    expect(board[0].rank).toBe(1);
    expect(board[1].rank).toBe(1);
  });

  it("skips the rank after a tie (standard competition ranking)", () => {
    const threeParticipants: Participant[] = [
      { id: "alice", name: "Alice" },
      { id: "bob", name: "Bob" },
      { id: "carol", name: "Carol" },
    ];
    const threeDraw: Draw = {
      seed: 1,
      createdAt: 0,
      assignments: { "1": "alice", "2": "carol", "3": "bob" },
    };
    // Alice's and Carol's teams each win in R32 (equal points); Bob's does nothing.
    const matches = [
      match({ type: "r32", home: "1", away: "9", homeScore: 1, awayScore: 0, finished: true }),
      match({ type: "r32", home: "2", away: "10", homeScore: 1, awayScore: 0, finished: true }),
    ];
    const board = buildLeaderboard(threeParticipants, threeDraw, teams, matches, FURTHEST);
    expect(board[0].totalPoints).toBe(board[1].totalPoints);
    expect(board[0].rank).toBe(1);
    expect(board[1].rank).toBe(1);
    expect(board[2].participant.id).toBe("bob");
    expect(board[2].rank).toBe(3);
  });

  it("counts alive teams", () => {
    const matches = [
      match({ type: "r32", home: "1", away: "9", homeScore: 0, awayScore: 1, finished: true }), // team 1 out
    ];
    const board = buildLeaderboard(participants, draw, teams, matches);
    const alice = board.find((e) => e.participant.id === "alice")!;
    expect(alice.aliveCount).toBe(1); // team 2 still alive, team 1 eliminated
  });
});
