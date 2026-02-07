-- Pinned messages: per-channel pinned messages
CREATE TABLE pinned_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
  pinned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id)
);

-- Bookmarks: per-user saved messages
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

-- Indexes
CREATE INDEX idx_pinned_messages_channel ON pinned_messages(channel_id, created_at DESC);
CREATE INDEX idx_bookmarks_user ON bookmarks(user_id, created_at DESC);

-- RLS
ALTER TABLE pinned_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Pinned messages: visible where channel is visible
CREATE POLICY pinned_messages_select ON pinned_messages
  FOR SELECT USING (
    channel_id IN (SELECT id FROM channels)
  );

-- Pinned messages: workspace members can pin
CREATE POLICY pinned_messages_insert ON pinned_messages
  FOR INSERT WITH CHECK (
    pinned_by = auth.uid()
  );

-- Pinned messages: pin creator can unpin
CREATE POLICY pinned_messages_delete ON pinned_messages
  FOR DELETE USING (
    pinned_by = auth.uid()
  );

-- Bookmarks: users can only see their own
CREATE POLICY bookmarks_select ON bookmarks
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY bookmarks_insert ON bookmarks
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY bookmarks_delete ON bookmarks
  FOR DELETE USING (user_id = auth.uid());

-- Enable realtime for pinned_messages
ALTER PUBLICATION supabase_realtime ADD TABLE pinned_messages;
