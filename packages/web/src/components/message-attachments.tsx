'use client';

import { FileText, Download } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface Attachment {
  id: string;
  message_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getPublicUrl(storagePath: string): string {
  const supabase = createClient();
  const { data } = supabase.storage.from('attachments').getPublicUrl(storagePath);
  return data.publicUrl;
}

function isImage(fileType: string): boolean {
  return fileType.startsWith('image/');
}

function ImageAttachment({ attachment }: { attachment: Attachment }) {
  const url = getPublicUrl(attachment.storage_path);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block max-w-xs rounded-md overflow-hidden border border-border hover:border-primary/50 transition-colors"
    >
      <img
        src={url}
        alt={attachment.file_name}
        className="max-h-60 w-auto object-contain bg-muted"
        loading="lazy"
      />
    </a>
  );
}

function FileAttachment({ attachment }: { attachment: Attachment }) {
  const url = getPublicUrl(attachment.storage_path);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-sm hover:bg-muted transition-colors"
    >
      <FileText className="size-4 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <div className="truncate font-medium text-foreground">{attachment.file_name}</div>
        <div className="text-xs text-muted-foreground">{formatFileSize(attachment.file_size)}</div>
      </div>
      <Download className="size-3.5 text-muted-foreground shrink-0" />
    </a>
  );
}

interface MessageAttachmentsProps {
  attachments: Attachment[];
}

export function MessageAttachments({ attachments }: MessageAttachmentsProps) {
  if (attachments.length === 0) return null;

  const images = attachments.filter((a) => isImage(a.file_type));
  const files = attachments.filter((a) => !isImage(a.file_type));

  return (
    <div className="mt-1 space-y-1">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((img) => (
            <ImageAttachment key={img.id} attachment={img} />
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((file) => (
            <FileAttachment key={file.id} attachment={file} />
          ))}
        </div>
      )}
    </div>
  );
}
