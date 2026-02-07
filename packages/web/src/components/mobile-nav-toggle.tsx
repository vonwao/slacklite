'use client';

import { useState } from 'react';
import { Menu } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { ChannelSidebar } from '@/components/channel-sidebar';

interface ChannelItem {
  id: string;
  name: string;
  is_private: boolean;
}

interface Workspace {
  id: string;
  name: string;
  slug: string;
  icon_url?: string | null;
}

export function MobileNavToggle({
  workspace,
  channels,
  role,
  workspaces,
  currentSlug,
}: {
  workspace: { id: string; name: string; slug: string };
  channels: ChannelItem[];
  role: string;
  workspaces: Workspace[];
  currentSlug: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Menu className="size-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-80 flex">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <div onClick={() => setOpen(false)} className="flex flex-1">
          <WorkspaceSidebar workspaces={workspaces} currentSlug={currentSlug} />
          <ChannelSidebar
            workspace={workspace}
            channels={channels}
            role={role}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
