'use client';

import { useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

interface UseNotificationsOptions {
  workspaceId: string;
  currentUserId: string;
  currentUserDisplayName: string;
}

function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function useNotifications({ workspaceId, currentUserId, currentUserDisplayName }: UseNotificationsOptions) {
  const permissionRef = useRef(getNotificationPermission());

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;

    const result = await Notification.requestPermission();
    permissionRef.current = result;
    return result === 'granted';
  }, []);

  const showNotification = useCallback(
    (title: string, body: string, channelPath?: string) => {
      if (permissionRef.current !== 'granted') return;
      if (document.hasFocus()) return; // Don't notify if tab is focused

      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: `slacklite-${workspaceId}`,
      });

      if (channelPath) {
        notification.onclick = () => {
          window.focus();
          window.location.href = channelPath;
          notification.close();
        };
      }
    },
    [workspaceId]
  );

  // Auto-request permission on first use
  useEffect(() => {
    if (permissionRef.current === 'default') {
      requestPermission();
    }
  }, [requestPermission]);

  // Subscribe to workspace-wide message notifications via broadcast
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`notifications:${workspaceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        async (payload) => {
          const msg = payload.new as {
            id: string;
            user_id: string;
            content: string;
            channel_id: string | null;
            dm_channel_id: string | null;
            workspace_id: string;
          };

          // Don't notify for own messages
          if (msg.user_id === currentUserId) return;

          // Check if user is mentioned
          const mentionPattern = new RegExp(
            `@(${currentUserDisplayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|channel|here)\\b`,
            'i'
          );
          const isMentioned = mentionPattern.test(msg.content);
          const isDM = !!msg.dm_channel_id;

          // Only notify for mentions and DMs
          if (!isMentioned && !isDM) return;

          // Fetch sender info
          const { data: sender } = await supabase
            .from('users')
            .select('display_name, email')
            .eq('id', msg.user_id)
            .single();

          const senderName = sender?.display_name || sender?.email || 'Someone';
          const preview = msg.content.length > 80
            ? msg.content.slice(0, 80) + '...'
            : msg.content;

          if (isDM) {
            showNotification(
              `${senderName} sent you a message`,
              preview
            );
          } else if (isMentioned) {
            showNotification(
              `${senderName} mentioned you`,
              preview
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [workspaceId, currentUserId, currentUserDisplayName, showNotification]);

  return { requestPermission };
}
