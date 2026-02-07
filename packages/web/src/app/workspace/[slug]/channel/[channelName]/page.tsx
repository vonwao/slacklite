import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Hash, Lock, Users } from 'lucide-react';
import { ChannelView } from '@/components/channel-view';
import { ChannelHeaderPins } from '@/components/channel-header-pins';

export default async function ChannelPage({
  params,
}: {
  params: Promise<{ slug: string; channelName: string }>;
}) {
  const { slug, channelName } = await params;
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

  // Get channel
  const { data: channel } = await supabase
    .from('channels')
    .select('*')
    .eq('workspace_id', workspace.id)
    .eq('name', decodeURIComponent(channelName))
    .single();

  if (!channel) notFound();

  // Get current user profile
  const { data: userProfile } = await supabase
    .from('users')
    .select('display_name, email')
    .eq('id', user.id)
    .single();

  // Get member count for this channel (for private: channel_members, for public: workspace_members)
  let memberCount = 0;
  if (channel.is_private) {
    const { count } = await supabase
      .from('channel_members')
      .select('*', { count: 'exact', head: true })
      .eq('channel_id', channel.id);
    memberCount = count ?? 0;
  } else {
    const { count } = await supabase
      .from('workspace_members')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspace.id);
    memberCount = count ?? 0;
  }

  // Get workspace members for mention autocomplete
  const { data: allMembers } = await supabase
    .from('workspace_members')
    .select('user_id, user:users(id, display_name, email)')
    .eq('workspace_id', workspace.id);

  const workspaceUsers = (allMembers ?? []).map((m) => {
    const u = m.user as unknown as { id: string; display_name: string | null; email: string };
    return { id: u.id, display_name: u.display_name, email: u.email };
  });

  // Fetch messages with user data (newest 50, ascending for display)
  const { data: messagesDesc } = await supabase
    .from('messages')
    .select('*, user:users(*)')
    .eq('channel_id', channel.id)
    .is('thread_id', null)
    .order('created_at', { ascending: false })
    .limit(50);

  const messages = (messagesDesc ?? []).reverse();
  const hasMoreMessages = (messagesDesc ?? []).length === 50;

  // Fetch pinned message IDs for this channel
  const { data: pinnedRows } = await supabase
    .from('pinned_messages')
    .select('message_id')
    .eq('channel_id', channel.id);

  const pinnedMessageIds = (pinnedRows ?? []).map((p: { message_id: string }) => p.message_id);

  // Fetch bookmarked message IDs for current user
  const { data: bookmarkRows } = await supabase
    .from('bookmarks')
    .select('message_id')
    .eq('user_id', user.id);

  const bookmarkedMessageIds = (bookmarkRows ?? []).map((b: { message_id: string }) => b.message_id);

  // Fetch reactions for these messages
  const messageIds = messages.map((m: { id: string }) => m.id);
  const { data: reactions } = messageIds.length > 0
    ? await supabase
        .from('message_reactions')
        .select('*')
        .in('message_id', messageIds)
    : { data: [] };

  // Fetch reply counts for top-level messages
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

  // Build a map of thread_id -> { count, lastReplyAt }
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
      {/* Channel header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-3">
        <div className="flex items-center gap-2">
          {channel.is_private ? (
            <Lock className="size-4 text-muted-foreground" />
          ) : (
            <Hash className="size-4 text-muted-foreground" />
          )}
          <h1 className="font-semibold text-foreground">{channel.name}</h1>
          {channel.description && (
            <span className="text-sm text-muted-foreground ml-2 border-l border-border pl-2">
              {channel.description}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <ChannelHeaderPins pinCount={pinnedMessageIds.length} channelId={channel.id} />
          <div className="flex items-center gap-1">
            <Users className="size-4" />
            <span>{memberCount}</span>
          </div>
        </div>
      </div>

      {/* Messages + typing + composer */}
      <ChannelView
        channelId={channel.id}
        workspaceId={workspace.id}
        channelName={channel.name}
        initialMessages={messages}
        initialReactions={reactions ?? []}
        initialAttachments={attachments ?? []}
        initialThreadInfo={threadInfo}
        initialHasMore={hasMoreMessages}
        initialPinnedMessageIds={pinnedMessageIds}
        initialBookmarkedMessageIds={bookmarkedMessageIds}
        currentUserId={user.id}
        currentUserDisplayName={userProfile?.display_name || userProfile?.email || 'Unknown'}
        workspaceUsers={workspaceUsers}
      />
    </div>
  );
}
