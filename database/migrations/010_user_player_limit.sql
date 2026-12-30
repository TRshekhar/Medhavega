-- 010: how many players a user may allow in one contest he organizes.
-- NULL = the server default (MAX_PARTICIPANTS in .env); a number = that user's own limit, set by a super admin.
-- The highest value a super admin may give is MAX_PARTICIPANTS_CEILING in .env (the database allows up to 1000).
-- Safe to run more than once.

ALTER TABLE users ADD COLUMN IF NOT EXISTS max_participants INTEGER;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_max_participants_check;
ALTER TABLE users ADD CONSTRAINT users_max_participants_check CHECK (max_participants IS NULL OR max_participants BETWEEN 2 AND 1000);

-- history.num_participants was limited to 50 players; it now follows the organizer's limit.
DO $$
DECLARE c TEXT;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'history'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%num_participants%'
  LOOP
    EXECUTE format('ALTER TABLE history DROP CONSTRAINT %I', c);
  END LOOP;
END $$;
ALTER TABLE history ADD CONSTRAINT history_num_participants_check CHECK (num_participants BETWEEN 2 AND 1000);
