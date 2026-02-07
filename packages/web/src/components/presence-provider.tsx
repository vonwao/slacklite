'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { usePresence } from '@/hooks/use-presence';

interface PresenceContextValue {
  isOnline: (userId: string) => boolean;
  onlineCount: number;
}

const PresenceContext = createContext<PresenceContextValue>({
  isOnline: () => false,
  onlineCount: 0,
});

export function PresenceProvider({
  workspaceId,
  currentUserId,
  children,
}: {
  workspaceId: string;
  currentUserId: string;
  children: ReactNode;
}) {
  const { isOnline, onlineCount } = usePresence(workspaceId, currentUserId);

  return (
    <PresenceContext.Provider value={{ isOnline, onlineCount }}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresenceContext() {
  return useContext(PresenceContext);
}
