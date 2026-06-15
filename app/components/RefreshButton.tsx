import clsx from "clsx";
import { relativeTime } from "~/lib/format";
import { useSweepstakes } from "~/storage/useSweepstakes";

export default function RefreshButton() {
  const { refresh, refreshing, lastUpdated, isStale, error } = useSweepstakes();

  return (
    <div className="flex items-center gap-2 text-xs text-gray-500">
      <span>
        {error
          ? "Couldn’t update — showing saved results"
          : lastUpdated
            ? `Updated ${relativeTime(lastUpdated)}`
            : "No results loaded yet"}
      </span>
      <button
        type="button"
        onClick={() => void refresh()}
        disabled={refreshing}
        className={clsx(
          "rounded-md border px-2 py-1 font-medium transition-colors",
          isStale && !refreshing
            ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950"
            : "border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800",
          refreshing && "cursor-not-allowed opacity-60",
        )}
      >
        {refreshing ? "Refreshing…" : "Refresh"}
      </button>
    </div>
  );
}
