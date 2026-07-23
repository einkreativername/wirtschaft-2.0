-- 0008_messages.sql
-- WIRtschaft 2.0 — Direct-Messages (Welle 4 Backlog #DM.1)
-- Thread-basierte 1-zu-1 Messages zwischen 2 Usern (optional später: Group-Chats)

SET search_path TO wirtschaft2, public;

-- Threads: 1 Thread pro (user_a, user_b) Paar
CREATE TABLE IF NOT EXISTS message_threads (
  id BIGSERIAL PRIMARY KEY,
  user_a_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject VARCHAR(200),
  last_message_at TIMESTAMPTZ,
  last_message_preview TEXT,
  -- Tracking
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A sieht Threads wo user_a_id = X ODER user_b_id = X
  CONSTRAINT chk_different_users CHECK (user_a_id <> user_b_id)
);

-- Unique-Pair-Index: nur 1 Thread pro (user_a, user_b) Kombination
-- wobei user_a_id < user_b_id (kanonische Reihenfolge)
CREATE UNIQUE INDEX IF NOT EXISTS idx_message_threads_pair
  ON message_threads(LEAST(user_a_id, user_b_id), GREATEST(user_a_id, user_b_id));

CREATE INDEX IF NOT EXISTS idx_message_threads_user_a
  ON message_threads(user_a_id);
CREATE INDEX IF NOT EXISTS idx_message_threads_user_b
  ON message_threads(user_b_id);
CREATE INDEX IF NOT EXISTS idx_message_threads_last_message_at
  ON message_threads(last_message_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_message_threads_updated_at
  ON message_threads(updated_at);

-- Messages: 1 Thread hat N Messages
CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  thread_id BIGINT NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
  sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Content (in Production: verschlüsselt mit E2EE, MVP: plaintext)
  body TEXT NOT NULL CHECK (length(body) > 0 AND length(body) <= 10000),
  -- Read-Tracking
  read_at TIMESTAMPTZ,
  -- Soft-Delete
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_thread_id
  ON messages(thread_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id
  ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread
  ON messages(thread_id, read_at) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_deleted_at
  ON messages(deleted_at);

-- Trigger: Update thread.last_message_at + preview on new message
CREATE OR REPLACE FUNCTION update_thread_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE message_threads
  SET
    last_message_at = NEW.created_at,
    last_message_preview = LEFT(NEW.body, 100),
    updated_at = now()
  WHERE id = NEW.thread_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_thread_last_message ON messages;
CREATE TRIGGER trg_update_thread_last_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_thread_last_message();
