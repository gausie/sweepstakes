import clsx from "clsx";
import { roundLabel } from "~/lib/format";
import type { TeamProgress } from "~/domain/types";

// A compact status pill for a single team's run in the tournament.
export default function StatusBadge({ progress }: { progress: TeamProgress }) {
  let label: string;
  let tone: string;

  if (progress.champion) {
    label = "👑 Champion";
    tone = "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  } else if (progress.eliminated) {
    label = `Out · ${roundLabel(progress.furthestRound)}`;
    tone = "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400";
  } else {
    label = `Alive · ${roundLabel(progress.furthestRound)}`;
    tone = "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  }

  return (
    <span className={clsx("inline-block rounded-full px-2 py-0.5 text-xs font-medium", tone)}>
      {label}
    </span>
  );
}
