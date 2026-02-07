import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { ChannelSidebar } from '@/components/channel-sidebar';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { MobileNavToggle } from '@/components/mobile-nav-toggle';
import { PresenceProvider } from '@/components/presence-provider';
import { NotificationProvider } from '@/components/notification-provider';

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

  // Get current user profile for notifications
  const { data: userProfile } = await supabase
    .from('users')
    .select('display_name, email')
    .eq('id', user.id)
    .single();

  const currentUserDisplayName = userProfile?.display_name || userProfile?.email || 'Unknown';

  // Get channels (public + private ones user is a member of)
  const { data: channels } = await supabase
    .from('channels')
    .select('*')
    .eq('workspace_id', workspace.id)
    .eq('is_archived', false)
    .order('name');

  // Get DM channels for this workspace
  const { data: dmChannels } = await supabase
    .from('direct_message_channels')
    .select('id, created_at')
    .eq('workspace_id', workspace.id)
    .order('created_at', { ascending: false });

  // Get DM members with user data for display
  const dmChannelIds = (dmChannels ?? []).map((d) => d.id);
  const { data: dmMembers } = dmChannelIds.length > 0
    ? await supabase
        .from('direct_message_members')
        .select('dm_channel_id, user_id, user:users(id, display_name, email)')
        .in('dm_channel_id', dmChannelIds)
    : { data: [] };

  // Build DM list with display names
  const dmList = (dmChannels ?? []).map((dm) => {
    const members = (dmMembers ?? []).filter((m) => m.dm_channel_id === dm.id);
    const otherMembers = members.filter((m) => m.user_id !== user.id);
    const displayName = otherMembers
      .map((m) => {
        const u = m.user as unknown as { display_name: string | null; email: string };
        return u.display_name || u.email;
      })
      .join(', ');
    return {
      id: dm.id,
      displayName: displayName || 'You',
      memberCount: members.length,
      isGroup: members.length > 2,
    };
  });

  // Get workspace members for starting new DMs
  const { data: allMembers } = await supabase
    .from('workspace_members')
    .select('user_id, user:users(id, display_name, email)')
    .eq('workspace_id', workspace.id);

  const workspaceUsers = (allMembers ?? [])
    .filter((m) => m.user_id !== user.id)
    .map((m) => {
      const u = m.user as unknown as { id: string; display_name: string | null; email: string };
      return { id: u.id, display_name: u.display_name, email: u.email };
    });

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
      <NotificationProvider workspaceId={workspace.id} currentUserId={user.id} currentUserDisplayName={currentUserDisplayName}>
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
            dmList={dmList}
            workspaceUsers={workspaceUsers}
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
              dmList={dmList}
              workspaceUsers={workspaceUsers}
            />
            <span className="font-semibold text-sm text-foreground truncate">
              {workspace.name}
            </span>
          </div>
          {children}
        </main>
      </div>
      </NotificationProvider>
    </PresenceProvider>
  );
}
