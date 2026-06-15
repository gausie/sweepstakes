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
      {team.flagUrl ? (
        <img
          src={team.flagUrl}
          alt=""
          width={28}
          height={20}
          loading="lazy"
          className="h-5 w-7 shrink-0 rounded-sm object-cover ring-1 ring-black/10"
        />
      ) : (
        <span className="inline-block h-5 w-7 rounded-sm bg-gray-200" />
      )}
      {showName && <span className="truncate">{team.name}</span>}
    </span>
  );
}
