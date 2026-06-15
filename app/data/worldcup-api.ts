// The SINGLE place that understands the external World Cup data feed. Everything
// here turns the string-typed wire shapes (see worldcup-api.types.ts) into the
// app's normalized domain types. Nothing outside this module should know the raw
// field names or that the feed encodes numbers/booleans as strings.

import type {
  GroupStanding,
  Match,
  MatchOverride,
  MatchType,
  Team,
} from "~/domain/types";
import type { RawGroup, RawMatch, RawTeam } from "./worldcup-api.types";

const RAW_BASE =
  "https://raw.githubusercontent.com/rezarahiminia/worldcup2026/main";

export const ENDPOINTS = {
  teams: `${RAW_BASE}/football.teams.json`,
  matches: `${RAW_BASE}/football.matches.json`,
  groups: `${RAW_BASE}/worldcup2026.groups.json`,
} as const;

const KNOCKOUT_TYPES = new Set<MatchType>(["r32", "r16", "qf", "sf", "third", "final"]);

function asMatchType(raw: string): MatchType {
  const t = raw.toLowerCase();
  if (t === "group" || KNOCKOUT_TYPES.has(t as MatchType)) return t as MatchType;
  return "group"; // defensive fallback for any unexpected value
}

// Team id "0" (and empty/missing) means "not yet resolved" in knockout matches.
function normalizeTeamId(raw: string | undefined): string | null {
  if (!raw || raw === "0") return null;
  return raw;
}

function normalizeScore(raw: string | undefined): number | null {
  if (raw === undefined || raw === "" || raw === "null") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

// Parse the feed's "MM/DD/YYYY HH:mm" local-time format explicitly — passing this
// straight to `new Date()` is unreliable across engines.
export function parseKickoff(raw: string | undefined): Date | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const [, mm, dd, yyyy, hh, min] = m;
  const date = new Date(
    Number(yyyy),
    Number(mm) - 1,
    Number(dd),
    Number(hh),
    Number(min),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeTeam(raw: RawTeam): Team {
  return {
    id: raw.id,
    name: raw.name_en,
    fifaCode: raw.fifa_code,
    iso2: (raw.iso2 ?? "").toLowerCase(),
    flagUrl: raw.flag,
    group: raw.groups,
  };
}

export function normalizeMatch(raw: RawMatch): Match {
  const type = asMatchType(raw.type);
  return {
    id: raw.id,
    type,
    matchday: Number(raw.matchday) || 0,
    group: type === "group" ? raw.group : null,
    homeTeamId: normalizeTeamId(raw.home_team_id),
    awayTeamId: normalizeTeamId(raw.away_team_id),
    homeLabel: raw.home_team_label ?? "",
    awayLabel: raw.away_team_label ?? "",
    homeScore: normalizeScore(raw.home_score),
    awayScore: normalizeScore(raw.away_score),
    finished: String(raw.finished).toUpperCase() === "TRUE",
    kickoff: parseKickoff(raw.local_date),
  };
}

export function normalizeGroup(raw: RawGroup): GroupStanding {
  return {
    group: raw.name,
    teams: raw.teams.map((t) => ({
      teamId: t.team_id,
      played: Number(t.mp) || 0,
      won: Number(t.w) || 0,
      drawn: Number(t.d) || 0,
      lost: Number(t.l) || 0,
      points: Number(t.pts) || 0,
      goalsFor: Number(t.gf) || 0,
      goalsAgainst: Number(t.ga) || 0,
      goalDifference: Number(t.gd) || 0,
    })),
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

export async function fetchTeams(): Promise<Team[]> {
  const raw = await fetchJson<RawTeam[]>(ENDPOINTS.teams);
  return raw.map(normalizeTeam);
}

export async function fetchMatches(): Promise<Match[]> {
  const raw = await fetchJson<RawMatch[]>(ENDPOINTS.matches);
  return raw.map(normalizeMatch);
}

export async function fetchStandings(): Promise<GroupStanding[]> {
  const raw = await fetchJson<RawGroup[]>(ENDPOINTS.groups);
  return raw.map(normalizeGroup);
}

export interface WorldCupData {
  teams: Team[];
  matches: Match[];
  standings: GroupStanding[];
}

export async function fetchWorldCupData(): Promise<WorldCupData> {
  const [teams, matches, standings] = await Promise.all([
    fetchTeams(),
    fetchMatches(),
    fetchStandings(),
  ]);
  return { teams, matches, standings };
}
