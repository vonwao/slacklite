'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function createOrGetDM(
  workspaceId: string,
  slug: string,
  memberUserIds: string[]
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  // Include current user in the member list
  const allMembers = Array.from(new Set([user.id, ...memberUserIds])).sort();

  if (allMembers.length < 2) {
    return { error: 'A DM needs at least 2 participants' };
  }

  // Check if a DM channel already exists with exactly these members
  const { data: existingDMs } = await supabase
    .from('direct_message_channels')
    .select('id')
    .eq('workspace_id', workspaceId);

  if (existingDMs) {
    for (const dm of existingDMs) {
      const { data: members } = await supabase
        .from('direct_message_members')
        .select('user_id')
        .eq('dm_channel_id', dm.id)
        .order('user_id');

      const existingIds = (members ?? []).map((m) => m.user_id).sort();
      if (
        existingIds.length === allMembers.length &&
        existingIds.every((id, i) => id === allMembers[i])
      ) {
        return { success: true, dmChannelId: dm.id };
      }
    }
  }

  // Create new DM channel
  const { data: dmChannel, error: createError } = await supabase
    .from('direct_message_channels')
    .insert({ workspace_id: workspaceId })
    .select()
    .single();

  if (createError) {
    return { error: createError.message };
  }

  // Add all members
  const memberInserts = allMembers.map((userId) => ({
    dm_channel_id: dmChannel.id,
    user_id: userId,
  }));

  const { error: memberError } = await supabase
    .from('direct_message_members')
    .insert(memberInserts);

  if (memberError) {
    return { error: memberError.message };
  }

  return { success: true, dmChannelId: dmChannel.id };
}

export async function sendDMMessage(
  dmChannelId: string,
  workspaceId: string,
  content: string
) {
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
      dm_channel_id: dmChannelId,
      workspace_id: workspaceId,
      user_id: user.id,
      content: trimmed,
    });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function sendDMMessageWithAttachments(
  dmChannelId: string,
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
      dm_channel_id: dmChannelId,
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

export async function sendDMReply(
  dmChannelId: string,
  workspaceId: string,
  threadId: string,
  content: string
) {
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
      dm_channel_id: dmChannelId,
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
