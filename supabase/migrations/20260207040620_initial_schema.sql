-- SlackLite Database Schema
-- Multi-tenant workspace isolation with Row Level Security

-- ============================================================================
-- TABLES
-- ============================================================================

-- Workspaces: primary organizational unit
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users: extended from Supabase auth.users
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  status TEXT,
  status_emoji TEXT,
  timezone TEXT DEFAULT 'UTC',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspace members: junction table for users <-> workspaces
CREATE TABLE workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, user_id)
);

-- Channels within a workspace
CREATE TABLE channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, name)
);

-- Channel members: for private channel membership
CREATE TABLE channel_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(channel_id, user_id)
);

-- Messages: core message storage
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  thread_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_edited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Message reactions
CREATE TABLE message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id, emoji)
);

-- Direct message channels
CREATE TABLE direct_message_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE direct_message_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dm_channel_id UUID REFERENCES direct_message_channels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(dm_channel_id, user_id)
);

-- File attachments on messages
CREATE TABLE attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_messages_channel ON messages(channel_id, created_at DESC);
CREATE INDEX idx_messages_thread ON messages(thread_id) WHERE thread_id IS NOT NULL;
CREATE INDEX idx_messages_workspace ON messages(workspace_id);

-- ============================================================================
-- FULL-TEXT SEARCH
-- ============================================================================

ALTER TABLE messages ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;

CREATE INDEX idx_messages_search ON messages USING GIN(search_vector);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_message_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_message_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

-- Workspace access: users can only see workspaces they belong to
CREATE POLICY workspace_member_access ON workspaces
  FOR ALL USING (
    id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Users can see their own profile and profiles of workspace co-members
CREATE POLICY users_self_access ON users
  FOR ALL USING (
    id = auth.uid()
    OR id IN (
      SELECT wm2.user_id FROM workspace_members wm1
      JOIN workspace_members wm2 ON wm1.workspace_id = wm2.workspace_id
      WHERE wm1.user_id = auth.uid()
    )
  );

-- Workspace members: users can see members of their workspaces
CREATE POLICY workspace_members_access ON workspace_members
  FOR SELECT USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Workspace members: users can insert themselves (join)
CREATE POLICY workspace_members_insert ON workspace_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Workspace members: only owners/admins can delete members
CREATE POLICY workspace_members_delete ON workspace_members
  FOR DELETE USING (
    user_id = auth.uid()
    OR workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Channels: users can see channels in their workspaces (public or member of private)
CREATE POLICY channel_workspace_access ON channels
  FOR ALL USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
    AND (
      NOT is_private
      OR id IN (SELECT channel_id FROM channel_members WHERE user_id = auth.uid())
    )
  );

-- Channel members: visible to workspace members
CREATE POLICY channel_members_access ON channel_members
  FOR SELECT USING (
    channel_id IN (
      SELECT id FROM channels
    )
  );

-- Channel members: users can join/leave themselves
CREATE POLICY channel_members_insert ON channel_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY channel_members_delete ON channel_members
  FOR DELETE USING (user_id = auth.uid());

-- Messages: follow channel access (inherits channel RLS)
CREATE POLICY message_channel_access ON messages
  FOR SELECT USING (
    channel_id IN (SELECT id FROM channels)
  );

-- Messages: workspace members can insert messages
CREATE POLICY message_insert ON messages
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Messages: users can update their own messages
CREATE POLICY message_update ON messages
  FOR UPDATE USING (user_id = auth.uid());

-- Messages: users can delete their own messages
CREATE POLICY message_delete ON messages
  FOR DELETE USING (user_id = auth.uid());

-- Reactions: visible where messages are visible
CREATE POLICY reactions_access ON message_reactions
  FOR SELECT USING (
    message_id IN (SELECT id FROM messages)
  );

-- Reactions: users can add/remove their own
CREATE POLICY reactions_insert ON message_reactions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY reactions_delete ON message_reactions
  FOR DELETE USING (user_id = auth.uid());

-- DM channels: visible to participants
CREATE POLICY dm_channel_access ON direct_message_channels
  FOR ALL USING (
    id IN (
      SELECT dm_channel_id FROM direct_message_members
      WHERE user_id = auth.uid()
    )
  );

-- DM members: visible to participants
CREATE POLICY dm_members_access ON direct_message_members
  FOR SELECT USING (
    dm_channel_id IN (
      SELECT dm_channel_id FROM direct_message_members
      WHERE user_id = auth.uid()
    )
  );

-- Attachments: follow message access
CREATE POLICY attachments_access ON attachments
  FOR SELECT USING (
    message_id IN (SELECT id FROM messages)
  );

CREATE POLICY attachments_insert ON attachments
  FOR INSERT WITH CHECK (
    message_id IN (
      SELECT id FROM messages WHERE user_id = auth.uid()
    )
  );

-- ============================================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE channels;
ALTER PUBLICATION supabase_realtime ADD TABLE workspace_members;
