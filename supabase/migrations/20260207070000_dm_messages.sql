-- Add dm_channel_id to messages so DMs can use the same messages table
ALTER TABLE messages ALTER COLUMN channel_id DROP NOT NULL;

ALTER TABLE messages ADD COLUMN dm_channel_id UUID REFERENCES direct_message_channels(id) ON DELETE CASCADE;

CREATE INDEX idx_messages_dm_channel ON messages(dm_channel_id, created_at DESC) WHERE dm_channel_id IS NOT NULL;

-- Constraint: a message must belong to either a channel or a DM channel, not both
ALTER TABLE messages ADD CONSTRAINT messages_channel_xor_dm
  CHECK (
    (channel_id IS NOT NULL AND dm_channel_id IS NULL) OR
    (channel_id IS NULL AND dm_channel_id IS NOT NULL)
  );

-- RLS: DM messages visible to DM participants
CREATE POLICY message_dm_access ON messages
  FOR SELECT USING (
    dm_channel_id IS NOT NULL
    AND dm_channel_id IN (
      SELECT dm_channel_id FROM direct_message_members
      WHERE user_id = auth.uid()
    )
  );

-- RLS: DM members can insert messages to their DM channels
CREATE POLICY message_dm_insert ON messages
  FOR INSERT WITH CHECK (
    dm_channel_id IS NOT NULL
    AND user_id = auth.uid()
    AND dm_channel_id IN (
      SELECT dm_channel_id FROM direct_message_members
      WHERE user_id = auth.uid()
    )
  );

-- RLS: DM members can insert new DM channels
CREATE POLICY dm_channel_insert ON direct_message_channels
  FOR INSERT WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- RLS: DM members can add members to DM channels they belong to
CREATE POLICY dm_members_insert ON direct_message_members
  FOR INSERT WITH CHECK (
    dm_channel_id IN (
      SELECT dm_channel_id FROM direct_message_members
      WHERE user_id = auth.uid()
    )
    OR NOT EXISTS (
      SELECT 1 FROM direct_message_members WHERE dm_channel_id = direct_message_members.dm_channel_id
    )
  );

-- Enable realtime for DM-related tables
ALTER PUBLICATION supabase_realtime ADD TABLE direct_message_channels;
ALTER PUBLICATION supabase_realtime ADD TABLE direct_message_members;
