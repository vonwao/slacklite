'use client';

import { useState, useEffect } from 'react';
import { Pin, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { fetchPinnedMessages, unpinMessage } from '@/app/workspace/[slug]/actions';

interface PinnedMessage {
  id: string;
  message_id: string;
  created_at: string;
  message: {
    id: string;
    content: string;
    created_at: string;
    user: {
      display_name: string | null;
      email: string;
    };
  };
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export function PinnedMessagesPanel({
  channelId,
  onClose,
}: {
  channelId: string;
  onClose: () => void;
}) {
  const [pins, setPins] = useState<PinnedMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const result = await fetchPinnedMessages(channelId);
      setPins((result.pins ?? []) as PinnedMessage[]);
      setLoading(false);
    }
    load();
  }, [channelId]);

  const handleUnpin = async (messageId: string) => {
    await unpinMessage(messageId);
    setPins(prev => prev.filter(p => p.message_id !== messageId));
  };

  return (
    <div className="w-80 border-l border-border bg-background flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Pin className="size-4 text-amber-500" />
          <span className="font-semibold text-sm">Pinned Messages</span>
          <span className="text-xs text-muted-foreground">({pins.length})</span>
        </div>
        <Button size="icon-xs" variant="ghost" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            Loading...
          </div>
        ) : pins.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            No pinned messages
          </div>
        ) : (
          <div className="space-y-3">
            {pins.map((pin) => (
              <div
                key={pin.id}
                className="group rounded-lg border border-border p-2.5 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <Avatar className="size-6 shrink-0 mt-0.5">
                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                      {getInitials(pin.message.user?.display_name || pin.message.user?.email || '?')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-semibold text-foreground">
                        {pin.message.user?.display_name || pin.message.user?.email || 'Unknown'}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(pin.message.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="text-sm mt-0.5 line-clamp-3">
                      <MarkdownRenderer content={pin.message.content} />
                    </div>
                  </div>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => handleUnpin(pin.message_id)}
                    className="hidden group-hover:flex text-muted-foreground hover:text-destructive shrink-0"
                    title="Unpin"
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
