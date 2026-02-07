# SlackLite - Tasks

A lightweight, self-hosted Slack alternative for small teams.

## Current Focus
> MVP: Core chat functionality with real-time messaging

---

## Phase 1: Foundation [1/6]

### 1.1 Project Setup
- [x] Initialize Next.js 14+ with TypeScript and App Router ✅
- [x] Set up Tailwind CSS + shadcn/ui ✅
- [x] Configure ESLint + Prettier ✅ (ESLint via Next.js)
- [x] Create monorepo structure: `packages/core`, `packages/web` ✅
- [x] Add PWA manifest for installability ✅
- [x] Create README.md with project vision ✅

**Spec:** specs/project-setup.md

### 1.2 Database Schema
- [ ] Design Postgres schema for multi-tenant support
- [ ] Tables: workspaces, users, workspace_members, channels, messages, threads
- [ ] Set up Supabase project (local dev with Docker)
- [ ] Create migration files
- [ ] Add RLS (Row Level Security) policies for workspace isolation
- [ ] Seed script with sample data

**Spec:** specs/database-schema.md

### 1.3 Authentication
- [ ] Supabase Auth setup with email/password
- [ ] Add Google OAuth (optional but easy with Supabase)
- [ ] Login/signup pages
- [ ] Protected routes middleware
- [ ] User profile page (avatar, display name)
- [ ] Session handling with @supabase/ssr

**Spec:** specs/authentication.md

### 1.4 Workspace Management
- [ ] Create workspace flow
- [ ] Workspace settings page
- [ ] Invite members (email invite)
- [ ] Join workspace via invite link
- [ ] Member list with roles (owner, admin, member)
- [ ] Leave/remove member functionality

**Spec:** specs/workspace-management.md

### 1.5 Channel System
- [ ] Create channel (name, description, public/private)
- [ ] Channel list sidebar
- [ ] Channel settings (edit, archive)
- [ ] Channel members (for private channels)
- [ ] Default #general channel on workspace creation
- [ ] Unread indicators

**Spec:** specs/channels.md

### 1.6 Core UI Layout
- [ ] Slack-like 3-column layout (workspaces | channels | messages)
- [ ] Responsive design (mobile: drawer navigation)
- [ ] Dark/light mode toggle
- [ ] Keyboard navigation (Cmd+K for search, etc.)
- [ ] Loading states and skeletons

**Spec:** specs/ui-layout.md

---

## Phase 2: Messaging [0/6]

### 2.1 Basic Messages
- [ ] Message input with composer
- [ ] Send message to channel
- [ ] Display messages in chronological order
- [ ] Message timestamps (relative: "2 min ago")
- [ ] Message grouping by sender (consecutive messages)
- [ ] Scroll to bottom on new message

**Spec:** specs/basic-messages.md

### 2.2 Real-time with Supabase
- [ ] Subscribe to channel messages (Postgres Changes)
- [ ] Optimistic UI updates
- [ ] Handle reconnection gracefully
- [ ] Typing indicators (Broadcast)
- [ ] Online presence (Presence)
- [ ] Unread message count updates

**Spec:** specs/realtime.md

### 2.3 Rich Text & Markdown
- [ ] Markdown rendering in messages (bold, italic, code, links)
- [ ] Code blocks with syntax highlighting
- [ ] Link previews (unfurling) - basic
- [ ] Emoji picker
- [ ] Emoji reactions on messages
- [ ] Edit message (with "edited" indicator)
- [ ] Delete message

**Spec:** specs/rich-text.md

### 2.4 Threads
- [ ] Reply to message (opens thread panel)
- [ ] Thread view (side panel)
- [ ] "X replies" indicator on parent message
- [ ] Thread notifications
- [ ] "Also send to channel" option
- [ ] Thread participants list

**Spec:** specs/threads.md

### 2.5 Direct Messages
- [ ] Start DM with user
- [ ] DM list in sidebar
- [ ] Group DMs (2-8 people)
- [ ] DM unread indicators
- [ ] Online status in DM list

**Spec:** specs/direct-messages.md

### 2.6 Mentions & Notifications
- [ ] @username mentions with autocomplete
- [ ] @channel and @here mentions
- [ ] Highlight messages that mention you
- [ ] Notification preferences (all, mentions, none)
- [ ] Desktop notifications (browser API)
- [ ] Notification sound

**Spec:** specs/notifications.md

---

## Phase 3: Files & Search [0/4]

### 3.1 File Uploads
- [ ] Upload images (paste, drag-drop, button)
- [ ] Image preview in messages
- [ ] Upload other files (PDF, docs, etc.)
- [ ] File size limits
- [ ] Supabase Storage integration
- [ ] Image lightbox viewer

**Spec:** specs/file-uploads.md

### 3.2 Search
- [ ] Full-text search in messages (Postgres FTS)
- [ ] Search UI (Cmd+K or search bar)
- [ ] Filter by channel, user, date
- [ ] Search result highlighting
- [ ] Jump to message in context

**Spec:** specs/search.md

### 3.3 Message History
- [ ] Infinite scroll (load older messages)
- [ ] "Jump to date" picker
- [ ] Pin messages to channel
- [ ] Bookmarked/saved messages
- [ ] Message link (shareable URL)

**Spec:** specs/message-history.md

### 3.4 User Profiles
- [ ] Profile popup on avatar click
- [ ] Custom status ("In a meeting", "Vacationing")
- [ ] Timezone display
- [ ] "Message" button from profile
- [ ] Admin: edit other users

**Spec:** specs/user-profiles.md

---

## Phase 4: Polish & Production [0/5]

### 4.1 Performance
- [ ] Message virtualization (react-window or similar)
- [ ] Image lazy loading
- [ ] Bundle optimization
- [ ] Database query optimization
- [ ] Connection pooling (for self-hosted)

### 4.2 PWA & Offline
- [ ] Service worker for offline support
- [ ] Cache recent messages
- [ ] Queue messages when offline
- [ ] App install prompt
- [ ] Push notifications (web push)

### 4.3 Self-Hosted Setup
- [ ] Docker Compose for full stack
- [ ] Environment configuration guide
- [ ] Supabase self-hosted integration
- [ ] SMTP configuration for emails
- [ ] Backup/restore documentation

### 4.4 Documentation
- [ ] User guide
- [ ] Admin guide (self-hosting)
- [ ] API documentation
- [ ] Contributing guide
- [ ] Architecture overview

### 4.5 Testing
- [ ] Unit tests for core logic
- [ ] Integration tests for API
- [ ] E2E tests (Playwright)
- [ ] Real-time functionality tests
- [ ] Mobile responsive tests

---

## Future (Post-MVP)

### SaaS Features
- [ ] Multi-workspace per user
- [ ] Billing (Stripe integration)
- [ ] Usage limits per plan
- [ ] Onboarding flow
- [ ] Analytics dashboard

### Integrations
- [ ] Webhooks (incoming/outgoing)
- [ ] Slash commands
- [ ] Bot framework
- [ ] GitHub integration
- [ ] Calendar integration

### Desktop App
- [ ] Tauri wrapper
- [ ] Native notifications
- [ ] Menu bar presence
- [ ] Auto-launch option

### Mobile App
- [ ] Capacitor wrapper (or React Native)
- [ ] Push notifications
- [ ] Share extension
- [ ] Offline mode

### Advanced Features
- [ ] Voice messages
- [ ] Huddles (voice calls)
- [ ] Screen sharing
- [ ] Guest access
- [ ] Message scheduling
- [ ] Workflow builder

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14+ (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Database | Postgres (via Supabase) |
| Auth | Supabase Auth |
| Real-time | Supabase Realtime |
| Storage | Supabase Storage |
| Deployment | Vercel (SaaS) / Docker (self-hosted) |

---

## Architecture Notes

### Multi-tenancy Strategy
- Workspace ID on all tables
- RLS policies enforce workspace isolation
- Users can belong to multiple workspaces (future SaaS)
- Invite-only access model

### Real-time Strategy
- **Postgres Changes**: Message CRUD, channel updates
- **Broadcast**: Typing indicators, ephemeral events
- **Presence**: Online/offline status per channel

### File Storage
- Supabase Storage with workspace-prefixed paths
- Signed URLs for private files
- Image optimization via Next.js Image

---

*Last updated: 2026-02-06*
