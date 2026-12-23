CREATE TABLE rate_hits (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash      text NOT NULL,
  action       text NOT NULL,
  window_start timestamptz NOT NULL,
  count        integer NOT NULL CHECK (count >= 0),
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ip_hash, action, window_start)
);
