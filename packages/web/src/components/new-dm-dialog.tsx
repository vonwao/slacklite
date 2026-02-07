'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createOrGetDM } from '@/app/workspace/[slug]/dm/actions';
import { Plus, Check, X } from 'lucide-react';

interface WorkspaceUser {
  id: string;
  display_name: string | null;
  email: string;
}

export function NewDMDialog({
  workspaceId,
  workspaceUsers,
}: {
  workspaceId: string;
  workspaceUsers: WorkspaceUser[];
}) {
  const [open, setOpen] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const filteredUsers = workspaceUsers.filter((u) => {
    const query = search.toLowerCase();
    return (
      (u.display_name?.toLowerCase().includes(query) ?? false) ||
      u.email.toLowerCase().includes(query)
    );
  });

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  async function handleCreate() {
    if (selectedUsers.length === 0) return;
    setPending(true);
    setError(null);
    const result = await createOrGetDM(workspaceId, slug, selectedUsers);
    setPending(false);
    if (result?.error) {
      setError(result.error);
    } else if (result?.success && result.dmChannelId) {
      setOpen(false);
      setSelectedUsers([]);
      setSearch('');
      router.push(`/workspace/${slug}/dm/${result.dmChannelId}`);
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); setError(null); setSelectedUsers([]); setSearch(''); }}>
      <DialogTrigger asChild>
        <button className="flex size-5 items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-accent-foreground transition-colors">
          <Plus className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New message</DialogTitle>
          <DialogDescription>
            Start a direct message with one or more people.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {/* Selected users chips */}
          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {selectedUsers.map((userId) => {
                const u = workspaceUsers.find((wu) => wu.id === userId);
                if (!u) return null;
                return (
                  <span
                    key={userId}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs"
                  >
                    {u.display_name || u.email}
                    <button onClick={() => toggleUser(userId)} className="hover:text-destructive">
                      <X className="size-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Search input */}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people..."
            autoFocus
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />

          {/* User list */}
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {filteredUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2 text-center">No users found</p>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = selectedUsers.includes(u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => toggleUser(u.id)}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                      isSelected
                        ? 'bg-primary/10 text-primary'
                        : 'text-foreground hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center justify-center size-7 rounded-full bg-muted text-xs font-medium">
                      {(u.display_name || u.email)[0].toUpperCase()}
                    </div>
                    <div className="flex-1 text-left">
                      <span className="font-medium">{u.display_name || u.email}</span>
                      {u.display_name && (
                        <span className="text-muted-foreground ml-2">{u.email}</span>
                      )}
                    </div>
                    {isSelected && <Check className="size-4 text-primary" />}
                  </button>
                );
              })
            )}
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
        </div>
        <DialogFooter>
          <Button
            onClick={handleCreate}
            disabled={selectedUsers.length === 0 || pending}
          >
            {pending ? 'Starting...' : selectedUsers.length > 1 ? 'Start Group DM' : 'Start DM'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
