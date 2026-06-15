import { formatKickoff, roundLabel } from "~/lib/format";
import type { Match, Team } from "~/domain/types";
import TeamFlag from "./TeamFlag";

interface Props {
  match: Match;
  teamMap: Map<string, Team>;
  highlightTeamId?: string;
}

function side(match: Match, which: "home" | "away", teamMap: Map<string, Team>) {
  const teamId = which === "home" ? match.homeTeamId : match.awayTeamId;
  const label = which === "home" ? match.homeLabel : match.awayLabel;
  const team = teamId ? teamMap.get(teamId) : undefined;
  if (team) return <TeamFlag team={team} />;
  // Unresolved knockout slot — show the bracket label ("Winner Group A" etc).
  return <span className="text-gray-500">{label || "TBC"}</span>;
}

export default function MatchRow({ match, teamMap }: Props) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-800">
      <div className="flex min-w-0 flex-1 items-center gap-2">{side(match, "home", teamMap)}</div>
      <div className="shrink-0 text-center">
        {match.finished && match.homeScore !== null && match.awayScore !== null ? (
          <span className="font-semibold tabular-nums">
            {match.homeScore}–{match.awayScore}
          </span>
        ) : (
          <span className="text-xs text-gray-500">{formatKickoff(match.kickoff)}</span>
        )}
        <div className="text-[10px] uppercase tracking-wide text-gray-400">
          {roundLabel(match.type)}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        {side(match, "away", teamMap)}
      </div>
    </div>
  );
}
