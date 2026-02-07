'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Plus, Home } from 'lucide-react';

interface Workspace {
  id: string;
  name: string;
  slug: string;
  icon_url?: string | null;
}

export function WorkspaceSidebar({
  workspaces,
  currentSlug,
}: {
  workspaces: Workspace[];
  currentSlug?: string;
}) {
  const pathname = usePathname();

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex h-full w-16 flex-col items-center gap-2 bg-sidebar border-r border-sidebar-border py-3">
        {/* Home button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="/"
              className={cn(
                'flex size-10 items-center justify-center rounded-xl transition-all',
                !currentSlug
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/80'
              )}
            >
              <Home className="size-5" />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Home</TooltipContent>
        </Tooltip>

        <div className="mx-auto w-8 border-t border-sidebar-border" />

        {/* Workspace list */}
        {workspaces.map((ws) => {
          const isActive =
            currentSlug === ws.slug ||
            pathname.startsWith(`/workspace/${ws.slug}`);
          return (
            <Tooltip key={ws.id}>
              <TooltipTrigger asChild>
                <Link
                  href={`/workspace/${ws.slug}`}
                  className={cn(
                    'flex size-10 items-center justify-center rounded-xl font-bold text-sm transition-all',
                    isActive
                      ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white ring-2 ring-purple-400/50'
                      : 'bg-sidebar-accent text-sidebar-accent-foreground hover:rounded-lg hover:bg-gradient-to-br hover:from-purple-500/80 hover:to-pink-500/80 hover:text-white'
                  )}
                >
                  {ws.name.charAt(0).toUpperCase()}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">{ws.name}</TooltipContent>
            </Tooltip>
          );
        })}

        {/* Add workspace */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="/?create=true"
              className="flex size-10 items-center justify-center rounded-xl bg-sidebar-accent text-sidebar-accent-foreground hover:bg-green-600 hover:text-white transition-all"
            >
              <Plus className="size-5" />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Add a workspace</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
