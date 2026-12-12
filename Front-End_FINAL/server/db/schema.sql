-- =====================================================================
-- schema.sql: every table (Part 4B of the proposal)
-- =====================================================================
-- Running this DROPS and recreates everything. npm run db:reset runs it
-- and then re-seeds the default decks.
-- ---------------------------------------------------------------------

DROP TABLE IF EXISTS round_answers, rounds, game_players, games, questions, decks, admins CASCADE;

CREATE TABLE admins (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- TEXT id: default decks keep readable ids ("movies"); custom decks get a UUID.
CREATE TABLE decks (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title       TEXT NOT NULL,
  topic       TEXT NOT NULL, -- one of CATEGORIES (decks/validate.ts); the UI calls it "Category"
  description TEXT NOT NULL DEFAULT '',
  is_default  BOOLEAN NOT NULL DEFAULT false,
  owner_id   UUID REFERENCES admins(id) ON DELETE CASCADE, -- NULL for default decks
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE questions (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  text    TEXT NOT NULL,
  "order" INT NOT NULL
);

-- deck_title is a copy, so history survives the deck being deleted.
CREATE TABLE games (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id         TEXT REFERENCES decks(id) ON DELETE SET NULL,
  deck_title      TEXT NOT NULL,
  host_id         UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  played_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  status          TEXT NOT NULL CHECK (status IN ('inProgress', 'completed', 'incomplete')),
  winner_nickname TEXT
);

CREATE TABLE game_players (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id  UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  score    INT NOT NULL DEFAULT 0,
  place    INT
);

-- question_text is a copy with {player} already filled in.
CREATE TABLE rounds (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id        UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  round_number   INT NOT NULL,
  question_text  TEXT NOT NULL,
  turn_player_id UUID NOT NULL REFERENCES game_players(id) ON DELETE CASCADE
);

CREATE TABLE round_answers (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id              UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  player_id             UUID NOT NULL REFERENCES game_players(id) ON DELETE CASCADE,
  text                  TEXT NOT NULL,
  votes                 INT NOT NULL DEFAULT 0,
  is_turn_player_answer BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX ON decks (topic);
CREATE INDEX ON questions (deck_id);
CREATE INDEX ON games (host_id);
