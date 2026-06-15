import { Link } from "react-router";
import LeaderboardTable from "~/components/LeaderboardTable";
import { useSweepstakes } from "~/storage/useSweepstakes";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "World Cup 2026 Sweepstakes" },
    { name: "description", content: "Run a World Cup 2026 office sweepstake — no account needed." },
  ];
}

export default function Home() {
  const { leaderboard, state, participants, isLoaded } = useSweepstakes();
  const hasDraw = state.draw !== null;

  if (!hasDraw) {
    return (
      <section className="rounded-2xl border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
        <h1 className="text-2xl font-bold">Welcome to your World Cup sweepstake</h1>
        <p className="mx-auto mt-2 max-w-md text-gray-500">
          Add everyone playing, then draw the 48 teams to split them out. The
          leaderboard updates itself as results come in — all saved right here in
          your browser.
        </p>
        <Link
          to="/setup"
          className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700"
        >
          {participants.length > 0 ? "Run the draw" : "Get started"}
        </Link>
        {!isLoaded && <p className="mt-4 text-xs text-gray-400">Loading tournament data…</p>}
      </section>
    );
  }

  const champion = leaderboard.find((e) => e.hasChampion);
  const topPoints = leaderboard[0]?.totalPoints ?? 0;
  const leaders = leaderboard.filter((e) => e.totalPoints === topPoints && topPoints > 0);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <span className="text-xs text-gray-400">
          Scoring: {state.scoringMode === "cumulative" ? "Cumulative" : "Furthest round"}
        </span>
      </div>

      {champion ? (
        <p className="rounded-lg bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          🏆 <strong>{champion.participant.name}</strong> drew the champions!
        </p>
      ) : (
        leaders.length > 0 && (
          <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            Leading:{" "}
            <strong>{leaders.map((l) => l.participant.name).join(", ")}</strong> on{" "}
            {topPoints} points
          </p>
        )
      )}

      <LeaderboardTable entries={leaderboard} />

      <p className="text-xs text-gray-400">
        Tap a player to see their teams and upcoming matches.
      </p>
    </section>
  );
}
