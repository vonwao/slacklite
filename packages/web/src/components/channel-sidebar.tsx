'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Hash, Lock, ChevronDown, Settings, Circle } from 'lucide-react';
import { CreateChannelDialog } from '@/components/create-channel-dialog';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { usePresenceContext } from '@/components/presence-provider';

interface ChannelItem {
  id: string;
  name: string;
  is_private: boolean;
}

export function ChannelSidebar({
  workspace,
  channels,
  role,
}: {
  workspace: { id: string; name: string; slug: string };
  channels: ChannelItem[];
  role: string;
}) {
  const pathname = usePathname();
  const { onlineCount } = usePresenceContext();

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-sidebar text-sidebar-foreground">
      {/* Workspace header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <Link
          href={`/workspace/${workspace.slug}`}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <span className="font-semibold text-sm truncate">
            {workspace.name}
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {(role === 'owner' || role === 'admin') && (
            <Link
              href={`/workspace/${workspace.slug}/settings`}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Settings className="size-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Channel list */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Channels
          </span>
          <CreateChannelDialog workspaceId={workspace.id} slug={workspace.slug} />
        </div>
        <div className="mt-1 space-y-0.5">
          {channels.map((channel) => {
            const isActive =
              pathname === `/workspace/${workspace.slug}/channel/${channel.name}`;
            return (
              <Link
                key={channel.id}
                href={`/workspace/${workspace.slug}/channel/${channel.name}`}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground'
                )}
              >
                {channel.is_private ? (
                  <Lock className="size-3.5 shrink-0" />
                ) : (
                  <Hash className="size-3.5 shrink-0" />
                )}
                <span className="truncate">{channel.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Online presence count */}
      <div className="border-t border-border px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Circle className="size-2 fill-green-500 text-green-500" />
          <span>{onlineCount} online</span>
        </div>
      </div>
    </div>
  );
}
