-- Every message received.
CREATE TABLE trade_events (
  event_id     uuid PRIMARY KEY,
  trade_id     text NOT NULL CHECK (trade_id <> ''),
  version      integer NOT NULL CHECK (version > 0),
  type         text NOT NULL CHECK (type IN ('NEW', 'AMEND', 'CANCEL')),
  payload      jsonb NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trade_id, version)
);

-- The latest version of each trade.
CREATE TABLE trades (
  trade_id    text PRIMARY KEY,
  version     integer NOT NULL CHECK (version > 0),
  status      text NOT NULL CHECK (status IN ('ACTIVE', 'CANCELLED')),
  pair        text NOT NULL CHECK (pair ~ '^[A-Z]{6}$'),
  side        text NOT NULL CHECK (side IN ('BUY', 'SELL')),
  quantity    numeric NOT NULL CHECK (quantity > 0 AND quantity < 'Infinity'),
  price       numeric NOT NULL CHECK (price > 0 AND price < 'Infinity'),
  traded_at   timestamptz NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);