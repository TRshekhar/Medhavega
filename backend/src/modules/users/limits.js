const { env } = require('../../config/env');
const { query } = require('../../db/pool');
const { AppError } = require('../../utils/AppError');
const { capacityOf } = require('../contests/settings');

/**
 * How many players one contest of a user may hold. A user's own value (set by a super admin) wins; without one the
 * server default MAX_PARTICIPANTS applies. Nothing goes above MAX_PARTICIPANTS_CEILING, which protects the server.
 */
const effectiveLimit = (stored) => Math.min(stored ?? env.MAX_PARTICIPANTS, env.MAX_PARTICIPANTS_CEILING);

async function playerLimitOf(userId, db = { query }) {
  const { rows } = await db.query('SELECT max_participants FROM users WHERE user_id = $1', [userId]);
  return effectiveLimit(rows[0]?.max_participants ?? null);
}

/** Throws when the contest (already normalized settings) has more seats than the organizer is allowed. */
function assertWithinLimit(type, settings, limit) {
  const seats = capacityOf(type, settings);
  if (seats > limit) {
    throw new AppError(403, `Your limit is ${limit} players per contest. This contest allows ${seats}.`, 'PLAYER_LIMIT', { limit, requested: seats });
  }
}

module.exports = { effectiveLimit, playerLimitOf, assertWithinLimit };
