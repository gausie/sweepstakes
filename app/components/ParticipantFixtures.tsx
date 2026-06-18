import { useSweepstakes } from "~/storage/useSweepstakes";
import type { LeaderboardEntry } from "~/domain/types";
import MatchRow from "./MatchRow";

export default function ParticipantFixtures({ entry }: { entry: LeaderboardEntry }) {
  const { teamMap, matches } = useSweepstakes();
  const rosterIds = new Set(entry.teamIds);

  // Every match a roster team plays in, results first then upcoming. Matches
  // with no kickoff (unresolved knockout slots) sort to the end.
  const relevant = matches
    .filter(
      (m) =>
        (m.homeTeamId && rosterIds.has(m.homeTeamId)) ||
        (m.awayTeamId && rosterIds.has(m.awayTeamId)),
    )
    .sort((a, b) => {
      const at = a.kickoff?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bt = b.kickoff?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return at - bt || Number(a.id) - Number(b.id);
    });

  if (relevant.length === 0) {
    return <p className="text-sm text-gray-500">No fixtures yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {relevant.map((match) => (
        <li key={match.id}>
          <MatchRow match={match} teamMap={teamMap} highlightTeamIds={rosterIds} />
        </li>
      ))}
    </ul>
  );
}
