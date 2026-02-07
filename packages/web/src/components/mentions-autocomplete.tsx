'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Hash, Users } from 'lucide-react';

export interface MentionUser {
  id: string;
  display_name: string | null;
  email: string;
}

interface MentionsAutocompleteProps {
  users: MentionUser[];
  query: string;
  visible: boolean;
  onSelect: (value: string) => void;
  position: { top: number; left: number };
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const SPECIAL_MENTIONS = [
  { value: 'channel', label: '@channel', description: 'Notify everyone in this channel' },
  { value: 'here', label: '@here', description: 'Notify online members' },
];

export function MentionsAutocomplete({ users, query, visible, onSelect, position }: MentionsAutocompleteProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const lowerQuery = query.toLowerCase();

  // Filter special mentions
  const matchedSpecial = SPECIAL_MENTIONS.filter(
    (s) => s.value.startsWith(lowerQuery) || s.label.startsWith('@' + lowerQuery)
  );

  // Filter users
  const matchedUsers = users.filter((u) => {
    const name = (u.display_name || '').toLowerCase();
    const email = u.email.toLowerCase();
    return name.includes(lowerQuery) || email.includes(lowerQuery);
  }).slice(0, 8);

  const totalItems = matchedSpecial.length + matchedUsers.length;

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const items = listRef.current.querySelectorAll('[data-mention-item]');
      items[selectedIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!visible || totalItems === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % totalItems);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + totalItems) % totalItems);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        let idx = selectedIndex;
        if (idx < matchedSpecial.length) {
          onSelect(matchedSpecial[idx].value);
        } else {
          const user = matchedUsers[idx - matchedSpecial.length];
          if (user) {
            onSelect(user.display_name || user.email.split('@')[0]);
          }
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSelect('');
      }
    },
    [visible, totalItems, selectedIndex, matchedSpecial, matchedUsers, onSelect]
  );

  useEffect(() => {
    if (visible) {
      document.addEventListener('keydown', handleKeyDown, true);
      return () => document.removeEventListener('keydown', handleKeyDown, true);
    }
  }, [visible, handleKeyDown]);

  if (!visible || totalItems === 0) return null;

  return (
    <div
      className="absolute z-50 w-72 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover shadow-lg"
      style={{ bottom: position.top, left: position.left }}
      ref={listRef}
    >
      {matchedSpecial.map((item, i) => (
        <button
          key={item.value}
          data-mention-item
          className={`flex w-full items-center gap-3 px-3 py-2 text-sm text-left transition-colors ${
            selectedIndex === i ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'
          }`}
          onMouseEnter={() => setSelectedIndex(i)}
          onClick={() => onSelect(item.value)}
        >
          <div className="flex size-7 items-center justify-center rounded bg-primary/10">
            {item.value === 'channel' ? (
              <Hash className="size-3.5 text-primary" />
            ) : (
              <Users className="size-3.5 text-primary" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-medium">{item.label}</span>
            <p className="text-xs text-muted-foreground truncate">{item.description}</p>
          </div>
        </button>
      ))}
      {matchedSpecial.length > 0 && matchedUsers.length > 0 && (
        <div className="border-t border-border" />
      )}
      {matchedUsers.map((user, i) => {
        const idx = matchedSpecial.length + i;
        const displayName = user.display_name || user.email.split('@')[0];
        return (
          <button
            key={user.id}
            data-mention-item
            className={`flex w-full items-center gap-3 px-3 py-2 text-sm text-left transition-colors ${
              selectedIndex === idx ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'
            }`}
            onMouseEnter={() => setSelectedIndex(idx)}
            onClick={() => onSelect(user.display_name || user.email.split('@')[0])}
          >
            <Avatar className="size-7">
              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <span className="font-medium">{displayName}</span>
              {user.display_name && (
                <span className="ml-2 text-xs text-muted-foreground">{user.email}</span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
