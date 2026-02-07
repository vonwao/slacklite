import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, ArrowLeft, Hash } from 'lucide-react';
import Link from 'next/link';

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
    .select('*')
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

  // Get channels
  const { data: channels } = await supabase
    .from('channels')
    .select('*')
    .eq('workspace_id', workspace.id)
    .eq('is_archived', false)
    .order('name');

  // Get member count
  const { count: memberCount } = await supabase
    .from('workspace_members')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspace.id);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="w-full max-w-lg mx-4 space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="size-5" />
          </Link>
          <Link href={`/workspace/${slug}/settings`}>
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white gap-2">
              <Settings className="size-4" />
              Settings
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 text-white font-bold text-lg">
                {workspace.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <CardTitle>{workspace.name}</CardTitle>
                <CardDescription>
                  {memberCount} {memberCount === 1 ? 'member' : 'members'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Channels</h3>
            <div className="space-y-1">
              {channels && channels.length > 0 ? (
                channels.map((channel) => (
                  <div
                    key={channel.id}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
                  >
                    <Hash className="size-4 text-muted-foreground" />
                    <span>{channel.name}</span>
                    {channel.description && (
                      <span className="text-xs text-muted-foreground ml-2">
                        {channel.description}
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground py-2">No channels yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
