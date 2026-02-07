// Database types
export interface Workspace {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  status: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
}

export interface Channel {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  is_private: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  channel_id: string;
  user_id: string;
  content: string;
  thread_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Thread {
  id: string;
  channel_id: string;
  parent_message_id: string;
  reply_count: number;
  last_reply_at: string;
}

// UI types
export interface ChannelWithUnread extends Channel {
  unread_count?: number;
}

export interface MessageWithUser extends Message {
  user: User;
}
