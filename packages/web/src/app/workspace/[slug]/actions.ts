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
