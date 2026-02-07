import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { signout } from './auth/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CreateWorkspaceDialog } from '@/components/create-workspace-dialog';
import { ChevronRight, Users } from 'lucide-react';
import Link from 'next/link';

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Get workspaces the user belongs to
  const { data: memberships } = await supabase
    .from('workspace_members')
    .select(`
      role,
      workspace:workspaces (
        id,
        name,
        slug,
        icon_url
      )
    `)
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false });

  const workspaces = memberships
    ?.filter((m) => m.workspace)
    .map((m) => {
      const ws = m.workspace as unknown as { id: string; name: string; slug: string; icon_url: string | null };
      return { ...ws, role: m.role as string };
    }) ?? [];

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-purple-950/20 to-background">
      <div className="w-full max-w-lg mx-4 space-y-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              SlackLite
            </CardTitle>
            <CardDescription>
              Signed in as {user.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {workspaces.length === 0 ? (
              <div className="text-center py-6">
                <Users className="mx-auto size-12 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground mb-4">
                  You don&apos;t belong to any workspaces yet.
                </p>
                <CreateWorkspaceDialog />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {workspaces.map((ws) => (
                    <Link
                      key={ws.id}
                      href={`/workspace/${ws.slug}`}
                      className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 text-white font-bold text-sm">
                          {ws.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{ws.name}</div>
                          <div className="text-xs text-muted-foreground capitalize">{ws.role}</div>
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  ))}
                </div>
                <div className="flex justify-center pt-2">
                  <CreateWorkspaceDialog />
                </div>
              </>
            )}
          </CardContent>
        </Card>
        <div className="text-center">
          <form>
            <Button formAction={signout} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              Sign Out
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
