-- Migration: Workspace management support
-- Adds insert policy for workspaces, user auto-creation trigger,
-- and workspace_members update policy for role changes.

-- Allow any authenticated user to create a workspace
CREATE POLICY workspace_insert ON workspaces
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Allow owners/admins to update their workspaces
CREATE POLICY workspace_update ON workspaces
  FOR UPDATE USING (
    id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Allow owners to delete their workspaces
CREATE POLICY workspace_delete ON workspaces
  FOR DELETE USING (
    id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid() AND role = 'owner'
    )
  );

-- Allow owners/admins to update member roles
CREATE POLICY workspace_members_update ON workspace_members
  FOR UPDATE USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Auto-create a user record when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
