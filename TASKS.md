# SlackLite - Tasks

A lightweight, self-hosted Slack alternative for small teams.

---

## Phase 1: Foundation

### ✅ T1: Project Setup @claude
**Commit:** `chore: initialize next.js project with tailwind and shadcn`
Set up Next.js 14+ with TypeScript, Tailwind, shadcn/ui, and pnpm monorepo.
**Spec:** specs/project-setup.md

### T2: Database Schema @claude
**Commit:** `feat: add database schema with migrations`
**Depends:** T1
Create Postgres schema for workspaces, users, channels, messages. Set up Supabase local with Docker. Add RLS policies.
**Spec:** specs/database-schema.md

### T3: Authentication @claude
**Commit:** `feat: add supabase auth with login/signup`
**Depends:** T2
Supabase Auth with email/password. Login/signup pages. Protected routes middleware.
**Spec:** specs/authentication.md

### T4: Workspace Management @claude
**Commit:** `feat: add workspace CRUD and member management`
**Depends:** T3
Create workspace flow. Invite members. Member list with roles.
**Spec:** specs/workspace-management.md

### T5: Channel System @claude
**Commit:** `feat: add channels with public/private support`
**Depends:** T4
Create channel. Channel list sidebar. Default #general on workspace creation.
**Spec:** specs/channels.md

### T6: Core UI Layout @claude
**Commit:** `feat: add slack-like 3-column layout`
**Depends:** T5
3-column layout (workspaces | channels | messages). Responsive. Dark/light mode.
**Spec:** specs/ui-layout.md

---

## Phase 2: Messaging

### T7: Basic Messages @claude
**Commit:** `feat: add message composer and display`
**Depends:** T6
Message input. Send to channel. Display chronologically. Message grouping.

### T8: Real-time with Supabase @claude
**Commit:** `feat: add real-time messaging with supabase`
**Depends:** T7
Subscribe to channel messages. Typing indicators. Online presence.

### T9: Rich Text & Markdown @claude
**Commit:** `feat: add markdown rendering and emoji`
**Depends:** T8
Markdown in messages. Emoji picker. Reactions. Edit/delete.

### T10: Threads @claude
**Commit:** `feat: add slack-style threaded replies`
**Depends:** T9
Reply to message. Thread panel. "X replies" indicator.

### T11: Direct Messages @claude
**Commit:** `feat: add DMs and group DMs`
**Depends:** T10
Start DM. DM list. Group DMs.

### T12: Mentions & Notifications @claude
**Commit:** `feat: add @mentions and notifications`
**Depends:** T11
@username autocomplete. @channel/@here. Desktop notifications.

---

## Phase 3: Files & Search

### T13: File Uploads @claude
**Commit:** `feat: add file uploads with supabase storage`
**Depends:** T12
Upload images. Drag-drop. Supabase Storage.

### T14: Search @claude
**Commit:** `feat: add full-text message search`
**Depends:** T13
Postgres FTS. Search UI. Filter by channel/user.

### T15: Message History @claude
**Commit:** `feat: add infinite scroll and pinned messages`
**Depends:** T14
Infinite scroll. Pin messages. Bookmarks.

---

## Backlog

- User profiles with status
- Performance optimizations
- PWA offline support
- Self-hosted Docker setup
- Desktop app (Tauri)
- Mobile app (Capacitor)
