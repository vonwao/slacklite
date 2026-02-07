'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
  created_at: string;
  updated_at: string;
  user: User;
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

interface MessageListProps {
  channelId: string;
  initialMessages: MessageWithUser[];
}

/** Are two timestamps within 5 minutes and from the same user? */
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

export function MessageList({ channelId, initialMessages }: MessageListProps) {
  const [messages, setMessages] = useState<MessageWithUser[]>(initialMessages);
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);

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

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-2">
      {messages.length === 0 ? (
        <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
          No messages yet. Start the conversation!
        </div>
      ) : (
        <div className="space-y-0.5">
          {messages.map((msg, i) => {
            const prev = i > 0 ? messages[i - 1] : null;
            const grouped = prev ? shouldGroup(prev, msg) : false;

            // Show date separator if day changed
            const showDateSep =
              !prev ||
              new Date(prev.created_at).toDateString() !== new Date(msg.created_at).toDateString();

            return (
              <div key={msg.id}>
                {showDateSep && <DateSeparator date={msg.created_at} />}
                {grouped ? (
                  <div className="group flex items-start gap-3 rounded px-2 py-0.5 hover:bg-muted/50">
                    <div className="w-8 shrink-0 text-center">
                      <span className="hidden text-[10px] text-muted-foreground group-hover:inline">
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap break-words min-w-0">{msg.content}</p>
                  </div>
                ) : (
                  <div className="group flex items-start gap-3 rounded px-2 pt-2 pb-0.5 hover:bg-muted/50">
                    <Avatar className="size-8 shrink-0 mt-0.5">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {getInitials(msg.user?.display_name || msg.user?.email || '?')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {msg.user?.display_name || msg.user?.email || 'Unknown'}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatTime(msg.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>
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
