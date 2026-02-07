'use client';

import { useState, useRef, useCallback } from 'react';
import { SendHorizonal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { MentionsAutocomplete, type MentionUser } from '@/components/mentions-autocomplete';
import { sendMessage } from '@/app/workspace/[slug]/actions';

interface MessageComposerProps {
  channelId: string;
  workspaceId: string;
  channelName: string;
  workspaceUsers?: MentionUser[];
  onTyping?: () => void;
  onStopTyping?: () => void;
}

export function MessageComposer({ channelId, workspaceId, channelName, workspaceUsers = [], onTyping, onStopTyping }: MessageComposerProps) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionStart, setMentionStart] = useState(-1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = useCallback(async () => {
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const result = await sendMessage(channelId, workspaceId, trimmed);
    setSending(false);

    if (result.success) {
      setContent('');
      onStopTyping?.();
      setShowMentions(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [content, sending, channelId, workspaceId, onStopTyping]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Let mentions autocomplete handle navigation keys when visible
    if (showMentions && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Tab' || e.key === 'Escape')) {
      return; // handled by MentionsAutocomplete via document listener
    }
    if (showMentions && e.key === 'Enter') {
      return; // handled by MentionsAutocomplete
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const checkForMention = (value: string, cursorPos: number) => {
    // Look backwards from cursor for an @ trigger
    const textBeforeCursor = value.slice(0, cursorPos);
    const atIndex = textBeforeCursor.lastIndexOf('@');

    if (atIndex === -1) {
      setShowMentions(false);
      return;
    }

    // @ must be at start or preceded by whitespace
    if (atIndex > 0 && !/\s/.test(textBeforeCursor[atIndex - 1])) {
      setShowMentions(false);
      return;
    }

    const query = textBeforeCursor.slice(atIndex + 1);
    // No spaces beyond one (allow "First Last" style names)
    if ((query.match(/\s/g) || []).length > 1 || query.length > 30) {
      setShowMentions(false);
      return;
    }

    setMentionStart(atIndex);
    setMentionQuery(query);
    setShowMentions(true);
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setContent(value);

    if (value.trim()) {
      onTyping?.();
    } else {
      onStopTyping?.();
    }

    checkForMention(value, e.target.selectionStart ?? value.length);

    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  };

  const handleMentionSelect = (value: string) => {
    if (!value) {
      setShowMentions(false);
      return;
    }

    const before = content.slice(0, mentionStart);
    const after = content.slice(textareaRef.current?.selectionStart ?? content.length);
    const newContent = `${before}@${value} ${after}`;
    setContent(newContent);
    setShowMentions(false);

    // Focus and set cursor position after the inserted mention
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        const cursorPos = before.length + value.length + 2; // +2 for @ and space
        textareaRef.current.focus();
        textareaRef.current.selectionStart = cursorPos;
        textareaRef.current.selectionEnd = cursorPos;
      }
    });
  };

  const handleEmojiSelect = (emoji: string) => {
    setContent((prev) => prev + emoji);
    textareaRef.current?.focus();
    onTyping?.();
  };

  return (
    <div className="px-4 pb-4">
      <div className="relative flex items-end gap-2 rounded-lg border border-border bg-muted p-2">
        <MentionsAutocomplete
          users={workspaceUsers}
          query={mentionQuery}
          visible={showMentions}
          onSelect={handleMentionSelect}
          position={{ top: 8, left: 8 }}
        />
        <EmojiPicker onSelect={handleEmojiSelect} />
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={`Message #${channelName}`}
          rows={1}
          className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <Button
          size="icon"
          variant="ghost"
          onClick={handleSubmit}
          disabled={!content.trim() || sending}
          className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
        >
          <SendHorizonal className="size-4" />
        </Button>
      </div>
    </div>
  );
}
