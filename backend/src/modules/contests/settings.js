const { z } = require('zod');
const { env } = require('../../config/env');

const DEFAULT_TEAM_NAMES = ['Team A', 'Team B'];
// What the schema accepts is the server ceiling; the organizer's own limit is checked on top (users/limits.js).
const MAX_TEAM_SIZE = Math.floor(env.MAX_PARTICIPANTS_CEILING / 2);
const maxTeamSize = (limit) => Math.floor(limit / 2);

const teamName = z.string().trim().min(1).max(30);

/** What an organizer may send (REST create/update and the live `admin:updateSettings` event). */
const settingsInput = z
  .object({
    teamSize: z.number().int().min(1).max(MAX_TEAM_SIZE),              // versus: players per team
    maxParticipants: z.number().int().min(2).max(env.MAX_PARTICIPANTS_CEILING), // test: total players
    teamNames: z.tuple([teamName, teamName]),
    otherTeamCanAnswer: z.boolean(), // versus: may the other team still answer after one team did?
    lockTeammates: z.boolean(),      // versus MCQ: lock teammates once one member answered
    autoAdvance: z.boolean(),        // true: next question after a 3-2-1 count; false: organizer clicks next
  })
  .partial()
  .strict();

/**
 * Fills defaults and keeps only the keys that make sense for the contest type.
 * `limit` is the organizer's player limit; without a value given, a contest is sized to it.
 */
function normalizeSettings(type, raw = {}, limit = env.MAX_PARTICIPANTS) {
  const base = { autoAdvance: raw.autoAdvance ?? true };
  if (type === 'versus') {
    return {
      ...base,
      teamSize: raw.teamSize ?? Math.min(5, maxTeamSize(limit)),
      teamNames: raw.teamNames ?? DEFAULT_TEAM_NAMES,
      otherTeamCanAnswer: raw.otherTeamCanAnswer ?? true,
      lockTeammates: raw.lockTeammates ?? true,
    };
  }
  return { ...base, maxParticipants: raw.maxParticipants ?? limit };
}

/** Total seats excluding the organizer (stored in history.num_participants). */
const capacityOf = (type, s) => (type === 'versus' ? s.teamSize * 2 : s.maxParticipants);

module.exports = { DEFAULT_TEAM_NAMES, MAX_TEAM_SIZE, settingsInput, normalizeSettings, capacityOf };
