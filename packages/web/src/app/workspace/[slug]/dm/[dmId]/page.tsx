import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Users } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DMView } from '@/components/dm-view';

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export default async function DMPage({
  params,
}: {
  params: Promise<{ slug: string; dmId: string }>;
}) {
  const { slug, dmId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Get workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('slug', slug)
    .single();

  if (!workspace) notFound();

  // Get DM channel
  const { data: dmChannel } = await supabase
    .from('direct_message_channels')
    .select('*')
    .eq('id', dmId)
    .eq('workspace_id', workspace.id)
    .single();

  if (!dmChannel) notFound();

  // Get DM members with user data
  const { data: dmMembers } = await supabase
    .from('direct_message_members')
    .select('user_id, user:users(*)')
    .eq('dm_channel_id', dmId);

  if (!dmMembers) notFound();

  // Verify current user is a member
  const isMember = dmMembers.some((m) => m.user_id === user.id);
  if (!isMember) notFound();

  // Get current user profile
  const { data: userProfile } = await supabase
    .from('users')
    .select('display_name, email')
    .eq('id', user.id)
    .single();

  // Build display name from other members
  const otherMembers = dmMembers.filter((m) => m.user_id !== user.id);
  const dmDisplayName = otherMembers
    .map((m) => {
      const u = m.user as unknown as { display_name: string | null; email: string };
      return u.display_name || u.email;
    })
    .join(', ');

  const isGroupDM = dmMembers.length > 2;

  // Get workspace members for mention autocomplete
  const { data: allMembers } = await supabase
    .from('workspace_members')
    .select('user_id, user:users(id, display_name, email)')
    .eq('workspace_id', workspace.id);

  const workspaceUsers = (allMembers ?? []).map((m) => {
    const u = m.user as unknown as { id: string; display_name: string | null; email: string };
    return { id: u.id, display_name: u.display_name, email: u.email };
  });

  // Fetch messages with user data
  const { data: messages } = await supabase
    .from('messages')
    .select('*, user:users(*)')
    .eq('dm_channel_id', dmId)
    .is('thread_id', null)
    .order('created_at', { ascending: true })
    .limit(100);

  // Fetch reactions
  const messageIds = (messages ?? []).map((m: { id: string }) => m.id);
  const { data: reactions } = messageIds.length > 0
    ? await supabase
        .from('message_reactions')
        .select('*')
        .in('message_id', messageIds)
    : { data: [] };

  // Fetch reply counts
  const { data: replyCounts } = messageIds.length > 0
    ? await supabase
        .from('messages')
        .select('thread_id, id')
        .in('thread_id', messageIds)
    : { data: [] };

  // Fetch attachments for these messages
  const { data: attachments } = messageIds.length > 0
    ? await supabase
        .from('attachments')
        .select('*')
        .in('message_id', messageIds)
    : { data: [] };

  const threadInfo: Record<string, { count: number; lastReplyAt: string }> = {};
  for (const reply of replyCounts ?? []) {
    if (!reply.thread_id) continue;
    if (!threadInfo[reply.thread_id]) {
      threadInfo[reply.thread_id] = { count: 0, lastReplyAt: '' };
    }
    threadInfo[reply.thread_id].count++;
  }

  return (
    <div className="flex flex-1 flex-col bg-background">
      {/* DM header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-3">
        <div className="flex items-center gap-3">
          {isGroupDM ? (
            <div className="flex items-center justify-center size-8 rounded-full bg-primary/10">
              <Users className="size-4 text-primary" />
            </div>
          ) : otherMembers[0] ? (
            <Avatar className="size-8">
              <AvatarFallback className="text-xs bg-primary/10 text-primary">
                {getInitials(
                  (otherMembers[0].user as unknown as { display_name: string | null; email: string }).display_name ||
                  (otherMembers[0].user as unknown as { display_name: string | null; email: string }).email ||
                  '?'
                )}
              </AvatarFallback>
            </Avatar>
          ) : null}
          <div>
            <h1 className="font-semibold text-foreground">{dmDisplayName}</h1>
            {isGroupDM && (
              <span className="text-xs text-muted-foreground">
                {dmMembers.length} members
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground text-sm">
          <Users className="size-4" />
          <span>{dmMembers.length}</span>
        </div>
      </div>

      {/* Messages + typing + composer */}
      <DMView
        dmChannelId={dmId}
        workspaceId={workspace.id}
        displayName={dmDisplayName}
        initialMessages={messages ?? []}
        initialReactions={reactions ?? []}
        initialAttachments={attachments ?? []}
        initialThreadInfo={threadInfo}
        currentUserId={user.id}
        currentUserDisplayName={userProfile?.display_name || userProfile?.email || 'Unknown'}
        workspaceUsers={workspaceUsers}
      />
    </div>
  );
}
