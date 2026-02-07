'use client';

import { useState } from 'react';
import { MessageList } from '@/components/message-list';
import { MessageComposer } from '@/components/message-composer';
import { TypingIndicator } from '@/components/typing-indicator';
import { ThreadPanel } from '@/components/thread-panel';
import { useTypingIndicator } from '@/hooks/use-typing-indicator';
import type { MentionUser } from '@/components/mentions-autocomplete';

interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
}

interface MessageWithUser {
  id: string;
  channel_id: string;
  user_id: string;
  content: string;
  thread_id: string | null;
  is_edited?: boolean;
  created_at: string;
  updated_at: string;
  user: User;
}

interface Reaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

interface ChannelViewProps {
  channelId: string;
  workspaceId: string;
  channelName: string;
  initialMessages: MessageWithUser[];
  initialReactions: Reaction[];
  initialThreadInfo: Record<string, { count: number; lastReplyAt: string }>;
  currentUserId: string;
  currentUserDisplayName: string;
  workspaceUsers?: MentionUser[];
}

export function ChannelView({
  channelId,
  workspaceId,
  channelName,
  initialMessages,
  initialReactions,
  initialThreadInfo,
  currentUserId,
  currentUserDisplayName,
  workspaceUsers = [],
}: ChannelViewProps) {
  const [activeThread, setActiveThread] = useState<MessageWithUser | null>(null);
  const { typingUsers, startTyping, stopTyping } = useTypingIndicator(
    channelId,
    currentUserId,
    currentUserDisplayName
  );

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex flex-1 flex-col min-w-0">
        <MessageList
          channelId={channelId}
          initialMessages={initialMessages}
          initialReactions={initialReactions}
          initialThreadInfo={initialThreadInfo}
          currentUserId={currentUserId}
          onOpenThread={setActiveThread}
        />
        <TypingIndicator typingUsers={typingUsers} />
        <MessageComposer
          channelId={channelId}
          workspaceId={workspaceId}
          channelName={channelName}
          workspaceUsers={workspaceUsers}
          onTyping={startTyping}
          onStopTyping={stopTyping}
        />
      </div>
      {activeThread && (
        <ThreadPanel
          parentMessage={activeThread}
          channelId={channelId}
          workspaceId={workspaceId}
          currentUserId={currentUserId}
          onClose={() => setActiveThread(null)}
        />
      )}
    </div>
  );
}
