# Cognitive OS Debugger

A cybersecurity-terminal-inspired **MBTI & Jungian Cognitive Psychology Mental Health Tracker** built with Next.js, Groq (Llama 3.3 70B), Recharts, and Supabase.

## Features

- **MBTI-Aware System Audits (`/api/analyze`):** Evaluates user check-ins against their 4-function Jungian stack (Dominant, Auxiliary, Tertiary Loop, Inferior Grip) or auto-detects active cognitive functions (`Ti`, `Te`, `Fi`, `Fe`, `Ni`, `Ne`, `Si`, `Se`).
- **Mental Health Vitals & Trends:** Track Mood & Stress (1–10), recurring triggers, and view longitudinal trends with Recharts.
- **24-Hour Discipline Uptime:** Real streak calculation based on persisted check-in timestamps, resetting if more than 24 hours pass without a check-in.
- **2-Minute Grounding Protocols:** Actionable, type-tailored exercises with completion tracking.
- **Crisis Safety Guardrails:** Surfaces 24/7 crisis support resources if acute distress is detected.
- **Terminal Commands & Export:** Supports `/help`, `/clear`, `/type`, and `/export` (downloads history as Markdown).

## Setup

1. **Environment Variables:** Copy `.env.example` to `.env.local` and fill in:
   - `GROQ_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. **Supabase Database:** Run `supabase-schema.sql` in your Supabase SQL Editor.
3. **Run Locally:**
   ```bash
   npm install
   npm run dev
   ```
4. **Deploy:** Push to GitHub and import into Vercel with the environment variables configured.
