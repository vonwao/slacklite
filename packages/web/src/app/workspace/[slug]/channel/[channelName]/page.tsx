import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Hash, Lock, Users } from 'lucide-react';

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
        <div className="flex items-center gap-1 text-muted-foreground text-sm">
          <Users className="size-4" />
          <span>{memberCount}</span>
        </div>
      </div>

      {/* Message area placeholder */}
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-2xl font-bold text-foreground">
            {channel.is_private ? <Lock className="size-6" /> : <Hash className="size-6" />}
            {channel.name}
          </div>
          {channel.description && (
            <p className="text-sm text-muted-foreground">{channel.description}</p>
          )}
          <p className="text-sm">
            This is the beginning of the <strong className="text-foreground">#{channel.name}</strong> channel.
          </p>
        </div>
      </div>

      {/* Message input placeholder */}
      <div className="px-4 pb-4">
        <div className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
          Message #{channel.name}
        </div>
      </div>
    </div>
  );
}
