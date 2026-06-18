import { Link, useParams } from "react-router";
import ParticipantFixtures from "~/components/ParticipantFixtures";
import ParticipantTeams from "~/components/ParticipantTeams";
import { ordinal } from "~/lib/format";
import { useSweepstakes } from "~/storage/useSweepstakes";
import type { Route } from "./+types/participant";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Player · World Cup 2026 Sweepstakes" }];
}

export default function Participant() {
  const { id } = useParams();
  const { leaderboard } = useSweepstakes();
  const entry = leaderboard.find((e) => e.participant.id === id);

  if (!entry) {
    return (
      <section className="space-y-4">
        <p className="text-gray-500">That player isn’t part of the current draw.</p>
        <Link to="/" className="text-emerald-700 hover:underline dark:text-emerald-400">
          ← Back to leaderboard
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <Link
        to="/"
        className="text-sm text-emerald-700 hover:underline dark:text-emerald-400"
      >
        ← Leaderboard
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {entry.participant.name} {entry.hasChampion && <span title="Drew the champion">👑</span>}
          </h1>
          <p className="text-sm text-gray-500">
            {ordinal(entry.rank)} place · {entry.aliveCount}/{entry.teamIds.length} teams still in
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold tabular-nums">{entry.totalPoints}</div>
          <div className="text-xs text-gray-400">points</div>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-400">Teams</h2>
        <ParticipantTeams entry={entry} />
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-400">Fixtures</h2>
        <ParticipantFixtures entry={entry} />
      </div>
    </section>
  );
}
