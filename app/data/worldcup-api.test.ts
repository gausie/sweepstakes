import { describe, expect, it } from "vitest";
import {
  applyOverrides,
  normalizeGroup,
  normalizeMatch,
  normalizeTeam,
  parseKickoff,
} from "./worldcup-api";
import type { RawGroup, RawMatch, RawTeam } from "./worldcup-api.types";

// Real shapes copied from the live feed.
const RAW_TEAM: RawTeam = {
  _id: { $oid: "679c9c6b5749c4077500ea01" },
  name_en: "Mexico",
  name_fa: "مکزیک",
  flag: "https://flagcdn.com/w80/mx.png",
  fifa_code: "MEX",
  iso2: "MX",
  groups: "A",
  id: "1",
};

const RAW_GROUP_MATCH: RawMatch = {
  id: "1",
  home_team_id: "1",
  away_team_id: "2",
  home_score: "0",
  away_score: "0",
  home_scorers: "null",
  away_scorers: "null",
  group: "A",
  matchday: "1",
  local_date: "06/11/2026 13:00",
  persian_date: "1405-03-21 13:00",
  stadium_id: "1",
  finished: "FALSE",
  time_elapsed: "notstarted",
  type: "group",
};

const RAW_KNOCKOUT_MATCH: RawMatch = {
  id: "73",
  home_team_id: "0",
  away_team_id: "0",
  home_score: "0",
  away_score: "0",
  home_scorers: "null",
  away_scorers: "null",
  group: "R32",
  matchday: "4",
  local_date: "06/28/2026 12:00",
  persian_date: "1405-04-07 12:00",
  stadium_id: "16",
  finished: "FALSE",
  time_elapsed: "notstarted",
  type: "r32",
  home_team_label: "Runner-up Group A",
  away_team_label: "Runner-up Group B",
};

const RAW_GROUP: RawGroup = {
  name: "A",
  teams: [
    { team_id: "1", mp: "3", w: "2", l: "0", d: "1", pts: "7", gf: "5", ga: "2", gd: "3" },
  ],
};

describe("normalizeTeam", () => {
  it("maps wire fields and lowercases iso2", () => {
    expect(normalizeTeam(RAW_TEAM)).toEqual({
      id: "1",
      name: "Mexico",
      fifaCode: "MEX",
      iso2: "mx",
      flagUrl: "https://flagcdn.com/w80/mx.png",
      group: "A",
    });
  });
});

describe("normalizeMatch", () => {
  it("coerces a group match's strings to typed values", () => {
    const m = normalizeMatch(RAW_GROUP_MATCH);
    expect(m.type).toBe("group");
    expect(m.matchday).toBe(1);
    expect(m.group).toBe("A");
    expect(m.homeTeamId).toBe("1");
    expect(m.awayTeamId).toBe("2");
    expect(m.finished).toBe(false);
    expect(m.kickoff).toBeInstanceOf(Date);
  });

  it("maps unresolved knockout team ids (\"0\") to null and keeps labels", () => {
    const m = normalizeMatch(RAW_KNOCKOUT_MATCH);
    expect(m.type).toBe("r32");
    expect(m.group).toBeNull(); // knockout has no group
    expect(m.homeTeamId).toBeNull();
    expect(m.awayTeamId).toBeNull();
    expect(m.homeLabel).toBe("Runner-up Group A");
    expect(m.awayLabel).toBe("Runner-up Group B");
  });

  it("coerces finished/scores on a played match", () => {
    const m = normalizeMatch({
      ...RAW_GROUP_MATCH,
      home_score: "3",
      away_score: "1",
      finished: "TRUE",
    });
    expect(m.finished).toBe(true);
    expect(m.homeScore).toBe(3);
    expect(m.awayScore).toBe(1);
  });
});

describe("parseKickoff", () => {
  it("parses MM/DD/YYYY HH:mm as local time", () => {
    const d = parseKickoff("06/28/2026 12:00")!;
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5); // June (0-indexed)
    expect(d.getDate()).toBe(28);
    expect(d.getHours()).toBe(12);
  });

  it("returns null for unparseable input", () => {
    expect(parseKickoff("")).toBeNull();
    expect(parseKickoff("not a date")).toBeNull();
  });
});

describe("normalizeGroup", () => {
  it("coerces standings numbers", () => {
    const g = normalizeGroup(RAW_GROUP);
    expect(g.group).toBe("A");
    expect(g.teams[0]).toEqual({
      teamId: "1",
      played: 3,
      won: 2,
      drawn: 1,
      lost: 0,
      points: 7,
      goalsFor: 5,
      goalsAgainst: 2,
      goalDifference: 3,
    });
  });
});

describe("applyOverrides", () => {
  it("returns the same array when there are no overrides", () => {
    const matches = [normalizeMatch(RAW_GROUP_MATCH)];
    expect(applyOverrides(matches, {})).toBe(matches);
  });

  it("merges score and finished overrides by match id", () => {
    const matches = [normalizeMatch(RAW_GROUP_MATCH)];
    const out = applyOverrides(matches, {
      "1": { homeScore: 2, awayScore: 0, finished: true },
    });
    expect(out[0].finished).toBe(true);
    expect(out[0].homeScore).toBe(2);
    expect(out[0].awayScore).toBe(0);
    expect(matches[0].finished).toBe(false); // original untouched
  });

  it("can resolve a knockout team id the feed has not filled in yet", () => {
    const matches = [normalizeMatch(RAW_KNOCKOUT_MATCH)];
    const out = applyOverrides(matches, { "73": { homeTeamId: "1", awayTeamId: "5" } });
    expect(out[0].homeTeamId).toBe("1");
    expect(out[0].awayTeamId).toBe("5");
  });
});
