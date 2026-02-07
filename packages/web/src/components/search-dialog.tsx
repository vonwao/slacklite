'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Hash, X, Loader2 } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { searchMessages } from '@/app/workspace/[slug]/actions';

interface SearchResult {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  channel_id: string | null;
  dm_channel_id: string | null;
  thread_id: string | null;
  user_display_name: string | null;
  user_email: string;
  user_avatar_url: string | null;
  channel_name: string | null;
  rank: number;
}

interface ChannelItem {
  id: string;
  name: string;
}

interface WorkspaceUser {
  id: string;
  display_name: string | null;
  email: string;
}

export function SearchDialog({
  workspace,
  channels,
  workspaceUsers,
}: {
  workspace: { id: string; name: string; slug: string };
  channels: ChannelItem[];
  workspaceUsers: WorkspaceUser[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterChannel, setFilterChannel] = useState<string | undefined>();
  const [filterUser, setFilterUser] = useState<string | undefined>();
  const [showChannelFilter, setShowChannelFilter] = useState(false);
  const [showUserFilter, setShowUserFilter] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const doSearch = useCallback(
    async (searchQuery: string, channelId?: string, userId?: string) => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      const res = await searchMessages(workspace.id, searchQuery, {
        channelId,
        userId,
      });
      setResults(res.results as SearchResult[]);
      setLoading(false);
    },
    [workspace.id]
  );

  const handleQueryChange = (value: string) => {
    setQuery(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(value, filterChannel, filterUser);
    }, 300);
  };

  const handleFilterChange = (channelId?: string, userId?: string) => {
    setFilterChannel(channelId);
    setFilterUser(userId);
    setShowChannelFilter(false);
    setShowUserFilter(false);
    if (query.trim()) {
      doSearch(query, channelId, userId);
    }
  };

  const navigateToResult = (result: SearchResult) => {
    setOpen(false);
    if (result.channel_name) {
      router.push(`/workspace/${workspace.slug}/channel/${result.channel_name}`);
    } else if (result.dm_channel_id) {
      router.push(`/workspace/${workspace.slug}/dm/${result.dm_channel_id}`);
    }
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery('');
      setResults([]);
      setFilterChannel(undefined);
      setFilterUser(undefined);
      setShowChannelFilter(false);
      setShowUserFilter(false);
    }
  };

  const selectedChannelName = channels.find((c) => c.id === filterChannel)?.name;
  const selectedUser = workspaceUsers.find((u) => u.id === filterUser);
  const selectedUserName = selectedUser?.display_name || selectedUser?.email;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 w-full rounded-md border border-border bg-background/50 px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent/50 transition-colors"
      >
        <Search className="size-3.5" />
        <span className="flex-1 text-left truncate">Search messages...</span>
        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-2xl p-0 gap-0 overflow-hidden"
        >
          {/* Search input area */}
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search messages..."
              className="border-0 shadow-none focus-visible:ring-0 h-auto p-0 text-base"
              autoFocus
            />
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />}
          </div>

          {/* Active filters */}
          {(filterChannel || filterUser) && (
            <div className="flex items-center gap-2 border-b border-border px-4 py-2">
              {filterChannel && (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-xs font-medium">
                  <Hash className="size-3" />
                  {selectedChannelName}
                  <button
                    onClick={() => handleFilterChange(undefined, filterUser)}
                    className="ml-0.5 hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              )}
              {filterUser && (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-xs font-medium">
                  @{selectedUserName}
                  <button
                    onClick={() => handleFilterChange(filterChannel, undefined)}
                    className="ml-0.5 hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Filter buttons */}
          <div className="flex items-center gap-2 border-b border-border px-4 py-2">
            <div className="relative">
              <button
                onClick={() => {
                  setShowChannelFilter(!showChannelFilter);
                  setShowUserFilter(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <Hash className="size-3" />
                Channel
              </button>
              {showChannelFilter && (
                <div className="absolute top-full left-0 z-50 mt-1 w-48 rounded-md border border-border bg-popover p-1 shadow-md">
                  <ScrollArea className="max-h-48">
                    {channels.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => handleFilterChange(ch.id, filterUser)}
                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent transition-colors"
                      >
                        <Hash className="size-3 text-muted-foreground" />
                        {ch.name}
                      </button>
                    ))}
                  </ScrollArea>
                </div>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => {
                  setShowUserFilter(!showUserFilter);
                  setShowChannelFilter(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                @
                <span>User</span>
              </button>
              {showUserFilter && (
                <div className="absolute top-full left-0 z-50 mt-1 w-56 rounded-md border border-border bg-popover p-1 shadow-md">
                  <ScrollArea className="max-h-48">
                    {workspaceUsers.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => handleFilterChange(filterChannel, u.id)}
                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent transition-colors"
                      >
                        {u.display_name || u.email}
                      </button>
                    ))}
                  </ScrollArea>
                </div>
              )}
            </div>
          </div>

          {/* Results */}
          <ScrollArea className="max-h-[60vh] min-h-[200px]">
            {results.length === 0 && query.trim() && !loading && (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Search className="size-8 mb-2 opacity-50" />
                <p className="text-sm">No messages found</p>
              </div>
            )}
            {results.length === 0 && !query.trim() && (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Search className="size-8 mb-2 opacity-50" />
                <p className="text-sm">Search across all messages</p>
                <p className="text-xs mt-1">Filter by channel or user to narrow results</p>
              </div>
            )}
            {results.map((result) => (
              <button
                key={result.id}
                onClick={() => navigateToResult(result)}
                className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-accent/50 transition-colors border-b border-border last:border-b-0"
              >
                <Avatar size="sm" className="mt-0.5 shrink-0">
                  {result.user_avatar_url && (
                    <AvatarImage src={result.user_avatar_url} />
                  )}
                  <AvatarFallback>
                    {(result.user_display_name || result.user_email)?.[0]?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-medium truncate">
                      {result.user_display_name || result.user_email}
                    </span>
                    {result.channel_name && (
                      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                        <Hash className="size-3" />
                        {result.channel_name}
                      </span>
                    )}
                    {result.dm_channel_id && !result.channel_name && (
                      <span className="text-xs text-muted-foreground">DM</span>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto shrink-0">
                      {new Date(result.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {result.content}
                  </p>
                </div>
              </button>
            ))}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
