# Cognitive OS Debugger

> **A cybersecurity-terminal-inspired MBTI & Jungian Cognitive Psychology Mental Health Tracker.**

Cognitive OS Debugger reframes daily mental health journaling as a **system audit**. Write out what's on your mind, and the AI kernel maps your active Jungian cognitive functions (`Ti`, `Te`, `Fi`, `Fe`, `Ni`, `Ne`, `Si`, `Se`), detects cognitive stress patterns (loops, grips, shadow interference), tracks mood & stress trends, and suggests a 2-minute grounding protocol tailored to your MBTI stack.

---

## Key Features

- **16-Type MBTI Cognitive Stack Calibration:** Select your 4-letter type (e.g., `INTP · Ti-Ne-Si-Fe`) or use **Auto-Detect** mode so the kernel evaluates Dominant, Auxiliary, Tertiary (Loop), and Inferior (Grip) dynamics accurately.
- **Live Cognitive Radar & Trend Analytics:**
  - **Radar Chart:** Visualizes real-time activation weights across all 8 Jungian functions.
  - **Mood & Stress Timeline:** Tracks self-reported or AI-estimated Mood and Stress (`1–10`) over time with recurring `#trigger` tags.
- **24-Hour Discipline Uptime:** Real streak counter calculated from persisted check-in timestamps—resets to `0` if more than 24 hours elapse between check-ins.
- **Interactive Grounding Protocols:** Every audit provides a 2-minute balancing exercise with a `Mark Done` completion toggle persisted to Supabase.
- **Terminal Commands & Markdown Export:** Built-in `/help`, `/clear`, `/type`, and `/export` commands to download your full log history as `.md`.
- **Crisis Safety Guardrails:** Automatically surfaces 24/7 human crisis support resources (988 Lifeline, Crisis Text Line, `findahelpline.com`) when acute distress is detected.
- **4 Terminal Themes & Optional Web Audio:** Switch between `Matrix`, `Amber`, `Vapor`, and `Stealth` themes with optional synthesized key/chime feedback.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + JetBrains Mono
- **AI Engine:** Groq SDK (`llama-3.3-70b-versatile` with JSON mode; includes offline demo fallback)
- **Charts:** Recharts (`RadarChart`, `AreaChart`)
- **Database:** Supabase (PostgreSQL + Row Level Security)
- **Deployment:** Vercel

---

## Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/Keerthik-T/-MBTI-Mental-Health-System.git
cd "-MBTI-Mental-Health-System"
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your keys:
```env
GROQ_API_KEY=your_groq_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```
> **Note:** If `GROQ_API_KEY` is omitted, `/api/analyze` automatically runs in local Demo Mode so you can preview the UI.

### 3. Initialize Supabase Database
Open your Supabase project's **SQL Editor** and run the contents of [`supabase-schema.sql`](./supabase-schema.sql) to create the `system_logs` table, indexes, and RLS policies.

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deploying to Vercel

1. Push your repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Add `GROQ_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Environment Variables**.
4. Click **Deploy**.

---

## Terminal Commands

| Command | Action |
| :--- | :--- |
| `/help` | List available terminal commands |
| `/type` | Open the 16-type MBTI Cognitive Stack selector |
| `/export` | Download your check-in archive as a `.md` file |
| `/clear` | Clear the terminal view (archived logs stay saved) |

---

## Disclaimer

Cognitive OS Debugger is a personal self-reflection and MBTI journaling tool. It is **not** a medical device or a substitute for professional mental health diagnosis, therapy, or crisis care.
