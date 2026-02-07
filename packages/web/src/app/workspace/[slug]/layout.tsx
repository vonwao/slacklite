import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { ChannelSidebar } from '@/components/channel-sidebar';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { MobileNavToggle } from '@/components/mobile-nav-toggle';
import { PresenceProvider } from '@/components/presence-provider';

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Get workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id, name, slug')
    .eq('slug', slug)
    .single();

  if (!workspace) notFound();

  // Get membership
  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspace.id)
    .eq('user_id', user.id)
    .single();

  if (!membership) notFound();

  // Get channels (public + private ones user is a member of)
  const { data: channels } = await supabase
    .from('channels')
    .select('*')
    .eq('workspace_id', workspace.id)
    .eq('is_archived', false)
    .order('name');

  // Get all workspaces for the sidebar
  const { data: memberships } = await supabase
    .from('workspace_members')
    .select(`
      workspace:workspaces (
        id,
        name,
        slug,
        icon_url
      )
    `)
    .eq('user_id', user.id);

  const workspaces = memberships
    ?.filter((m) => m.workspace)
    .map((m) => m.workspace as unknown as { id: string; name: string; slug: string; icon_url: string | null })
    ?? [];

  return (
    <PresenceProvider workspaceId={workspace.id} currentUserId={user.id}>
      <div className="flex h-dvh bg-background">
        {/* Column 1: Workspace sidebar (icons) - hidden on mobile */}
        <div className="hidden md:flex">
          <WorkspaceSidebar workspaces={workspaces} currentSlug={slug} />
        </div>

        {/* Column 2: Channel sidebar - hidden on mobile, shown via sheet */}
        <div className="hidden md:flex">
          <ChannelSidebar
            workspace={workspace}
            channels={channels ?? []}
            role={membership.role}
          />
        </div>

        {/* Column 3: Main content */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Mobile header */}
          <div className="flex md:hidden items-center gap-2 border-b border-border px-3 py-2">
            <MobileNavToggle
              workspace={workspace}
              channels={channels ?? []}
              role={membership.role}
              workspaces={workspaces}
              currentSlug={slug}
            />
            <span className="font-semibold text-sm text-foreground truncate">
              {workspace.name}
            </span>
          </div>
          {children}
        </main>
      </div>
    </PresenceProvider>
  );
}
