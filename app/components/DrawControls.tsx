import clsx from "clsx";
import { useSweepstakes } from "~/storage/useSweepstakes";
import type { ScoringMode } from "~/domain/scoring-config";

const MODES: { value: ScoringMode; label: string; hint: string }[] = [
  {
    value: "cumulative",
    label: "Cumulative",
    hint: "Bank points for every knockout round a team advances through.",
  },
  {
    value: "furthest",
    label: "Furthest round",
    hint: "Score only the value of the furthest round a team reaches.",
  },
];

export default function DrawControls() {
  const { participants, teams, state, runDraw, setScoringMode } = useSweepstakes();
  const hasDraw = state.draw !== null;
  const canDraw = participants.length > 0 && teams.length > 0;

  function handleDraw() {
    if (hasDraw && !window.confirm("Re-draw will reshuffle all teams and reset the current assignments. Continue?")) {
      return;
    }
    runDraw();
  }

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <div>
        <h3 className="mb-2 text-sm font-semibold">Scoring</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODES.map((mode) => (
            <label
              key={mode.value}
              className={clsx(
                "cursor-pointer rounded-lg border p-3 text-sm transition-colors",
                state.scoringMode === mode.value
                  ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                  : "border-gray-200 hover:border-gray-300 dark:border-gray-800",
              )}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="scoring-mode"
                  checked={state.scoringMode === mode.value}
                  onChange={() => setScoringMode(mode.value)}
                />
                <span className="font-medium">{mode.label}</span>
              </div>
              <p className="mt-1 text-xs text-gray-500">{mode.hint}</p>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDraw}
          disabled={!canDraw}
          className={clsx(
            "rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors",
            canDraw ? "bg-emerald-600 hover:bg-emerald-700" : "cursor-not-allowed bg-gray-300",
          )}
        >
          {hasDraw ? "Re-draw teams" : "Run the draw"}
        </button>
        {teams.length === 0 && (
          <span className="text-xs text-gray-500">Waiting for team data to load…</span>
        )}
        {participants.length === 0 && teams.length > 0 && (
          <span className="text-xs text-gray-500">Add at least one player first.</span>
        )}
      </div>
    </div>
  );
}
