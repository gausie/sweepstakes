// Raw wire shapes from the rezarahiminia/worldcup2026 public JSON files.
// EVERYTHING here is string-typed (the feed stores numbers and booleans as
// strings). These types are internal to the data layer — the rest of the app
// only ever sees the normalized domain types. Do not import these elsewhere.

export interface RawTeam {
  _id?: { $oid: string };
  name_en: string;
  name_fa?: string;
  flag: string;
  fifa_code: string;
  iso2: string;
  groups: string; // single group letter, e.g. "A"
  id: string;
}

export interface RawMatch {
  _id?: { $oid: string };
  id: string;
  home_team_id: string; // "0" until resolved
  away_team_id: string;
  home_score: string;
  away_score: string;
  home_scorers?: string; // literal string "null" when empty — NOT JSON null
  away_scorers?: string;
  group: string; // "A".."L", or "R32"/"FINAL"/... for knockout
  matchday: string;
  local_date: string; // "MM/DD/YYYY HH:mm"
  persian_date?: string;
  stadium_id: string;
  finished: string; // "TRUE" | "FALSE"
  time_elapsed?: string;
  type: string; // "group" | "r32" | "r16" | "qf" | "sf" | "third" | "final"
  home_team_label?: string;
  away_team_label?: string;
}

export interface RawGroupTeam {
  team_id: string;
  mp: string;
  w: string;
  l: string;
  d: string;
  pts: string;
  gf: string;
  ga: string;
  gd: string;
}

export interface RawGroup {
  _id?: { $oid: string };
  name: string;
  teams: RawGroupTeam[];
}
