'use client';

import type { ReactNode } from 'react';
import { useNotifications } from '@/hooks/use-notifications';

export function NotificationProvider({
  workspaceId,
  currentUserId,
  currentUserDisplayName,
  children,
}: {
  workspaceId: string;
  currentUserId: string;
  currentUserDisplayName: string;
  children: ReactNode;
}) {
  useNotifications({ workspaceId, currentUserId, currentUserDisplayName });
  return <>{children}</>;
}
