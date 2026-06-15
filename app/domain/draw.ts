import { mulberry32, randomSeed, shuffle } from "./rng";
import type { Draw } from "./types";

// Distribute teams across participants as evenly as possible.
//
// Inputs are sorted before seeding so the result depends only on the *set* of
// teams/participants and the seed, never on the order they were passed in. Teams
// are shuffled with a seeded PRNG, then dealt round-robin into participant slots
// — round-robin guarantees bucket sizes differ by at most one with no remainder
// arithmetic.
//
// Same (teams, participants, seed) -> identical assignment, so a stored seed
// re-derives the exact same draw.
export function computeAssignments(
  teamIds: readonly string[],
  participantIds: readonly string[],
  seed: number,
): Record<string, string> {
  const assignments: Record<string, string> = {};
  if (participantIds.length === 0) return assignments;

  const teams = [...teamIds].sort();
  const participants = [...participantIds].sort();
  const rng = mulberry32(seed);
  const shuffled = shuffle(teams, rng);

  shuffled.forEach((teamId, index) => {
    assignments[teamId] = participants[index % participants.length];
  });

  return assignments;
}

// Build a full Draw record (seed + timestamp + assignments) for a fresh draw.
export function runDraw(
  teamIds: readonly string[],
  participantIds: readonly string[],
  options: { seed?: number; createdAt?: number } = {},
): Draw {
  const seed = options.seed ?? randomSeed();
  return {
    seed,
    createdAt: options.createdAt ?? Date.now(),
    assignments: computeAssignments(teamIds, participantIds, seed),
  };
}

// Invert a draw's assignments into participantId -> teamIds[].
export function teamsByParticipant(draw: Draw): Record<string, string[]> {
  const byParticipant: Record<string, string[]> = {};
  for (const [teamId, participantId] of Object.entries(draw.assignments)) {
    (byParticipant[participantId] ??= []).push(teamId);
  }
  return byParticipant;
}
