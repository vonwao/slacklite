import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Get workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id, slug')
    .eq('slug', slug)
    .single();

  if (!workspace) notFound();

  // Find the #general channel (or first channel) to redirect to
  const { data: channels } = await supabase
    .from('channels')
    .select('name')
    .eq('workspace_id', workspace.id)
    .eq('is_archived', false)
    .order('name');

  if (channels && channels.length > 0) {
    const general = channels.find((c) => c.name === 'general');
    const target = general ?? channels[0];
    redirect(`/workspace/${slug}/channel/${target.name}`);
  }

  // No channels yet — show a welcome message
  return (
    <div className="flex flex-1 items-center justify-center bg-background text-muted-foreground">
      <div className="text-center space-y-2">
        <h2 className="text-lg font-medium text-foreground">Welcome to your workspace</h2>
        <p className="text-sm">Create a channel to get started.</p>
      </div>
    </div>
  );
}
