'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateWorkspace } from '@/app/workspace/actions';

export function WorkspaceSettingsForm({
  workspaceId,
  currentName,
}: {
  workspaceId: string;
  currentName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    setSuccess(false);
    const result = await updateWorkspace(workspaceId, formData);
    setPending(false);
    if (result?.error) {
      setError(result.error);
    } else if (result?.slug) {
      setSuccess(true);
      router.replace(`/workspace/${result.slug}/settings`);
      setTimeout(() => setSuccess(false), 2000);
    }
  }

  return (
    <form action={handleSubmit}>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ws-name">Workspace name</Label>
          <Input
            id="ws-name"
            name="name"
            defaultValue={currentName}
            required
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-green-600">Saved!</p>}
        <Button type="submit" disabled={pending} size="sm">
          {pending ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
