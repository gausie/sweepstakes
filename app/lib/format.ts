import type { MatchType } from "~/domain/types";

const ROUND_LABELS: Record<MatchType, string> = {
  group: "Group stage",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarter-final",
  sf: "Semi-final",
  third: "Third-place play-off",
  final: "Final",
};

export function roundLabel(type: MatchType): string {
  return ROUND_LABELS[type] ?? type;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatKickoff(date: Date | null): string {
  if (!date) return "TBC";
  return dateFormat.format(date);
}

// "just now" / "5 minutes ago" / "2 hours ago" / "3 days ago".
export function relativeTime(from: number, now: number = Date.now()): string {
  const seconds = Math.round((now - from) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}
