CREATE TABLE buyers (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_token_hash text NOT NULL UNIQUE,
  account_id      uuid,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE charts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id   uuid NOT NULL REFERENCES buyers(id),
  birth_date date NOT NULL,
  birth_time text NOT NULL,
  gender     text NOT NULL CHECK (gender IN ('nam', 'nu')),
  options    jsonb NOT NULL DEFAULT '{}',
  consent_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (buyer_id, birth_date, birth_time, gender)
);

CREATE TABLE orders (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       text NOT NULL UNIQUE,
  buyer_id   uuid NOT NULL REFERENCES buyers(id),
  chart_id   uuid NOT NULL REFERENCES charts(id),
  view_year  integer NOT NULL,
  parts      text[] NOT NULL CHECK (cardinality(parts) > 0 AND parts <@ ARRAY['dai_han', 'tieu_han', 'luu_nien']),
  amount     integer NOT NULL CHECK (amount >= 0),
  status     text NOT NULL DEFAULT 'cho' CHECK (status IN ('cho', 'da_tra', 'that_bai', 'huy')),
  paid_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider        text NOT NULL,
  provider_txn_id text NOT NULL,
  amount          integer NOT NULL,
  content         text NOT NULL,
  order_id        uuid REFERENCES orders(id),
  raw             jsonb NOT NULL DEFAULT '{}',
  status          text NOT NULL CHECK (status IN ('khop', 'lech')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_txn_id)
);
