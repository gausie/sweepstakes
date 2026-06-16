// The SINGLE place that understands the external World Cup data feed. We fetch
// live match results from openfootball/worldcup.json and turn its name-keyed
// wire shape (see worldcup-api.types.ts) into the app's normalized domain types.
// Team metadata (ids, flags, groups) is the hardcoded TEAMS constant — openfootball
// has no team ids, so we bridge its team *names* to our ids with a name index.

import { TEAMS } from "~/data/teams";
import type { Match, MatchOverride, MatchType, Team } from "~/domain/types";
import type { OfFeed, OfMatch } from "./worldcup-api.types";

export const ENDPOINTS = {
  matches:
    "https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json",
} as const;

// openfootball names that differ from our canonical TEAMS names. Keyed by the
// normalized openfootball spelling -> our team name.
const NAME_ALIASES: Record<string, string> = {
  "bosnia & herzegovina": "Bosnia and Herzegovina",
  "dr congo": "Democratic Republic of the Congo",
  usa: "United States",
};

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

// name (or alias) -> team id. Built from the hardcoded TEAMS list.
export function buildNameIndex(teams: readonly Team[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const t of teams) index.set(normalizeName(t.name), t.id);
  for (const [alias, canonical] of Object.entries(NAME_ALIASES)) {
    const id = index.get(normalizeName(canonical));
    if (id) index.set(alias, id);
  }
  return index;
}

function resolveTeamId(
  raw: string,
  nameIndex: Map<string, string>,
): string | null {
  return nameIndex.get(normalizeName(raw)) ?? null;
}

const ROUND_TYPES: Record<string, MatchType> = {
  "round of 32": "r32",
  "round of 16": "r16",
  "quarter-final": "qf",
  "semi-final": "sf",
  "match for third place": "third",
  final: "final",
};

// Group matches carry a `group`; everything else is a knockout round we map by name.
export function roundToType(round: string, group: string | undefined): MatchType {
  if (group) return "group";
  return ROUND_TYPES[round.trim().toLowerCase()] ?? "group";
}

// openfootball time is "HH:mm UTC±H" (explicit offset) — build an absolute instant.
export function parseKickoff(date: string, time: string): Date | null {
  const m = time.match(/^(\d{1,2}):(\d{2})\s+UTC([+-]\d{1,2})$/);
  if (!m) return null;
  const [, hh, min, offset] = m;
  const sign = offset[0];
  const hours = String(Math.abs(Number(offset))).padStart(2, "0");
  const iso = `${date}T${hh.padStart(2, "0")}:${min}:00${sign}${hours}:00`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Stable id: knockout matches have a FIFA `num`; group matches don't, but each
// group pair meets exactly once, so the sorted team ids identify them uniquely.
function matchId(raw: OfMatch, homeId: string | null, awayId: string | null): string {
  if (raw.num !== undefined) return `ko-${raw.num}`;
  const a = homeId ?? raw.team1;
  const b = awayId ?? raw.team2;
  return `grp-${[a, b].sort().join("-")}`;
}

// Prettify an unresolved knockout slot code into a human bracket label.
export function placeholderLabel(code: string): string {
  const pos = code.match(/^([12])([A-L])$/);
  if (pos) {
    const [, rank, group] = pos;
    return `${rank === "1" ? "Winner" : "Runner-up"} Group ${group}`;
  }
  const wl = code.match(/^([WL])(\d+)$/);
  if (wl) {
    const [, kind, num] = wl;
    return `${kind === "W" ? "Winner" : "Loser"} of match ${num}`;
  }
  return code;
}

function normalizeSide(
  raw: string,
  nameIndex: Map<string, string>,
): { id: string | null; label: string } {
  const id = resolveTeamId(raw, nameIndex);
  return id ? { id, label: "" } : { id: null, label: placeholderLabel(raw) };
}

export function normalizeMatch(
  raw: OfMatch,
  nameIndex: Map<string, string>,
): Match {
  const type = roundToType(raw.round, raw.group);
  const home = normalizeSide(raw.team1, nameIndex);
  const away = normalizeSide(raw.team2, nameIndex);
  const played = Array.isArray(raw.score?.ft) && raw.score.ft.length === 2;
  const matchdayMatch = raw.round.match(/Matchday\s+(\d+)/i);
  return {
    id: matchId(raw, home.id, away.id),
    type,
    matchday: matchdayMatch ? Number(matchdayMatch[1]) : 0,
    group: type === "group" && raw.group ? raw.group.replace(/^Group\s+/i, "") : null,
    homeTeamId: home.id,
    awayTeamId: away.id,
    homeLabel: home.label,
    awayLabel: away.label,
    homeScore: played ? raw.score!.ft[0] : null,
    awayScore: played ? raw.score!.ft[1] : null,
    finished: played,
    kickoff: parseKickoff(raw.date, raw.time),
  };
}

// Apply organiser overrides on top of fetched matches. Returns a new array.
export function applyOverrides(
  matches: Match[],
  overrides: Record<string, MatchOverride>,
): Match[] {
  if (!overrides || Object.keys(overrides).length === 0) return matches;
  return matches.map((m) => {
    const o = overrides[m.id];
    if (!o) return m;
    return {
      ...m,
      homeTeamId: o.homeTeamId !== undefined ? o.homeTeamId : m.homeTeamId,
      awayTeamId: o.awayTeamId !== undefined ? o.awayTeamId : m.awayTeamId,
      homeScore: o.homeScore !== undefined ? o.homeScore : m.homeScore,
      awayScore: o.awayScore !== undefined ? o.awayScore : m.awayScore,
      finished: o.finished !== undefined ? o.finished : m.finished,
    };
  });
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function fetchMatches(): Promise<Match[]> {
  const feed = await fetchJson<OfFeed>(ENDPOINTS.matches);
  const nameIndex = buildNameIndex(TEAMS);
  return feed.matches.map((m) => normalizeMatch(m, nameIndex));
}

export interface WorldCupData {
  teams: Team[];
  matches: Match[];
  standings: never[];
}

export async function fetchWorldCupData(): Promise<WorldCupData> {
  const matches = await fetchMatches();
  // Teams are a build-time constant; standings are unused (scoring derives
  // everything from matches), so we don't fetch either.
  return { teams: TEAMS, matches, standings: [] };
}
