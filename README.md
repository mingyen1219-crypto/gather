# Gather 🕯️

**One thoughtful question every week. Little life moments in between.**

Gather is a cozy, private web app for staying genuinely close with your favorite people through weekly ritual questions, candid photo drops, everyday messages, and a shared memory archive.

## Features

- **Private Friend Circles & Invite Links**: Create circles with custom themes & icons and invite friends via shareable codes or `/join/[code]` links.
- **Weekly Ritual Questions**: Answer one shared question each week (with mood tags, photos, emoji reactions, and threaded replies), or rotate to a new prompt from the curated 20-question library.
- **Daily Life & Photos**: Share candid snapshots, throwback memories, "life lately" updates, and get-together plans between weekly prompts.
- **Memories & Past Weeks Archive**: Every uploaded photo and archived weekly question is preserved in a shared circle scrapbook.
- **Supabase Cloud Backend**: Powered by Next.js App Router, Tailwind CSS, Supabase Auth (`@supabase/ssr`), Postgres Row-Level Security, and private Supabase Storage (`circle-media`).

## Environment Variables

Configure the following environment variables locally in `.env.local` and in Vercel Project Settings:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://eetozaqirsnefyumptdv.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
