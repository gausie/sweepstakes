import { Link } from "react-router";
import DrawControls from "~/components/DrawControls";
import ImportExport from "~/components/ImportExport";
import ParticipantList from "~/components/ParticipantList";
import TeamFlag from "~/components/TeamFlag";
import { useSweepstakes } from "~/storage/useSweepstakes";
import type { Route } from "./+types/setup";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Setup & draw · World Cup 2026 Sweepstakes" }];
}

export default function Setup() {
  const { participants, state, teamMap, teamsForParticipant, reset } = useSweepstakes();
  const hasDraw = state.draw !== null;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Setup &amp; draw</h1>
        <p className="mt-1 text-sm text-gray-500">
          Add every player, pick how you want to score, then draw the teams.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ParticipantList />
        <DrawControls />
      </div>

      <ImportExport />

      {hasDraw && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">The draw</h2>
            <Link
              to="/"
              className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              View leaderboard →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {participants.map((p) => {
              const teamIds = teamsForParticipant(p.id);
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-semibold">{p.name}</h3>
                    <span className="text-xs text-gray-400">{teamIds.length} teams</span>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {teamIds.map((id) => (
                      <li key={id}>
                        <TeamFlag team={teamMap.get(id)} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset everything — players, draw and saved results?")) reset();
          }}
          className="text-xs text-gray-400 hover:text-red-600"
        >
          Reset the whole sweepstake
        </button>
      </div>
    </section>
  );
}
