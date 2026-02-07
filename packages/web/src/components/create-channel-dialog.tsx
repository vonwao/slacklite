'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createChannel } from '@/app/workspace/[slug]/actions';
import { Plus, Lock, Hash } from 'lucide-react';

export function CreateChannelDialog({
  workspaceId,
  slug,
}: {
  workspaceId: string;
  slug: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    formData.set('is_private', isPrivate.toString());
    const result = await createChannel(workspaceId, slug, formData);
    setPending(false);
    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setOpen(false);
      setIsPrivate(false);
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); setError(null); setIsPrivate(false); }}>
      <DialogTrigger asChild>
        <button className="flex size-5 items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-accent-foreground transition-colors">
          <Plus className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a channel</DialogTitle>
          <DialogDescription>
            Channels are where your team communicates. They&apos;re best when organized around a topic.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="channel-name">Channel name</Label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {isPrivate ? <Lock className="size-4" /> : <Hash className="size-4" />}
                </div>
                <Input
                  id="channel-name"
                  name="name"
                  placeholder="e.g. design-team"
                  required
                  autoFocus
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="channel-description">Description <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input
                id="channel-description"
                name="description"
                placeholder="What is this channel about?"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Lock className="size-4" />
                  Make private
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Only invited members can see this channel
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPrivate}
                onClick={() => setIsPrivate(!isPrivate)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  isPrivate ? 'bg-purple-600' : 'bg-muted'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg ring-0 transition-transform ${
                    isPrivate ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? 'Creating...' : 'Create Channel'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
