import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SweepstakesProvider, useSweepstakes } from "./useSweepstakes";
import { STORAGE_KEY } from "./schema";

// Minimal raw feed: 4 teams, one finished final where team "1" beats "2".
const RAW_TEAMS = ["1", "2", "3", "4"].map((id) => ({
  name_en: `Team ${id}`,
  flag: "",
  fifa_code: id,
  iso2: "xx",
  groups: "A",
  id,
}));

const RAW_MATCHES = [
  {
    id: "100",
    home_team_id: "1",
    away_team_id: "2",
    home_score: "2",
    away_score: "0",
    group: "FINAL",
    matchday: "9",
    local_date: "07/19/2026 15:00",
    stadium_id: "1",
    finished: "TRUE",
    type: "final",
    home_team_label: "Winner A",
    away_team_label: "Winner B",
  },
];

function jsonResponse(data: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () => Promise.resolve(data),
  } as Response);
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (url.includes("teams")) return jsonResponse(RAW_TEAMS);
      if (url.includes("matches")) return jsonResponse(RAW_MATCHES);
      return jsonResponse([]); // groups
    }),
  );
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
    expect(result.current.teams).toHaveLength(4);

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
    // Every team is dealt, so the two players share the 4 teams.
    expect(board.reduce((n, e) => n + e.teamIds.length, 0)).toBe(4);
    // Exactly one player drew the champion (team 1).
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
    expect(exported).not.toContain("Team 1"); // cached results are excluded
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
