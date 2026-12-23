CREATE TABLE entitlements (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chart_id   uuid NOT NULL REFERENCES charts(id),
  view_year  integer NOT NULL,
  part       text NOT NULL CHECK (part IN ('dai_han', 'tieu_han', 'luu_nien')),
  order_id   uuid NOT NULL REFERENCES orders(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chart_id, view_year, part)
);

CREATE TABLE readings (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chart_id   uuid NOT NULL REFERENCES charts(id),
  view_year  integer NOT NULL,
  part       text NOT NULL CHECK (part IN ('dai_han', 'tieu_han', 'luu_nien')),
  status     text NOT NULL DEFAULT 'dang_tao' CHECK (status IN ('dang_tao', 'xong', 'loi')),
  content    jsonb,
  rules      jsonb,
  model      text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chart_id, view_year, part)
);
