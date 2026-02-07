'use client';

import { useState, useRef, useCallback } from 'react';
import { SendHorizonal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { sendMessage } from '@/app/workspace/[slug]/actions';

interface MessageComposerProps {
  channelId: string;
  workspaceId: string;
  channelName: string;
  onTyping?: () => void;
  onStopTyping?: () => void;
}

export function MessageComposer({ channelId, workspaceId, channelName, onTyping, onStopTyping }: MessageComposerProps) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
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
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [content, sending, channelId, workspaceId, onStopTyping]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    if (e.target.value.trim()) {
      onTyping?.();
    } else {
      onStopTyping?.();
    }
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  };

  const handleEmojiSelect = (emoji: string) => {
    setContent((prev) => prev + emoji);
    textareaRef.current?.focus();
    onTyping?.();
  };

  return (
    <div className="px-4 pb-4">
      <div className="flex items-end gap-2 rounded-lg border border-border bg-muted p-2">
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
