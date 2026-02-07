import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { MemberList } from '@/components/member-list';
import { InviteMemberDialog } from '@/components/invite-member-dialog';
import { WorkspaceSettingsForm } from './workspace-settings-form';
import { DeleteWorkspaceButton } from './delete-workspace-button';

export default async function WorkspaceSettingsPage({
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

  // Get current user's membership
  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspace.id)
    .eq('user_id', user.id)
    .single();

  if (!membership) notFound();

  // Get all members with user info
  const { data: members } = await supabase
    .from('workspace_members')
    .select(`
      id,
      user_id,
      role,
      joined_at,
      user:users (
        id,
        email,
        display_name,
        avatar_url
      )
    `)
    .eq('workspace_id', workspace.id)
    .order('joined_at');

  const isOwner = membership.role === 'owner';
  const canManage = membership.role === 'owner' || membership.role === 'admin';

  return (
    <div className="flex min-h-screen items-start justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-8">
      <div className="w-full max-w-2xl mx-4 space-y-4">
        <div className="flex items-center gap-3">
          <Link href={`/workspace/${slug}`} className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-lg font-semibold text-white">Workspace Settings</h1>
        </div>

        {canManage && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">General</CardTitle>
              <CardDescription>Manage your workspace settings</CardDescription>
            </CardHeader>
            <CardContent>
              <WorkspaceSettingsForm
                workspaceId={workspace.id}
                currentName={workspace.name}
              />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Members</CardTitle>
                <CardDescription>
                  {members?.length ?? 0} {(members?.length ?? 0) === 1 ? 'member' : 'members'}
                </CardDescription>
              </div>
              {canManage && (
                <InviteMemberDialog workspaceId={workspace.id} />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <MemberList
              members={(members ?? []) as any}
              workspaceId={workspace.id}
              currentUserId={user.id}
              currentUserRole={membership.role}
            />
          </CardContent>
        </Card>

        {isOwner && (
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Permanently delete this workspace and all its data.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DeleteWorkspaceButton
                workspaceId={workspace.id}
                workspaceName={workspace.name}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
