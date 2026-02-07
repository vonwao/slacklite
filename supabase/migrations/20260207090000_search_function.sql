-- Full-text search function for messages
-- Uses ts_rank for relevance ordering and supports filtering by channel/user

CREATE OR REPLACE FUNCTION search_messages(
  p_workspace_id UUID,
  p_query TEXT,
  p_channel_id UUID DEFAULT NULL,
  p_user_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  created_at TIMESTAMPTZ,
  user_id UUID,
  channel_id UUID,
  dm_channel_id UUID,
  thread_id UUID,
  user_display_name TEXT,
  user_email TEXT,
  user_avatar_url TEXT,
  channel_name TEXT,
  rank REAL
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    m.id,
    m.content,
    m.created_at,
    m.user_id,
    m.channel_id,
    m.dm_channel_id,
    m.thread_id,
    u.display_name AS user_display_name,
    u.email AS user_email,
    u.avatar_url AS user_avatar_url,
    c.name AS channel_name,
    ts_rank(m.search_vector, websearch_to_tsquery('english', p_query)) AS rank
  FROM messages m
  JOIN users u ON u.id = m.user_id
  LEFT JOIN channels c ON c.id = m.channel_id
  WHERE m.workspace_id = p_workspace_id
    AND m.search_vector @@ websearch_to_tsquery('english', p_query)
    AND (p_channel_id IS NULL OR m.channel_id = p_channel_id)
    AND (p_user_id IS NULL OR m.user_id = p_user_id)
  ORDER BY rank DESC, m.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
$$;
