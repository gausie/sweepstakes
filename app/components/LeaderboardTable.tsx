import clsx from "clsx";
import { Link } from "react-router";
import { ordinal } from "~/lib/format";
import type { LeaderboardEntry } from "~/domain/types";

const medal = ["🥇", "🥈", "🥉"];

export default function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900">
          <tr>
            <th className="px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Player</th>
            <th className="px-3 py-2 text-center font-medium">Teams alive</th>
            <th className="px-3 py-2 text-right font-medium">Points</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.participant.id}
              className="border-t border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
            >
              <td className="px-3 py-2 text-gray-500">
                {entry.rank <= 3 ? (
                  <span title={ordinal(entry.rank)}>{medal[entry.rank - 1]}</span>
                ) : (
                  ordinal(entry.rank)
                )}
              </td>
              <td className="px-3 py-2">
                <Link
                  to={`/participant/${entry.participant.id}`}
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  {entry.participant.name}
                </Link>
                {entry.hasChampion && <span className="ml-1" title="Drew the champion">👑</span>}
              </td>
              <td className="px-3 py-2 text-center tabular-nums">
                <span className={clsx(entry.aliveCount === 0 && "text-gray-400")}>
                  {entry.aliveCount}/{entry.teamIds.length}
                </span>
              </td>
              <td className="px-3 py-2 text-right font-semibold tabular-nums">
                {entry.totalPoints}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
