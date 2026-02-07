'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { removeMember, updateMemberRole } from '@/app/workspace/actions';
import { MoreHorizontal, Shield, ShieldCheck, User, UserMinus } from 'lucide-react';
import { PresenceDot } from '@/components/presence-dot';
import { usePresenceContext } from '@/components/presence-provider';

interface Member {
  id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  user: {
    id: string;
    email: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const roleLabels: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
};

const roleIcons: Record<string, React.ReactNode> = {
  owner: <ShieldCheck className="size-4 text-amber-500" />,
  admin: <Shield className="size-4 text-blue-500" />,
  member: <User className="size-4 text-muted-foreground" />,
};

export function MemberList({
  members,
  workspaceId,
  currentUserId,
  currentUserRole,
}: {
  members: Member[];
  workspaceId: string;
  currentUserId: string;
  currentUserRole: string;
}) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const canManage = currentUserRole === 'owner' || currentUserRole === 'admin';
  const { isOnline } = usePresenceContext();

  async function handleRoleChange(userId: string, role: 'admin' | 'member') {
    setLoadingId(userId);
    await updateMemberRole(workspaceId, userId, role);
    setLoadingId(null);
    router.refresh();
  }

  async function handleRemove(userId: string) {
    setLoadingId(userId);
    const result = await removeMember(workspaceId, userId);
    setLoadingId(null);
    if (result?.error) {
      alert(result.error);
    } else {
      router.refresh();
    }
  }

  return (
    <div className="space-y-1">
      {members.map((member) => {
        const name = member.user.display_name || member.user.email;
        const isCurrentUser = member.user_id === currentUserId;
        const isOwner = member.role === 'owner';

        return (
          <div
            key={member.id}
            className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar size="default">
                  {member.user.avatar_url && (
                    <AvatarImage src={member.user.avatar_url} alt={name} />
                  )}
                  <AvatarFallback>{getInitials(name)}</AvatarFallback>
                </Avatar>
                <PresenceDot
                  online={isOnline(member.user_id)}
                  className="absolute -bottom-0.5 -right-0.5"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-medium">
                  {name}
                  {isCurrentUser && (
                    <span className="text-xs text-muted-foreground">(you)</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {member.user.email}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {roleIcons[member.role]}
                {roleLabels[member.role]}
              </div>
              {canManage && !isOwner && !isCurrentUser && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0"
                      disabled={loadingId === member.user_id}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {member.role !== 'admin' && (
                      <DropdownMenuItem
                        onClick={() => handleRoleChange(member.user_id, 'admin')}
                      >
                        <Shield className="size-4" />
                        Make Admin
                      </DropdownMenuItem>
                    )}
                    {member.role !== 'member' && (
                      <DropdownMenuItem
                        onClick={() => handleRoleChange(member.user_id, 'member')}
                      >
                        <User className="size-4" />
                        Make Member
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => handleRemove(member.user_id)}
                    >
                      <UserMinus className="size-4" />
                      Remove from workspace
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
