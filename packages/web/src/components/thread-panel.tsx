'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { X, SendHorizonal } from 'lucide-react';
import { sendReply } from '@/app/workspace/[slug]/actions';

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

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface ThreadPanelProps {
  parentMessage: MessageWithUser;
  channelId: string;
  workspaceId: string;
  currentUserId: string;
  onClose: () => void;
}

export function ThreadPanel({
  parentMessage,
  channelId,
  workspaceId,
  currentUserId,
  onClose,
}: ThreadPanelProps) {
  const [replies, setReplies] = useState<MessageWithUser[]>([]);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch existing replies
  useEffect(() => {
    const fetchReplies = async () => {
      setLoading(true);
      const supabase = createClient();
      const { data } = await supabase
        .from('messages')
        .select('*, user:users(*)')
        .eq('thread_id', parentMessage.id)
        .order('created_at', { ascending: true });

      setReplies((data as MessageWithUser[]) ?? []);
      setLoading(false);
    };
    fetchReplies();
  }, [parentMessage.id]);

  // Scroll to bottom when replies change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [replies]);

  // Subscribe to real-time reply changes
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`thread:${parentMessage.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `thread_id=eq.${parentMessage.id}`,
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

          setReplies((prev) => {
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
          filter: `thread_id=eq.${parentMessage.id}`,
        },
        (payload) => {
          const updated = payload.new as MessageWithUser;
          setReplies((prev) =>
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
          filter: `thread_id=eq.${parentMessage.id}`,
        },
        (payload) => {
          const deleted = payload.old as { id: string };
          setReplies((prev) => prev.filter((m) => m.id !== deleted.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [parentMessage.id]);

  const handleSubmit = useCallback(async () => {
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const result = await sendReply(channelId, workspaceId, parentMessage.id, trimmed);
    setSending(false);

    if (result.success) {
      setContent('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [content, sending, channelId, workspaceId, parentMessage.id]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  };

  const replyCount = replies.length;

  return (
    <div className="flex flex-col border-l border-border bg-background h-full w-[400px] shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-semibold text-foreground">Thread</h2>
        <Button size="icon-xs" variant="ghost" onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </Button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {/* Parent message */}
        <div className="flex items-start gap-3 pb-3">
          <Avatar className="size-9 shrink-0 mt-0.5">
            <AvatarFallback className="text-xs bg-primary/10 text-primary">
              {getInitials(parentMessage.user?.display_name || parentMessage.user?.email || '?')}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-foreground">
                {parentMessage.user?.display_name || parentMessage.user?.email || 'Unknown'}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatDate(parentMessage.created_at)} at {formatTime(parentMessage.created_at)}
              </span>
            </div>
            <MarkdownRenderer content={parentMessage.content} />
            {parentMessage.is_edited && (
              <span className="text-[10px] text-muted-foreground">(edited)</span>
            )}
          </div>
        </div>

        {/* Separator with reply count */}
        <div className="flex items-center gap-3 py-2">
          <div className="flex-1 border-t border-border" />
          <span className="text-xs text-muted-foreground">
            {loading ? '...' : `${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`}
          </span>
          <div className="flex-1 border-t border-border" />
        </div>

        {/* Replies */}
        {loading ? (
          <div className="text-sm text-muted-foreground text-center py-4">Loading replies...</div>
        ) : (
          <div className="space-y-0.5">
            {replies.map((reply) => (
              <div key={reply.id} className="flex items-start gap-3 rounded px-2 pt-2 pb-0.5 hover:bg-muted/50">
                <Avatar className="size-7 shrink-0 mt-0.5">
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                    {getInitials(reply.user?.display_name || reply.user?.email || '?')}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {reply.user?.display_name || reply.user?.email || 'Unknown'}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(reply.created_at)}
                    </span>
                    {reply.is_edited && (
                      <span className="text-[10px] text-muted-foreground">(edited)</span>
                    )}
                  </div>
                  <MarkdownRenderer content={reply.content} />
                </div>
              </div>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Reply composer */}
      <div className="px-4 pb-4">
        <div className="flex items-end gap-2 rounded-lg border border-border bg-muted p-2">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Reply..."
            rows={1}
            className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={handleSubmit}
            disabled={!content.trim() || sending}
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
          >
            <SendHorizonal className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
