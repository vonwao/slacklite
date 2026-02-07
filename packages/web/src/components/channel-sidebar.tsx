'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Hash, Lock, ChevronDown, Settings, Circle, MessageCircle, Users, Bookmark } from 'lucide-react';
import { CreateChannelDialog } from '@/components/create-channel-dialog';
import { NewDMDialog } from '@/components/new-dm-dialog';
import { SearchDialog } from '@/components/search-dialog';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { usePresenceContext } from '@/components/presence-provider';

interface ChannelItem {
  id: string;
  name: string;
  is_private: boolean;
}

interface DMItem {
  id: string;
  displayName: string;
  memberCount: number;
  isGroup: boolean;
}

interface WorkspaceUser {
  id: string;
  display_name: string | null;
  email: string;
}

export function ChannelSidebar({
  workspace,
  channels,
  role,
  dmList = [],
  workspaceUsers = [],
}: {
  workspace: { id: string; name: string; slug: string };
  channels: ChannelItem[];
  role: string;
  dmList?: DMItem[];
  workspaceUsers?: WorkspaceUser[];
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

      {/* Search */}
      <div className="px-3 py-2">
        <SearchDialog
          workspace={workspace}
          channels={channels}
          workspaceUsers={workspaceUsers}
        />
      </div>

      {/* Bookmarks link */}
      <div className="px-2 pb-1">
        <Link
          href={`/workspace/${workspace.slug}/bookmarks`}
          className={cn(
            'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
            pathname === `/workspace/${workspace.slug}/bookmarks`
              ? 'bg-accent text-accent-foreground font-medium'
              : 'text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground'
          )}
        >
          <Bookmark className="size-3.5 shrink-0" />
          <span>Bookmarks</span>
        </Link>
      </div>

      {/* Channel + DM list */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {/* Channels section */}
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

        {/* Direct Messages section */}
        <div className="flex items-center justify-between px-2 mb-1 mt-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Direct Messages
          </span>
          <NewDMDialog workspaceId={workspace.id} workspaceUsers={workspaceUsers} />
        </div>
        <div className="mt-1 space-y-0.5">
          {dmList.map((dm) => {
            const isActive = pathname === `/workspace/${workspace.slug}/dm/${dm.id}`;
            return (
              <Link
                key={dm.id}
                href={`/workspace/${workspace.slug}/dm/${dm.id}`}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground'
                )}
              >
                {dm.isGroup ? (
                  <Users className="size-3.5 shrink-0" />
                ) : (
                  <MessageCircle className="size-3.5 shrink-0" />
                )}
                <span className="truncate">{dm.displayName}</span>
              </Link>
            );
          })}
          {dmList.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">
              No conversations yet
            </p>
          )}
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
