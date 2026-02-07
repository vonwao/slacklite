import { createClient } from '@/lib/supabase/server';
import { signout } from './auth/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            SlackLite
          </CardTitle>
          <CardDescription>
            Lightweight team chat for small teams
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user?.email}</span>
          </p>
          <form>
            <Button formAction={signout} variant="outline" className="w-full" size="lg">
              Sign Out
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Self-hosted &bull; Open Source &bull; Privacy-first
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
