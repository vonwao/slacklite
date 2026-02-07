'use client';

import { MessageList } from '@/components/message-list';
import { MessageComposer } from '@/components/message-composer';
import { TypingIndicator } from '@/components/typing-indicator';
import { useTypingIndicator } from '@/hooks/use-typing-indicator';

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
  currentUserId: string;
  currentUserDisplayName: string;
}

export function ChannelView({
  channelId,
  workspaceId,
  channelName,
  initialMessages,
  initialReactions,
  currentUserId,
  currentUserDisplayName,
}: ChannelViewProps) {
  const { typingUsers, startTyping, stopTyping } = useTypingIndicator(
    channelId,
    currentUserId,
    currentUserDisplayName
  );

  return (
    <>
      <MessageList
        channelId={channelId}
        initialMessages={initialMessages}
        initialReactions={initialReactions}
        currentUserId={currentUserId}
      />
      <TypingIndicator typingUsers={typingUsers} />
      <MessageComposer
        channelId={channelId}
        workspaceId={workspaceId}
        channelName={channelName}
        onTyping={startTyping}
        onStopTyping={stopTyping}
      />
    </>
  );
}
