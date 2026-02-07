'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Hash, Lock, ChevronDown, Settings } from 'lucide-react';
import { CreateChannelDialog } from '@/components/create-channel-dialog';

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

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-slate-300">
      {/* Workspace header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <Link href={`/workspace/${workspace.slug}`} className="flex items-center gap-2 hover:text-white transition-colors">
          <div className="flex size-7 items-center justify-center rounded bg-gradient-to-br from-purple-500 to-pink-500 text-white font-bold text-xs">
            {workspace.name.charAt(0).toUpperCase()}
          </div>
          <span className="font-semibold text-white text-sm truncate">{workspace.name}</span>
          <ChevronDown className="size-3.5 text-slate-400 shrink-0" />
        </Link>
        {(role === 'owner' || role === 'admin') && (
          <Link href={`/workspace/${workspace.slug}/settings`} className="text-slate-400 hover:text-white transition-colors">
            <Settings className="size-4" />
          </Link>
        )}
      </div>

      {/* Channel list */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Channels</span>
          <CreateChannelDialog workspaceId={workspace.id} slug={workspace.slug} />
        </div>
        <div className="mt-1 space-y-0.5">
          {channels.map((channel) => {
            const isActive = pathname === `/workspace/${workspace.slug}/channel/${channel.name}`;
            return (
              <Link
                key={channel.id}
                href={`/workspace/${workspace.slug}/channel/${channel.name}`}
                className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors ${
                  isActive
                    ? 'bg-purple-600/30 text-white font-medium'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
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
    </div>
  );
}
