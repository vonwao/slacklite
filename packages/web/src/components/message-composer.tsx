'use client';

import { useState, useRef, useCallback } from 'react';
import { SendHorizonal, Paperclip, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { MentionsAutocomplete, type MentionUser } from '@/components/mentions-autocomplete';
import { sendMessage, sendMessageWithAttachments } from '@/app/workspace/[slug]/actions';
import { useFileUpload, type PendingFile } from '@/hooks/use-file-upload';

interface MessageComposerProps {
  channelId: string;
  workspaceId: string;
  channelName: string;
  currentUserId: string;
  workspaceUsers?: MentionUser[];
  onTyping?: () => void;
  onStopTyping?: () => void;
}

function PendingFilePreview({ file, onRemove }: { file: PendingFile; onRemove: () => void }) {
  const isImage = file.file.type.startsWith('image/');

  return (
    <div className="relative group rounded-md border border-border bg-background overflow-hidden">
      {isImage && file.preview ? (
        <img src={file.preview} alt={file.file.name} className="h-16 w-16 object-cover" />
      ) : (
        <div className="flex items-center gap-2 px-3 py-2">
          <Paperclip className="size-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs truncate max-w-[120px]">{file.file.name}</span>
        </div>
      )}
      {file.uploading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70">
          <Loader2 className="size-4 animate-spin text-primary" />
        </div>
      )}
      <button
        onClick={onRemove}
        className="absolute -top-1 -right-1 hidden group-hover:flex items-center justify-center size-4 rounded-full bg-destructive text-destructive-foreground"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

export function MessageComposer({ channelId, workspaceId, channelName, currentUserId, workspaceUsers = [], onTyping, onStopTyping }: MessageComposerProps) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionStart, setMentionStart] = useState(-1);
  const [isDragOver, setIsDragOver] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { pendingFiles, addFiles, removeFile, uploadAll, clearFiles, hasPendingFiles } = useFileUpload();

  const handleSubmit = useCallback(async () => {
    const trimmed = content.trim();
    if (!trimmed && !hasPendingFiles) return;
    if (sending) return;

    setSending(true);

    if (hasPendingFiles) {
      const uploaded = await uploadAll(currentUserId);
      const result = await sendMessageWithAttachments(channelId, workspaceId, trimmed, uploaded);
      setSending(false);
      if (result.success) {
        setContent('');
        clearFiles();
        onStopTyping?.();
        setShowMentions(false);
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }
      }
    } else {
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
    }
  }, [content, sending, channelId, workspaceId, currentUserId, onStopTyping, hasPendingFiles, uploadAll, clearFiles]);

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

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      addFiles(files);
    }
  };

  return (
    <div className="px-4 pb-4">
      <div
        className={`relative flex flex-col rounded-lg border bg-muted p-2 transition-colors ${
          isDragOver ? 'border-primary bg-primary/5' : 'border-border'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <MentionsAutocomplete
          users={workspaceUsers}
          query={mentionQuery}
          visible={showMentions}
          onSelect={handleMentionSelect}
          position={{ top: 8, left: 8 }}
        />

        {/* Pending file previews */}
        {hasPendingFiles && (
          <div className="flex flex-wrap gap-2 px-2 pt-1 pb-2">
            {pendingFiles.map((pf) => (
              <PendingFilePreview key={pf.id} file={pf} onRemove={() => removeFile(pf.id)} />
            ))}
          </div>
        )}

        {/* Drag overlay */}
        {isDragOver && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-primary/10 border-2 border-dashed border-primary">
            <span className="text-sm font-medium text-primary">Drop files here</span>
          </div>
        )}

        <div className="flex items-end gap-2">
          <EmojiPicker onSelect={handleEmojiSelect} />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.txt,.zip,.json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
            title="Attach file"
          >
            <Paperclip className="size-4" />
          </Button>
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={`Message #${channelName}`}
            rows={1}
            className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={handleSubmit}
            disabled={(!content.trim() && !hasPendingFiles) || sending}
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <SendHorizonal className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
