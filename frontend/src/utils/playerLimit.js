import { contest } from '../content/contest.js';

const setup = contest.dashboard.setup;

// How many players one multi-device contest of this user may hold (API.md: user.maxParticipants).
// Test: all players. Versus: both teams together, so each team gets half of it.
export function playerLimit(user) {
  const limit = Number(user?.maxParticipants);
  return Number.isInteger(limit) && limit >= 2 ? limit : setup.playerLimits.max;
}

export function testMax(user) {
  return Math.min(setup.playerLimits.max, playerLimit(user));
}

export function teamMax(user) {
  return Math.max(setup.teamLimits.min, Math.min(setup.teamLimits.max, Math.floor(playerLimit(user) / 2)));
}

// A default that is above the user's limit is lowered to it (a saved default can predate a lower limit).
export function clampSetup(setup, user) {
  const next = { ...setup };
  const test = Number(next.maxParticipants);
  if (Number.isFinite(test) && test > testMax(user)) next.maxParticipants = String(testMax(user));
  const team = Number(next.teamSize);
  if (Number.isFinite(team) && team > teamMax(user)) next.teamSize = String(teamMax(user));
  return next;
}
