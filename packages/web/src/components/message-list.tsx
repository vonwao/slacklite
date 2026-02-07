'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { EmojiPicker } from '@/components/emoji-picker';
import { Pencil, Trash2, X, Check, Smile, MessageSquare, Pin, Bookmark, Loader2 } from 'lucide-react';
import { editMessage, deleteMessage, toggleReaction, fetchOlderMessages, pinMessage, unpinMessage, addBookmark, removeBookmark } from '@/app/workspace/[slug]/actions';
import { MessageAttachments, type Attachment } from '@/components/message-attachments';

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

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

interface ThreadInfo {
  [messageId: string]: { count: number; lastReplyAt: string };
}

interface MessageListProps {
  channelId: string;
  initialMessages: MessageWithUser[];
  initialReactions: Reaction[];
  initialAttachments: Attachment[];
  initialThreadInfo: ThreadInfo;
  initialHasMore?: boolean;
  initialPinnedMessageIds?: string[];
  initialBookmarkedMessageIds?: string[];
  currentUserId: string;
  onOpenThread?: (message: MessageWithUser) => void;
}

function shouldGroup(prev: MessageWithUser, curr: MessageWithUser): boolean {
  if (prev.user_id !== curr.user_id) return false;
  const diff = new Date(curr.created_at).getTime() - new Date(prev.created_at).getTime();
  return diff < 5 * 60 * 1000;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function DateSeparator({ date }: { date: string }) {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  let label: string;
  if (d.toDateString() === today.toDateString()) {
    label = 'Today';
  } else if (d.toDateString() === yesterday.toDateString()) {
    label = 'Yesterday';
  } else {
    label = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  }

  return (
    <div className="flex items-center gap-3 py-2">
      <div className="flex-1 border-t border-border" />
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex-1 border-t border-border" />
    </div>
  );
}

// Group reactions by emoji with user lists
function groupReactions(reactions: Reaction[]) {
  const grouped = new Map<string, { emoji: string; userIds: string[]; count: number }>();
  for (const r of reactions) {
    const existing = grouped.get(r.emoji);
    if (existing) {
      existing.userIds.push(r.user_id);
      existing.count++;
    } else {
      grouped.set(r.emoji, { emoji: r.emoji, userIds: [r.user_id], count: 1 });
    }
  }
  return Array.from(grouped.values());
}

function MessageReactions({
  messageId,
  reactions,
  currentUserId,
}: {
  messageId: string;
  reactions: Reaction[];
  currentUserId: string;
}) {
  const grouped = groupReactions(reactions);
  if (grouped.length === 0) return null;

  const handleToggle = async (emoji: string) => {
    await toggleReaction(messageId, emoji);
  };

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {grouped.map(({ emoji, userIds, count }) => {
        const isMine = userIds.includes(currentUserId);
        return (
          <button
            key={emoji}
            onClick={() => handleToggle(emoji)}
            className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors hover:bg-muted ${
              isMine
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground'
            }`}
          >
            <span>{emoji}</span>
            <span>{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function MessageActions({
  messageId,
  channelId,
  isOwn,
  isPinned,
  isBookmarked,
  onEdit,
  onReact,
  onThread,
  onTogglePin,
  onToggleBookmark,
}: {
  messageId: string;
  channelId: string;
  isOwn: boolean;
  isPinned: boolean;
  isBookmarked: boolean;
  onEdit: () => void;
  onReact: (emoji: string) => void;
  onThread: () => void;
  onTogglePin: () => void;
  onToggleBookmark: () => void;
}) {
  const handleDelete = async () => {
    await deleteMessage(messageId);
  };

  return (
    <div className="absolute -top-3 right-2 hidden group-hover:flex items-center gap-0.5 rounded-md border border-border bg-background shadow-sm px-0.5 py-0.5">
      <EmojiPicker
        onSelect={onReact}
        trigger={
          <Button type="button" size="icon-xs" variant="ghost" className="text-muted-foreground hover:text-foreground">
            <Smile className="size-3.5" />
          </Button>
        }
      />
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        onClick={onThread}
        className="text-muted-foreground hover:text-foreground"
        title="Reply in thread"
      >
        <MessageSquare className="size-3.5" />
      </Button>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        onClick={onTogglePin}
        className={isPinned ? 'text-amber-500 hover:text-amber-600' : 'text-muted-foreground hover:text-foreground'}
        title={isPinned ? 'Unpin message' : 'Pin message'}
      >
        <Pin className="size-3.5" />
      </Button>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        onClick={onToggleBookmark}
        className={isBookmarked ? 'text-blue-500 hover:text-blue-600' : 'text-muted-foreground hover:text-foreground'}
        title={isBookmarked ? 'Remove bookmark' : 'Bookmark message'}
      >
        <Bookmark className="size-3.5" />
      </Button>
      {isOwn && (
        <>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={onEdit}
            className="text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={handleDelete}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </>
      )}
    </div>
  );
}

function ThreadRepliesIndicator({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
    >
      <MessageSquare className="size-3" />
      <span>{count} {count === 1 ? 'reply' : 'replies'}</span>
    </button>
  );
}

function InlineEditor({
  messageId,
  initialContent,
  onCancel,
}: {
  messageId: string;
  initialContent: string;
  onCancel: () => void;
}) {
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, []);

  const handleSave = async () => {
    const trimmed = content.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    const result = await editMessage(messageId, trimmed);
    setSaving(false);
    if (result.success) {
      onCancel();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div className="mt-1">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          e.target.style.height = 'auto';
          e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
        }}
        onKeyDown={handleKeyDown}
        className="w-full resize-none rounded-md border border-border bg-muted px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        rows={1}
      />
      <div className="flex items-center gap-1 mt-1">
        <Button size="xs" onClick={handleSave} disabled={!content.trim() || saving}>
          <Check className="size-3" />
          Save
        </Button>
        <Button size="xs" variant="ghost" onClick={onCancel}>
          <X className="size-3" />
          Cancel
        </Button>
        <span className="text-[10px] text-muted-foreground ml-1">
          Enter to save, Esc to cancel
        </span>
      </div>
    </div>
  );
}

export function MessageList({
  channelId,
  initialMessages,
  initialReactions,
  initialAttachments,
  initialThreadInfo,
  initialHasMore = false,
  initialPinnedMessageIds = [],
  initialBookmarkedMessageIds = [],
  currentUserId,
  onOpenThread,
}: MessageListProps) {
  const [messages, setMessages] = useState<MessageWithUser[]>(initialMessages);
  const [reactions, setReactions] = useState<Reaction[]>(initialReactions);
  const [attachments, setAttachments] = useState<Attachment[]>(initialAttachments);
  const [threadInfo, setThreadInfo] = useState<ThreadInfo>(initialThreadInfo);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set(initialPinnedMessageIds));
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set(initialBookmarkedMessageIds));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);

  const handleReact = useCallback(async (messageId: string, emoji: string) => {
    await toggleReaction(messageId, emoji);
  }, []);

  const handleTogglePin = useCallback(async (messageId: string) => {
    const isPinned = pinnedIds.has(messageId);
    if (isPinned) {
      setPinnedIds(prev => { const next = new Set(prev); next.delete(messageId); return next; });
      await unpinMessage(messageId);
    } else {
      setPinnedIds(prev => new Set(prev).add(messageId));
      await pinMessage(messageId, channelId);
    }
  }, [pinnedIds, channelId]);

  const handleToggleBookmark = useCallback(async (messageId: string) => {
    const isBookmarked = bookmarkedIds.has(messageId);
    if (isBookmarked) {
      setBookmarkedIds(prev => { const next = new Set(prev); next.delete(messageId); return next; });
      await removeBookmark(messageId);
    } else {
      setBookmarkedIds(prev => new Set(prev).add(messageId));
      await addBookmark(messageId);
    }
  }, [bookmarkedIds]);

  // Load older messages when scrolling to top
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || messages.length === 0) return;
    setLoadingMore(true);

    const container = containerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    const oldestMessage = messages[0];
    const result = await fetchOlderMessages(channelId, oldestMessage.created_at);

    if ('error' in result && result.error) {
      setLoadingMore(false);
      return;
    }

    if (result.messages.length > 0) {
      setMessages(prev => [...result.messages as MessageWithUser[], ...prev]);
      setReactions(prev => [...(result.reactions as Reaction[]), ...prev]);
      setAttachments(prev => [...(result.attachments as Attachment[]), ...prev]);
      setThreadInfo(prev => ({ ...result.threadInfo, ...prev }));
    }

    setHasMore(result.hasMore ?? false);
    setLoadingMore(false);

    // Restore scroll position after prepending messages
    requestAnimationFrame(() => {
      if (container) {
        const newScrollHeight = container.scrollHeight;
        container.scrollTop = newScrollHeight - prevScrollHeight;
      }
    });
  }, [channelId, hasMore, loadingMore, messages]);

  // Track whether user is near the bottom for auto-scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 100;
    };
    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Infinite scroll: observe top sentinel
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { root: containerRef.current, rootMargin: '200px 0px 0px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loadMore]);

  // Scroll to bottom on new messages (if near bottom)
  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Scroll to bottom on initial load
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, []);

  // Subscribe to message changes via Supabase Realtime
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`messages:${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        async (payload) => {
          const newMsg = payload.new as MessageWithUser;

          // If this is a thread reply, update the reply count instead of adding to main list
          if (newMsg.thread_id) {
            setThreadInfo((prev) => {
              const existing = prev[newMsg.thread_id!];
              return {
                ...prev,
                [newMsg.thread_id!]: {
                  count: (existing?.count ?? 0) + 1,
                  lastReplyAt: newMsg.created_at,
                },
              };
            });
            return;
          }

          const { data: user } = await supabase
            .from('users')
            .select('*')
            .eq('id', newMsg.user_id)
            .single();

          if (user) {
            newMsg.user = user as User;
          }

          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          // Fetch attachments for the new message
          const { data: newAttachments } = await supabase
            .from('attachments')
            .select('*')
            .eq('message_id', newMsg.id);

          if (newAttachments && newAttachments.length > 0) {
            setAttachments((prev) => [...prev, ...(newAttachments as Attachment[])]);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          const updated = payload.new as MessageWithUser;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id ? { ...m, content: updated.content, is_edited: true, updated_at: updated.updated_at } : m
            )
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          const deleted = payload.old as { id: string };
          setMessages((prev) => prev.filter((m) => m.id !== deleted.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId]);

  // Subscribe to pinned message changes
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`pins:${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pinned_messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          const pin = payload.new as { message_id: string };
          setPinnedIds(prev => new Set(prev).add(pin.message_id));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'pinned_messages',
        },
        (payload) => {
          const pin = payload.old as { message_id: string };
          setPinnedIds(prev => {
            const next = new Set(prev);
            next.delete(pin.message_id);
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId]);

  // Subscribe to reaction changes via Supabase Realtime
  useEffect(() => {
    const supabase = createClient();
    const messageIds = messages.map((m) => m.id);

    const channel = supabase
      .channel(`reactions:${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'message_reactions',
        },
        (payload) => {
          const newReaction = payload.new as Reaction;
          if (messageIds.includes(newReaction.message_id)) {
            setReactions((prev) => {
              if (prev.some((r) => r.id === newReaction.id)) return prev;
              return [...prev, newReaction];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'message_reactions',
        },
        (payload) => {
          const deleted = payload.old as { id: string };
          setReactions((prev) => prev.filter((r) => r.id !== deleted.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, messages]);

  const getReactionsForMessage = useCallback(
    (messageId: string) => reactions.filter((r) => r.message_id === messageId),
    [reactions]
  );

  const getAttachmentsForMessage = useCallback(
    (messageId: string) => attachments.filter((a) => a.message_id === messageId),
    [attachments]
  );

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-2">
      {/* Top sentinel for infinite scroll */}
      <div ref={topSentinelRef} />
      {loadingMore && (
        <div className="flex items-center justify-center py-3">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
          <span className="text-xs text-muted-foreground ml-2">Loading older messages...</span>
        </div>
      )}
      {messages.length === 0 ? (
        <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
          No messages yet. Start the conversation!
        </div>
      ) : (
        <div className="space-y-0.5">
          {messages.map((msg, i) => {
            const prev = i > 0 ? messages[i - 1] : null;
            const grouped = prev ? shouldGroup(prev, msg) : false;
            const isOwn = msg.user_id === currentUserId;
            const isEditing = editingId === msg.id;
            const msgReactions = getReactionsForMessage(msg.id);
            const msgAttachments = getAttachmentsForMessage(msg.id);
            const msgThreadInfo = threadInfo[msg.id];
            const isPinned = pinnedIds.has(msg.id);
            const isBookmarked = bookmarkedIds.has(msg.id);

            // Show date separator if day changed
            const showDateSep =
              !prev ||
              new Date(prev.created_at).toDateString() !== new Date(msg.created_at).toDateString();

            return (
              <div key={msg.id}>
                {showDateSep && <DateSeparator date={msg.created_at} />}
                {grouped ? (
                  <div className={`group relative flex items-start gap-3 rounded px-2 py-0.5 hover:bg-muted/50 ${isPinned ? 'border-l-2 border-l-amber-400 bg-amber-50/30 dark:bg-amber-950/10' : ''}`}>
                    <div className="w-8 shrink-0 text-center">
                      <span className="hidden text-[10px] text-muted-foreground group-hover:inline">
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <InlineEditor
                          messageId={msg.id}
                          initialContent={msg.content}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}
                      {msg.is_edited && !isEditing && (
                        <span className="text-[10px] text-muted-foreground">(edited)</span>
                      )}
                      <MessageAttachments attachments={msgAttachments} />
                      <MessageReactions messageId={msg.id} reactions={msgReactions} currentUserId={currentUserId} />
                      {msgThreadInfo && msgThreadInfo.count > 0 && (
                        <ThreadRepliesIndicator count={msgThreadInfo.count} onClick={() => onOpenThread?.(msg)} />
                      )}
                    </div>
                    {!isEditing && (
                      <MessageActions
                        messageId={msg.id}
                        channelId={msg.channel_id}
                        isOwn={isOwn}
                        isPinned={isPinned}
                        isBookmarked={isBookmarked}
                        onEdit={() => setEditingId(msg.id)}
                        onReact={(emoji) => handleReact(msg.id, emoji)}
                        onThread={() => onOpenThread?.(msg)}
                        onTogglePin={() => handleTogglePin(msg.id)}
                        onToggleBookmark={() => handleToggleBookmark(msg.id)}
                      />
                    )}
                  </div>
                ) : (
                  <div className={`group relative flex items-start gap-3 rounded px-2 pt-2 pb-0.5 hover:bg-muted/50 ${isPinned ? 'border-l-2 border-l-amber-400 bg-amber-50/30 dark:bg-amber-950/10' : ''}`}>
                    <Avatar className="size-8 shrink-0 mt-0.5">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {getInitials(msg.user?.display_name || msg.user?.email || '?')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {msg.user?.display_name || msg.user?.email || 'Unknown'}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatTime(msg.created_at)}
                        </span>
                        {msg.is_edited && !isEditing && (
                          <span className="text-[10px] text-muted-foreground">(edited)</span>
                        )}
                        {isPinned && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                            <Pin className="size-2.5" />
                            Pinned
                          </span>
                        )}
                      </div>
                      {isEditing ? (
                        <InlineEditor
                          messageId={msg.id}
                          initialContent={msg.content}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}
                      <MessageAttachments attachments={msgAttachments} />
                      <MessageReactions messageId={msg.id} reactions={msgReactions} currentUserId={currentUserId} />
                      {msgThreadInfo && msgThreadInfo.count > 0 && (
                        <ThreadRepliesIndicator count={msgThreadInfo.count} onClick={() => onOpenThread?.(msg)} />
                      )}
                    </div>
                    {!isEditing && (
                      <MessageActions
                        messageId={msg.id}
                        channelId={msg.channel_id}
                        isOwn={isOwn}
                        isPinned={isPinned}
                        isBookmarked={isBookmarked}
                        onEdit={() => setEditingId(msg.id)}
                        onReact={(emoji) => handleReact(msg.id, emoji)}
                        onThread={() => onOpenThread?.(msg)}
                        onTogglePin={() => handleTogglePin(msg.id)}
                        onToggleBookmark={() => handleToggleBookmark(msg.id)}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
