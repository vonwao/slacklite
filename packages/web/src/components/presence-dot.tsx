'use client';

import { cn } from '@/lib/utils';

export function PresenceDot({ online, className }: { online: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block size-2.5 rounded-full border-2 border-background',
        online ? 'bg-green-500' : 'bg-muted-foreground/40',
        className
      )}
      title={online ? 'Online' : 'Offline'}
    />
  );
}
