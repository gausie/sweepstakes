import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SweepstakesProvider, useSweepstakes } from "./useSweepstakes";
import { STORAGE_KEY } from "./schema";

// Teams come from the hardcoded TEAMS constant; only match results are fetched.
// openfootball feed: one finished final where Mexico (id 1) beats Brazil (id 9).
const OF_FEED = {
  name: "World Cup 2026",
  matches: [
    {
      round: "Final",
      num: 104,
      date: "2026-07-19",
      time: "15:00 UTC-4",
      team1: "Mexico",
      team2: "Brazil",
      score: { ft: [2, 0], ht: [1, 0] },
      ground: "New York/New Jersey (East Rutherford)",
    },
  ],
};

function jsonResponse(data: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () => Promise.resolve(data),
  } as Response);
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => jsonResponse(OF_FEED)));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SweepstakesProvider>{children}</SweepstakesProvider>
);

describe("useSweepstakes integration", () => {
  it("loads data, runs a draw, and computes the leaderboard end-to-end", async () => {
    const { result } = renderHook(() => useSweepstakes(), { wrapper });

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.isLoaded).toBe(true);
    expect(result.current.teams).toHaveLength(48);

    act(() => {
      result.current.addParticipant("Alice");
      result.current.addParticipant("Bob");
    });
    expect(result.current.participants).toHaveLength(2);

    act(() => {
      result.current.runDraw();
    });
    expect(result.current.state.draw).not.toBeNull();

    const board = result.current.leaderboard;
    expect(board).toHaveLength(2);
    // Every team is dealt, so the two players share the 48 teams.
    expect(board.reduce((n, e) => n + e.teamIds.length, 0)).toBe(48);
    // Exactly one player drew the champion (Mexico, who won the final).
    expect(board.filter((e) => e.hasChampion)).toHaveLength(1);

    // Persisted to localStorage.
    expect(localStorage.getItem(STORAGE_KEY)).toContain("Alice");
  });

  it("clears the draw when a participant is removed", async () => {
    const { result } = renderHook(() => useSweepstakes(), { wrapper });
    await act(async () => {
      await result.current.refresh();
    });
    act(() => {
      result.current.addParticipant("Alice");
      result.current.addParticipant("Bob");
    });
    act(() => result.current.runDraw());
    expect(result.current.state.draw).not.toBeNull();

    act(() => result.current.removeParticipant(result.current.participants[0].id));
    expect(result.current.state.draw).toBeNull();
  });

  it("round-trips state through export and import", async () => {
    const { result } = renderHook(() => useSweepstakes(), { wrapper });
    await act(async () => {
      await result.current.refresh();
    });
    act(() => {
      result.current.addParticipant("Alice");
      result.current.addParticipant("Bob");
    });
    act(() => result.current.runDraw());

    const exported = result.current.exportState();
    expect(exported).toContain("Alice");
    expect(exported).not.toContain("Mexico"); // cached team data is excluded
    const seed = result.current.state.draw!.seed;

    // Wipe everything, then import the saved file.
    act(() => result.current.reset());
    expect(result.current.participants).toHaveLength(0);

    let outcome: { ok: boolean; error?: string } = { ok: false };
    act(() => {
      outcome = result.current.importState(exported);
    });
    expect(outcome.ok).toBe(true);
    expect(result.current.participants.map((p) => p.name).sort()).toEqual(["Alice", "Bob"]);
    expect(result.current.state.draw?.seed).toBe(seed); // identical draw restored
  });

  it("rejects an import that isn’t a sweepstake export", async () => {
    const { result } = renderHook(() => useSweepstakes(), { wrapper });
    let outcome: { ok: boolean; error?: string } = { ok: true };
    act(() => {
      outcome = result.current.importState('{"hello":"world"}');
    });
    expect(outcome.ok).toBe(false);
    act(() => {
      outcome = result.current.importState("not json");
    });
    expect(outcome.ok).toBe(false);
  });

  it("surfaces an error and keeps working when the feed fails", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network down"))));
    const { result } = renderHook(() => useSweepstakes(), { wrapper });
    await act(async () => {
      await result.current.refresh();
    });
    await waitFor(() => expect(result.current.error).toBe("network down"));
    expect(result.current.isLoaded).toBe(false);
  });
});
