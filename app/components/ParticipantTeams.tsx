import { useSweepstakes } from "~/storage/useSweepstakes";
import type { LeaderboardEntry } from "~/domain/types";
import MatchRow from "./MatchRow";
import StatusBadge from "./StatusBadge";
import TeamFlag from "./TeamFlag";

export default function ParticipantTeams({ entry }: { entry: LeaderboardEntry }) {
  const { teamMap, matches } = useSweepstakes();

  // Show the strongest-scoring teams first.
  const ordered = [...entry.breakdown].sort((a, b) => b.points - a.points);

  return (
    <ul className="space-y-3">
      {ordered.map((progress) => {
        const team = teamMap.get(progress.teamId);
        const nextMatch = progress.nextMatchId
          ? matches.find((m) => m.id === progress.nextMatchId)
          : undefined;
        return (
          <li
            key={progress.teamId}
            className="space-y-2 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TeamFlag team={team} className="font-medium" />
                {team && (
                  <span className="text-xs text-gray-400">Group {team.group}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge progress={progress} />
                <span className="text-sm font-semibold tabular-nums">
                  {progress.points} pts
                </span>
              </div>
            </div>
            {nextMatch && (
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-gray-400">Next match</p>
                <MatchRow match={nextMatch} teamMap={teamMap} highlightTeamId={progress.teamId} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
