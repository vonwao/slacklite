'use client';

import { useState } from 'react';
import { Pin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PinnedMessagesPanel } from '@/components/pinned-messages-panel';

export function ChannelHeaderPins({
  pinCount,
  channelId,
}: {
  pinCount: number;
  channelId: string;
}) {
  const [showPins, setShowPins] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowPins(!showPins)}
        className={`h-7 gap-1 text-xs ${showPins ? 'text-amber-500' : 'text-muted-foreground'}`}
      >
        <Pin className="size-3.5" />
        {pinCount > 0 && <span>{pinCount}</span>}
      </Button>
      {showPins && (
        <div className="fixed inset-0 z-50" onClick={() => setShowPins(false)}>
          <div className="absolute right-0 top-0 h-full" onClick={(e) => e.stopPropagation()}>
            <PinnedMessagesPanel channelId={channelId} onClose={() => setShowPins(false)} />
          </div>
        </div>
      )}
    </>
  );
}
