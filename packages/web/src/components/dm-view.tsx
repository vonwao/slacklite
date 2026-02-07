'use client';

import { useState } from 'react';
import { DMMessageList } from '@/components/dm-message-list';
import { DMComposer } from '@/components/dm-composer';
import { DMThreadPanel } from '@/components/dm-thread-panel';
import { TypingIndicator } from '@/components/typing-indicator';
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
  channel_id: string | null;
  dm_channel_id: string | null;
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

interface Attachment {
  id: string;
  message_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
}

interface DMViewProps {
  dmChannelId: string;
  workspaceId: string;
  displayName: string;
  initialMessages: MessageWithUser[];
  initialReactions: Reaction[];
  initialAttachments: Attachment[];
  initialThreadInfo: Record<string, { count: number; lastReplyAt: string }>;
  currentUserId: string;
  currentUserDisplayName: string;
  workspaceUsers?: MentionUser[];
}

export function DMView({
  dmChannelId,
  workspaceId,
  displayName,
  initialMessages,
  initialReactions,
  initialAttachments,
  initialThreadInfo,
  currentUserId,
  currentUserDisplayName,
  workspaceUsers = [],
}: DMViewProps) {
  const [activeThread, setActiveThread] = useState<MessageWithUser | null>(null);
  const { typingUsers, startTyping, stopTyping } = useTypingIndicator(
    `dm-${dmChannelId}`,
    currentUserId,
    currentUserDisplayName
  );

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex flex-1 flex-col min-w-0">
        <DMMessageList
          dmChannelId={dmChannelId}
          initialMessages={initialMessages}
          initialReactions={initialReactions}
          initialAttachments={initialAttachments}
          initialThreadInfo={initialThreadInfo}
          currentUserId={currentUserId}
          onOpenThread={setActiveThread}
        />
        <TypingIndicator typingUsers={typingUsers} />
        <DMComposer
          dmChannelId={dmChannelId}
          workspaceId={workspaceId}
          displayName={displayName}
          currentUserId={currentUserId}
          workspaceUsers={workspaceUsers}
          onTyping={startTyping}
          onStopTyping={stopTyping}
        />
      </div>
      {activeThread && (
        <DMThreadPanel
          parentMessage={activeThread}
          dmChannelId={dmChannelId}
          workspaceId={workspaceId}
          currentUserId={currentUserId}
          onClose={() => setActiveThread(null)}
        />
      )}
    </div>
  );
}
