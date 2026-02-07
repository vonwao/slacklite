'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface TypingUser {
  userId: string;
  displayName: string;
}

const TYPING_TIMEOUT_MS = 3000;

export function useTypingIndicator(channelId: string, currentUserId: string, displayName: string) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    if (!channelId || !currentUserId) return;

    const supabase = createClient();
    const channel = supabase.channel(`typing:${channelId}`);

    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === currentUserId) return;

        setTypingUsers((prev) => {
          const exists = prev.some((u) => u.userId === payload.userId);
          if (payload.isTyping) {
            if (exists) return prev;
            return [...prev, { userId: payload.userId, displayName: payload.displayName }];
          }
          return prev.filter((u) => u.userId !== payload.userId);
        });
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [channelId, currentUserId]);

  // Auto-remove stale typing users after timeout
  useEffect(() => {
    if (typingUsers.length === 0) return;

    const timer = setTimeout(() => {
      setTypingUsers([]);
    }, TYPING_TIMEOUT_MS + 500);

    return () => clearTimeout(timer);
  }, [typingUsers]);

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      if (!channelRef.current) return;
      if (isTyping === isTypingRef.current) return;

      isTypingRef.current = isTyping;
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: {
          userId: currentUserId,
          displayName,
          isTyping,
        },
      });
    },
    [currentUserId, displayName]
  );

  const startTyping = useCallback(() => {
    sendTyping(true);

    // Auto-stop after timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
    }, TYPING_TIMEOUT_MS);
  }, [sendTyping]);

  const stopTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    sendTyping(false);
  }, [sendTyping]);

  return { typingUsers, startTyping, stopTyping };
}
