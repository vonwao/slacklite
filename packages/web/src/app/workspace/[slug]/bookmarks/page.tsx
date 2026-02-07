import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { Bookmark, Hash } from 'lucide-react';
import Link from 'next/link';

export default async function BookmarksPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('slug', slug)
    .single();

  if (!workspace) notFound();

  // Fetch bookmarks with message, user, and channel data
  const { data: bookmarks } = await supabase
    .from('bookmarks')
    .select('*, message:messages(*, user:users(*), channel:channels(name))')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // Filter to only bookmarks from this workspace
  const filteredBookmarks = (bookmarks ?? []).filter(
    (b: { message: { workspace_id: string } | null }) =>
      b.message && b.message.workspace_id === workspace.id
  );

  return (
    <div className="flex flex-1 flex-col bg-background">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-6 py-3">
        <Bookmark className="size-4 text-muted-foreground" />
        <h1 className="font-semibold text-foreground">Bookmarks</h1>
        <span className="text-sm text-muted-foreground ml-2">
          {filteredBookmarks.length} saved {filteredBookmarks.length === 1 ? 'message' : 'messages'}
        </span>
      </div>

      {/* Bookmarks list */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {filteredBookmarks.length === 0 ? (
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            No bookmarked messages yet. Click the bookmark icon on any message to save it here.
          </div>
        ) : (
          <div className="space-y-3 max-w-2xl">
            {filteredBookmarks.map((bookmark: {
              id: string;
              created_at: string;
              message: {
                id: string;
                content: string;
                created_at: string;
                channel: { name: string } | null;
                user: { display_name: string | null; email: string } | null;
              };
            }) => (
              <div
                key={bookmark.id}
                className="rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-foreground">
                    {bookmark.message.user?.display_name || bookmark.message.user?.email || 'Unknown'}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(bookmark.message.created_at).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                  {bookmark.message.channel && (
                    <Link
                      href={`/workspace/${slug}/channel/${bookmark.message.channel.name}`}
                      className="inline-flex items-center gap-0.5 text-[10px] text-primary hover:underline"
                    >
                      <Hash className="size-2.5" />
                      {bookmark.message.channel.name}
                    </Link>
                  )}
                </div>
                <p className="text-sm text-foreground/80 line-clamp-3">
                  {bookmark.message.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
