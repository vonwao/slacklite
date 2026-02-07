'use client';

import { useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB (matches supabase config)
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
const ALLOWED_FILE_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf',
  'text/plain',
  'application/zip',
  'application/json',
];

export interface PendingFile {
  id: string;
  file: File;
  preview?: string;
  uploading: boolean;
  progress: number;
  error?: string;
  storagePath?: string;
}

export function useFileUpload() {
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const newFiles: PendingFile[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_SIZE) {
        continue; // silently skip too-large files
      }
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        continue;
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
      const preview = isImage ? URL.createObjectURL(file) : undefined;

      newFiles.push({
        id,
        file,
        preview,
        uploading: false,
        progress: 0,
      });
    }
    setPendingFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const removeFile = useCallback((id: string) => {
    setPendingFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const uploadAll = useCallback(async (userId: string) => {
    const supabase = createClient();
    const results: { fileName: string; fileType: string; fileSize: number; storagePath: string }[] = [];

    for (const pf of pendingFiles) {
      if (pf.storagePath) {
        // Already uploaded
        results.push({
          fileName: pf.file.name,
          fileType: pf.file.type,
          fileSize: pf.file.size,
          storagePath: pf.storagePath,
        });
        continue;
      }

      setPendingFiles((prev) =>
        prev.map((f) => (f.id === pf.id ? { ...f, uploading: true } : f))
      );

      const ext = pf.file.name.split('.').pop() || 'bin';
      const storagePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error } = await supabase.storage
        .from('attachments')
        .upload(storagePath, pf.file, {
          contentType: pf.file.type,
          upsert: false,
        });

      if (error) {
        setPendingFiles((prev) =>
          prev.map((f) => (f.id === pf.id ? { ...f, uploading: false, error: error.message } : f))
        );
        continue;
      }

      setPendingFiles((prev) =>
        prev.map((f) => (f.id === pf.id ? { ...f, uploading: false, progress: 100, storagePath } : f))
      );

      results.push({
        fileName: pf.file.name,
        fileType: pf.file.type,
        fileSize: pf.file.size,
        storagePath,
      });
    }

    return results;
  }, [pendingFiles]);

  const clearFiles = useCallback(() => {
    for (const pf of pendingFiles) {
      if (pf.preview) {
        URL.revokeObjectURL(pf.preview);
      }
    }
    setPendingFiles([]);
  }, [pendingFiles]);

  return {
    pendingFiles,
    addFiles,
    removeFile,
    uploadAll,
    clearFiles,
    hasPendingFiles: pendingFiles.length > 0,
  };
}
