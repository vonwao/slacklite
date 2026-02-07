'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { deleteWorkspace } from '@/app/workspace/actions';
import { Trash2 } from 'lucide-react';

export function DeleteWorkspaceButton({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    setPending(true);
    await deleteWorkspace(workspaceId);
    // On success, the action redirects
  }

  if (!confirming) {
    return (
      <Button
        variant="destructive"
        size="sm"
        className="gap-2"
        onClick={() => setConfirming(true)}
      >
        <Trash2 className="size-4" />
        Delete Workspace
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="confirm-delete">
          Type <span className="font-semibold">{workspaceName}</span> to confirm
        </Label>
        <Input
          id="confirm-delete"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={workspaceName}
        />
      </div>
      <div className="flex gap-2">
        <Button
          variant="destructive"
          size="sm"
          disabled={confirmText !== workspaceName || pending}
          onClick={handleDelete}
        >
          {pending ? 'Deleting...' : 'Permanently Delete'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setConfirming(false); setConfirmText(''); }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
