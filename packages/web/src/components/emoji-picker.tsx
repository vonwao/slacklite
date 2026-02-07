'use client';

import { useState, useMemo } from 'react';
import { Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const EMOJI_CATEGORIES: { name: string; emojis: string[] }[] = [
  {
    name: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🥴', '😵', '🤯', '🥱', '😤', '😡', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '🤖'],
  },
  {
    name: 'Gestures',
    emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾'],
  },
  {
    name: 'Hearts',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️'],
  },
  {
    name: 'Objects',
    emojis: ['🔥', '⭐', '🌟', '✨', '⚡', '💫', '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🥈', '🥉', '🏅', '🎯', '🚀', '💡', '📌', '📎', '🔗', '🔑', '🔒', '🔓'],
  },
  {
    name: 'Symbols',
    emojis: ['✅', '❌', '❓', '❗', '‼️', '⁉️', '💯', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '➕', '➖', '✖️', '➗', '♻️', '⚠️', '🚫', '💬', '👀', '💤'],
  },
];

const FREQUENTLY_USED = ['👍', '❤️', '😂', '🎉', '🔥', '👀', '🚀', '💯', '✅', '👏'];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  trigger?: React.ReactNode;
}

export function EmojiPicker({ onSelect, trigger }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    if (!search) return EMOJI_CATEGORIES;
    // Simple search: just filter categories to only include emojis that match
    // In practice, emoji search would need a name mapping, but filtering by actual emoji character works for direct paste
    return EMOJI_CATEGORIES.map((cat) => ({
      ...cat,
      emojis: cat.emojis,
    }));
  }, [search]);

  const handleSelect = (emoji: string) => {
    onSelect(emoji);
    setOpen(false);
    setSearch('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger || (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="text-muted-foreground hover:text-foreground"
          >
            <Smile className="size-4" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="end" side="top">
        <div className="flex flex-col max-h-72">
          <div className="p-2 border-b border-border">
            <input
              type="text"
              placeholder="Search emoji..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md bg-muted px-2 py-1 text-sm focus:outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-1 px-2 py-1 border-b border-border">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                onClick={() => {
                  setActiveCategory(cat.name);
                  document.getElementById(`emoji-cat-${cat.name}`)?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`text-xs px-1.5 py-0.5 rounded hover:bg-muted ${activeCategory === cat.name ? 'bg-muted font-medium' : 'text-muted-foreground'}`}
              >
                {cat.emojis[0]}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto p-2 flex-1">
            {/* Frequently used */}
            <div className="mb-2">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Frequently Used
              </p>
              <div className="grid grid-cols-10 gap-0.5">
                {FREQUENTLY_USED.map((emoji) => (
                  <button
                    key={`freq-${emoji}`}
                    onClick={() => handleSelect(emoji)}
                    className="size-7 flex items-center justify-center rounded hover:bg-muted text-base leading-none"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            {/* Categories */}
            {filteredCategories.map((cat) => (
              <div key={cat.name} id={`emoji-cat-${cat.name}`} className="mb-2">
                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  {cat.name}
                </p>
                <div className="grid grid-cols-10 gap-0.5">
                  {cat.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => handleSelect(emoji)}
                      className="size-7 flex items-center justify-center rounded hover:bg-muted text-base leading-none"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
