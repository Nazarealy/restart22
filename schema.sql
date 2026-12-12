-- Таблиця анкет RESTART 22 (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS responses (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),

  -- 1–15: відповіді
  name           TEXT    NOT NULL,
  age            INTEGER NOT NULL,
  telegram       TEXT    NOT NULL,
  occupation     TEXT    NOT NULL,
  dissatisfied   TEXT    NOT NULL,
  control_score  INTEGER NOT NULL,
  spheres        TEXT    NOT NULL,          -- JSON-масив, напр. ["health","finance"]
  tried_before   TEXT    NOT NULL,
  daily_time     TEXT    NOT NULL,
  readiness      TEXT    NOT NULL,
  why_now        TEXT    NOT NULL,
  chat_role      TEXT    NOT NULL,
  support_style  TEXT    NOT NULL,
  energy_peak    TEXT    NOT NULL,
  setback        TEXT    NOT NULL,
  comm_style     TEXT    NOT NULL,
  consent        INTEGER NOT NULL DEFAULT 1,

  -- поля адмінки
  status         TEXT    NOT NULL DEFAULT 'new',   -- new | approved | waitlist | rejected
  chat_group     TEXT    NOT NULL DEFAULT '',
  admin_note     TEXT    NOT NULL DEFAULT '',
  updated_at     TEXT,

  -- службове
  user_agent     TEXT,
  country        TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_responses_telegram ON responses (lower(telegram));
CREATE INDEX IF NOT EXISTS idx_responses_status ON responses (status);
