'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface PresenceState {
  userId: string;
  status: 'online' | 'away';
  lastSeen: string;
}

export function usePresence(workspaceId: string, currentUserId: string) {
  const [onlineUsers, setOnlineUsers] = useState<Map<string, PresenceState>>(new Map());
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!workspaceId || !currentUserId) return;

    const supabase = createClient();
    const channel = supabase.channel(`presence:${workspaceId}`, {
      config: { presence: { key: currentUserId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceState>();
        const users = new Map<string, PresenceState>();
        for (const [userId, presences] of Object.entries(state)) {
          if (presences.length > 0) {
            users.set(userId, presences[0] as PresenceState);
          }
        }
        setOnlineUsers(users);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            userId: currentUserId,
            status: 'online',
            lastSeen: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [workspaceId, currentUserId]);

  const isOnline = (userId: string) => onlineUsers.has(userId);
  const onlineCount = onlineUsers.size;

  return { onlineUsers, isOnline, onlineCount };
}
