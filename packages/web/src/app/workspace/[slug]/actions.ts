'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function createChannel(
  workspaceId: string,
  slug: string,
  formData: FormData
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const name = (formData.get('name') as string).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const description = (formData.get('description') as string | null)?.trim() || null;
  const isPrivate = formData.get('is_private') === 'true';

  if (!name) {
    return { error: 'Channel name is required' };
  }

  if (name.length > 80) {
    return { error: 'Channel name must be 80 characters or less' };
  }

  // Create the channel
  const { data: channel, error } = await supabase
    .from('channels')
    .insert({
      workspace_id: workspaceId,
      name,
      description,
      is_private: isPrivate,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return { error: 'A channel with that name already exists in this workspace' };
    }
    return { error: error.message };
  }

  // If private, add creator as member
  if (isPrivate) {
    await supabase
      .from('channel_members')
      .insert({
        channel_id: channel.id,
        user_id: user.id,
      });
  }

  revalidatePath(`/workspace/${slug}`);
  return { success: true, channelId: channel.id };
}

export async function sendMessage(channelId: string, workspaceId: string, content: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const trimmed = content.trim();
  if (!trimmed) {
    return { error: 'Message cannot be empty' };
  }

  const { error } = await supabase
    .from('messages')
    .insert({
      channel_id: channelId,
      workspace_id: workspaceId,
      user_id: user.id,
      content: trimmed,
    });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function editMessage(messageId: string, content: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const trimmed = content.trim();
  if (!trimmed) {
    return { error: 'Message cannot be empty' };
  }

  const { error } = await supabase
    .from('messages')
    .update({ content: trimmed, is_edited: true, updated_at: new Date().toISOString() })
    .eq('id', messageId)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function deleteMessage(messageId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { error } = await supabase
    .from('messages')
    .delete()
    .eq('id', messageId)
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function sendReply(channelId: string, workspaceId: string, threadId: string, content: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const trimmed = content.trim();
  if (!trimmed) {
    return { error: 'Message cannot be empty' };
  }

  const { error } = await supabase
    .from('messages')
    .insert({
      channel_id: channelId,
      workspace_id: workspaceId,
      user_id: user.id,
      thread_id: threadId,
      content: trimmed,
    });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function saveAttachment(
  messageId: string,
  fileName: string,
  fileType: string,
  fileSize: number,
  storagePath: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { error } = await supabase
    .from('attachments')
    .insert({
      message_id: messageId,
      file_name: fileName,
      file_type: fileType,
      file_size: fileSize,
      storage_path: storagePath,
    });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function sendMessageWithAttachments(
  channelId: string,
  workspaceId: string,
  content: string,
  attachments: { fileName: string; fileType: string; fileSize: number; storagePath: string }[]
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const trimmed = content.trim();
  if (!trimmed && attachments.length === 0) {
    return { error: 'Message cannot be empty' };
  }

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      channel_id: channelId,
      workspace_id: workspaceId,
      user_id: user.id,
      content: trimmed || '',
    })
    .select('id')
    .single();

  if (error) {
    return { error: error.message };
  }

  if (attachments.length > 0) {
    const attachmentInserts = attachments.map((a) => ({
      message_id: message.id,
      file_name: a.fileName,
      file_type: a.fileType,
      file_size: a.fileSize,
      storage_path: a.storagePath,
    }));

    const { error: attachError } = await supabase
      .from('attachments')
      .insert(attachmentInserts);

    if (attachError) {
      return { error: attachError.message };
    }
  }

  return { success: true, messageId: message.id };
}

export async function searchMessages(
  workspaceId: string,
  query: string,
  filters?: { channelId?: string; userId?: string }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const trimmed = query.trim();
  if (!trimmed) {
    return { results: [] };
  }

  const { data, error } = await supabase.rpc('search_messages', {
    p_workspace_id: workspaceId,
    p_query: trimmed,
    p_channel_id: filters?.channelId || null,
    p_user_id: filters?.userId || null,
    p_limit: 30,
    p_offset: 0,
  });

  if (error) {
    return { error: error.message, results: [] };
  }

  return { results: data ?? [] };
}

export async function toggleReaction(messageId: string, emoji: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Check if the reaction already exists
  const { data: existing } = await supabase
    .from('message_reactions')
    .select('id')
    .eq('message_id', messageId)
    .eq('user_id', user.id)
    .eq('emoji', emoji)
    .single();

  if (existing) {
    // Remove existing reaction
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('id', existing.id);

    if (error) return { error: error.message };
    return { success: true, action: 'removed' as const };
  } else {
    // Add new reaction
    const { error } = await supabase
      .from('message_reactions')
      .insert({
        message_id: messageId,
        user_id: user.id,
        emoji,
      });

    if (error) return { error: error.message };
    return { success: true, action: 'added' as const };
  }
}
