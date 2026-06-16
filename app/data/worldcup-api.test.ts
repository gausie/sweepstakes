import { describe, expect, it } from "vitest";
import { TEAMS } from "~/data/teams";
import {
  applyOverrides,
  buildNameIndex,
  normalizeMatch,
  parseKickoff,
  placeholderLabel,
} from "./worldcup-api";
import type { OfMatch } from "./worldcup-api.types";

const nameIndex = buildNameIndex(TEAMS);

// Real shapes copied from openfootball/worldcup.json (2026).
const PLAYED_GROUP_MATCH: OfMatch = {
  round: "Matchday 2",
  date: "2026-06-12",
  time: "18:00 UTC-4",
  team1: "Paraguay",
  team2: "USA", // openfootball spelling — resolved via alias
  score: { ft: [3, 1], ht: [1, 0] },
  group: "Group D",
  ground: "Atlanta",
};

const UNPLAYED_GROUP_MATCH: OfMatch = {
  round: "Matchday 1",
  date: "2026-06-11",
  time: "13:00 UTC-6",
  team1: "Mexico",
  team2: "South Africa",
  group: "Group A",
  ground: "Mexico City",
};

const KNOCKOUT_MATCH: OfMatch = {
  round: "Round of 32",
  num: 73,
  date: "2026-06-28",
  time: "12:00 UTC-7",
  team1: "2A",
  team2: "2B",
  ground: "Los Angeles (Inglewood)",
};

describe("buildNameIndex", () => {
  it("maps canonical names and the openfootball aliases to ids", () => {
    expect(nameIndex.get("mexico")).toBe("1");
    expect(nameIndex.get("usa")).toBe("13"); // alias -> United States
    expect(nameIndex.get("bosnia & herzegovina")).toBe("6");
    expect(nameIndex.get("dr congo")).toBe("42");
  });
});

describe("normalizeMatch", () => {
  it("resolves a played group match (incl. an aliased name) with scores", () => {
    const m = normalizeMatch(PLAYED_GROUP_MATCH, nameIndex);
    expect(m.type).toBe("group");
    expect(m.matchday).toBe(2);
    expect(m.group).toBe("D");
    expect(m.homeTeamId).toBe("14"); // Paraguay
    expect(m.awayTeamId).toBe("13"); // USA -> United States
    expect(m.finished).toBe(true);
    expect(m.homeScore).toBe(3);
    expect(m.awayScore).toBe(1);
    expect(m.kickoff).toBeInstanceOf(Date);
    expect(m.id).toBe("grp-13-14"); // stable, sorted team ids
  });

  it("treats a scoreless group match as not finished", () => {
    const m = normalizeMatch(UNPLAYED_GROUP_MATCH, nameIndex);
    expect(m.finished).toBe(false);
    expect(m.homeScore).toBeNull();
    expect(m.awayScore).toBeNull();
  });

  it("maps unresolved knockout placeholders to null ids and bracket labels", () => {
    const m = normalizeMatch(KNOCKOUT_MATCH, nameIndex);
    expect(m.type).toBe("r32");
    expect(m.group).toBeNull();
    expect(m.homeTeamId).toBeNull();
    expect(m.awayTeamId).toBeNull();
    expect(m.homeLabel).toBe("Runner-up Group A");
    expect(m.awayLabel).toBe("Runner-up Group B");
    expect(m.id).toBe("ko-73");
  });

  it("resolves a knockout match once openfootball fills in real names", () => {
    const m = normalizeMatch(
      { ...KNOCKOUT_MATCH, team1: "Mexico", team2: "Brazil" },
      nameIndex,
    );
    expect(m.homeTeamId).toBe("1");
    expect(m.awayTeamId).toBe("9");
    expect(m.homeLabel).toBe("");
  });
});

describe("parseKickoff", () => {
  it("parses date + 'HH:mm UTC±H' into an absolute instant", () => {
    const d = parseKickoff("2026-06-28", "12:00 UTC-7")!;
    // 12:00 at UTC-7 == 19:00 UTC
    expect(d.toISOString()).toBe("2026-06-28T19:00:00.000Z");
  });

  it("returns null for unparseable input", () => {
    expect(parseKickoff("2026-06-28", "")).toBeNull();
    expect(parseKickoff("not a date", "12:00 UTC-7")).toBeNull();
  });
});

describe("placeholderLabel", () => {
  it("prettifies group-position and winner/loser slot codes", () => {
    expect(placeholderLabel("1A")).toBe("Winner Group A");
    expect(placeholderLabel("2B")).toBe("Runner-up Group B");
    expect(placeholderLabel("W99")).toBe("Winner of match 99");
    expect(placeholderLabel("L101")).toBe("Loser of match 101");
    expect(placeholderLabel("???")).toBe("???");
  });
});

describe("applyOverrides", () => {
  it("returns the same array when there are no overrides", () => {
    const matches = [normalizeMatch(UNPLAYED_GROUP_MATCH, nameIndex)];
    expect(applyOverrides(matches, {})).toBe(matches);
  });

  it("merges score and finished overrides by match id", () => {
    const matches = [normalizeMatch(UNPLAYED_GROUP_MATCH, nameIndex)];
    const id = matches[0].id;
    const out = applyOverrides(matches, {
      [id]: { homeScore: 2, awayScore: 0, finished: true },
    });
    expect(out[0].finished).toBe(true);
    expect(out[0].homeScore).toBe(2);
    expect(out[0].awayScore).toBe(0);
    expect(matches[0].finished).toBe(false); // original untouched
  });

  it("can resolve a knockout team id the feed has not filled in yet", () => {
    const matches = [normalizeMatch(KNOCKOUT_MATCH, nameIndex)];
    const out = applyOverrides(matches, { "ko-73": { homeTeamId: "1", awayTeamId: "5" } });
    expect(out[0].homeTeamId).toBe("1");
    expect(out[0].awayTeamId).toBe("5");
  });
});
