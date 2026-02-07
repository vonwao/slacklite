# Project Setup Spec

## Overview
Initialize SlackLite as a monorepo with Next.js web app and shared core package.

## Directory Structure

```
slacklite/
├── packages/
│   ├── core/                 # Shared logic, types, hooks
│   │   ├── src/
│   │   │   ├── types/        # TypeScript types
│   │   │   ├── hooks/        # React hooks (useMessages, useChannels, etc.)
│   │   │   ├── lib/          # Utilities, helpers
│   │   │   └── index.ts      # Exports
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/                  # Next.js application
│       ├── src/
│       │   ├── app/          # App Router pages
│       │   │   ├── (auth)/   # Login, signup
│       │   │   ├── (app)/    # Main app (protected)
│       │   │   └── api/      # API routes if needed
│       │   ├── components/   # React components
│       │   │   ├── ui/       # shadcn components
│       │   │   ├── layout/   # Sidebar, Header, etc.
│       │   │   ├── messages/ # Message components
│       │   │   └── channels/ # Channel components
│       │   ├── lib/          # App-specific utilities
│       │   │   └── supabase/ # Supabase client setup
│       │   └── styles/       # Global styles
│       ├── public/
│       │   ├── manifest.json # PWA manifest
│       │   └── icons/        # App icons
│       ├── package.json
│       ├── next.config.js
│       ├── tailwind.config.js
│       └── tsconfig.json
│
├── supabase/                 # Supabase local dev
│   ├── config.toml
│   └── migrations/           # SQL migrations
│
├── specs/                    # Specification documents
├── TASKS.md                  # Task tracking
├── README.md
├── package.json              # Root package.json (workspaces)
├── pnpm-workspace.yaml
└── docker-compose.yml        # For self-hosted deployment
```

## Commands to Run

### 1. Initialize pnpm workspace
```bash
# In root
pnpm init

# Create pnpm-workspace.yaml
cat > pnpm-workspace.yaml << 'EOF'
packages:
  - 'packages/*'
EOF
```

### 2. Create Next.js app
```bash
cd packages/web
pnpm create next-app . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

### 3. Install shadcn/ui
```bash
cd packages/web
pnpm dlx shadcn@latest init
# Choose: New York style, Slate color, CSS variables: yes

# Add components we'll need
pnpm dlx shadcn@latest add button input card avatar dropdown-menu dialog sheet scroll-area separator tooltip
```

### 4. Install Supabase
```bash
cd packages/web
pnpm add @supabase/supabase-js @supabase/ssr
```

### 5. Set up core package
```bash
cd packages/core
pnpm init
pnpm add -D typescript
```

### 6. Set up Supabase local
```bash
# In root
pnpm add -D supabase
pnpm supabase init
pnpm supabase start
```

## PWA Manifest

Create `packages/web/public/manifest.json`:
```json
{
  "name": "SlackLite",
  "short_name": "SlackLite",
  "description": "Lightweight team chat",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#1a1a2e",
  "theme_color": "#667eea",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

## Environment Variables

Create `packages/web/.env.local`:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# App
NEXT_PUBLIC_APP_NAME=SlackLite
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## TypeScript Configuration

Root `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "strict": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

## Success Criteria
- [ ] `pnpm dev` starts the Next.js app on localhost:3000
- [ ] shadcn components render correctly
- [ ] Tailwind styles work
- [ ] Core package exports can be imported in web
- [ ] Supabase local is running
- [ ] PWA is installable (shows install prompt)
