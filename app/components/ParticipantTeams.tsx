import { useSweepstakes } from "~/storage/useSweepstakes";
import type { LeaderboardEntry } from "~/domain/types";
import StatusBadge from "./StatusBadge";
import TeamFlag from "./TeamFlag";

export default function ParticipantTeams({ entry }: { entry: LeaderboardEntry }) {
  const { teamMap } = useSweepstakes();

  // Show the strongest-scoring teams first.
  const ordered = [...entry.breakdown].sort((a, b) => b.points - a.points);

  return (
    <ul className="space-y-2">
      {ordered.map((progress) => {
        const team = teamMap.get(progress.teamId);
        return (
          <li
            key={progress.teamId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
          >
            <div className="flex items-center gap-2">
              <TeamFlag team={team} className="font-medium" />
              {team && <span className="text-xs text-gray-400">Group {team.group}</span>}
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge progress={progress} />
              <span className="text-sm font-semibold tabular-nums">{progress.points} pts</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
