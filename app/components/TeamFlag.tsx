import clsx from "clsx";
import type { Team } from "~/domain/types";

interface Props {
  team: Team | undefined;
  className?: string;
  showName?: boolean;
}

// A team flag with optional name. Falls back gracefully when the team is unknown
// (e.g. an unresolved knockout slot).
export default function TeamFlag({ team, className, showName = true }: Props) {
  if (!team) {
    return <span className={clsx("text-gray-400", className)}>TBC</span>;
  }
  return (
    <span className={clsx("inline-flex items-center gap-2", className)}>
      <span className="shrink-0 text-lg leading-none" aria-hidden>
        {team.flag || "🏳️"}
      </span>
      {showName && <span className="truncate">{team.name}</span>}
    </span>
  );
}
