import { describe, expect, it } from "vitest";
import { computeAssignments, runDraw, teamsByParticipant } from "./draw";

const teamIds = Array.from({ length: 48 }, (_, i) => String(i + 1));
const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);

function bucketSizes(assignments: Record<string, string>): number[] {
  const counts = new Map<string, number>();
  for (const pid of Object.values(assignments)) {
    counts.set(pid, (counts.get(pid) ?? 0) + 1);
  }
  return [...counts.values()];
}

describe("computeAssignments", () => {
  it("assigns every team exactly once", () => {
    const a = computeAssignments(teamIds, people(8), 42);
    expect(Object.keys(a).sort()).toEqual([...teamIds].sort());
  });

  it("is deterministic — same seed re-derives the identical draw", () => {
    expect(computeAssignments(teamIds, people(8), 42)).toEqual(
      computeAssignments(teamIds, people(8), 42),
    );
  });

  it("changes the draw when the seed changes", () => {
    const a = computeAssignments(teamIds, people(8), 1);
    const b = computeAssignments(teamIds, people(8), 2);
    expect(a).not.toEqual(b);
  });

  it("does not depend on input order", () => {
    const ordered = computeAssignments(teamIds, people(7), 99);
    const reversed = computeAssignments(
      [...teamIds].reverse(),
      [...people(7)].reverse(),
      99,
    );
    expect(ordered).toEqual(reversed);
  });

  it.each([5, 7, 8, 13])("splits 48 teams across %i people within one", (n) => {
    const sizes = bucketSizes(computeAssignments(teamIds, people(n), 3));
    expect(sizes).toHaveLength(n);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(sizes.reduce((s, v) => s + v, 0)).toBe(48);
  });

  it("returns nothing when there are no participants", () => {
    expect(computeAssignments(teamIds, [], 1)).toEqual({});
  });
});

describe("runDraw", () => {
  it("captures the seed and timestamp and matches computeAssignments", () => {
    const draw = runDraw(teamIds, people(6), { seed: 77, createdAt: 1000 });
    expect(draw.seed).toBe(77);
    expect(draw.createdAt).toBe(1000);
    expect(draw.assignments).toEqual(computeAssignments(teamIds, people(6), 77));
  });
});

describe("teamsByParticipant", () => {
  it("inverts assignments into participant -> teams", () => {
    const draw = runDraw(["1", "2", "3", "4"], ["a", "b"], { seed: 5, createdAt: 0 });
    const byPerson = teamsByParticipant(draw);
    const all = Object.values(byPerson).flat().sort();
    expect(all).toEqual(["1", "2", "3", "4"]);
    expect(Object.keys(byPerson).sort()).toEqual(["a", "b"]);
  });
});
