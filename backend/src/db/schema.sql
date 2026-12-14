-- Safe to run many times (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(60)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,            -- bcrypt hash, never the real password
  address       VARCHAR(400),
  role          VARCHAR(20)  NOT NULL DEFAULT 'USER'
                CHECK (role IN ('ADMIN', 'USER', 'STORE_OWNER')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Email must be unique, ignoring upper/lower case
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS stores (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  address    VARCHAR(400),
  owner_id   INT REFERENCES users(id) ON DELETE SET NULL,   -- a STORE_OWNER user
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS stores_email_unique ON stores (LOWER(email));
CREATE INDEX IF NOT EXISTS stores_owner_idx ON stores (owner_id);

CREATE TABLE IF NOT EXISTS ratings (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  store_id   INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  rating     INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, store_id)                       -- one rating per user per store
);
CREATE INDEX IF NOT EXISTS ratings_store_idx ON ratings (store_id);
