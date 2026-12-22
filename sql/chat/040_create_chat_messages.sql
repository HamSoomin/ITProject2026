CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY,
  room_id TEXT NOT NULL DEFAULT 'lobby',
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room_created
  ON chat_messages (room_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS chat_seats (
  seat_id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL DEFAULT 'lobby',
  client_key TEXT NOT NULL,
  socket_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_seats_room_expires
  ON chat_seats (room_id, expires_at);
