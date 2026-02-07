# SlackLite

A lightweight, self-hosted Slack alternative for small teams.

## Why?

- Slack charges **$8/user/month** - insane for small teams
- Most open-source alternatives are bloated (Mattermost, Rocket.Chat)
- We just need: channels, DMs, threads, real-time, and it should be fast

## Features (MVP)

- ✅ Workspaces & Channels
- ✅ Direct Messages (1:1 and group)
- ✅ Threads (Slack-style replies)
- ✅ Real-time messaging
- ✅ @mentions & notifications
- ✅ File uploads
- ✅ Full-text search
- ✅ Dark/light mode
- ✅ PWA (installable on desktop & mobile)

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

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm
- Docker (for local Supabase)

### Development
```bash
# Install dependencies
pnpm install

# Start Supabase local
pnpm supabase start

# Start dev server
pnpm dev

# Open http://localhost:3000
```

### Self-Hosted Deployment
```bash
# Coming soon: Docker Compose setup
docker-compose up -d
```

## Project Structure

```
slacklite/
├── packages/
│   ├── core/     # Shared types, hooks, utilities
│   └── web/      # Next.js application
├── supabase/     # Database migrations
└── specs/        # Feature specifications
```

## Roadmap

- [x] Project setup
- [ ] Phase 1: Foundation (auth, workspaces, channels)
- [ ] Phase 2: Messaging (real-time, threads, DMs)
- [ ] Phase 3: Files & Search
- [ ] Phase 4: Polish & Production
- [ ] Desktop app (Tauri)
- [ ] Mobile app (Capacitor/React Native)

## License

MIT

---

Built by [vonwao](https://github.com/vonwao) with AI assistance.
