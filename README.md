# Personal Universe

**Live App:** [https://personal-universe-beryl.vercel.app](https://personal-universe-beryl.vercel.app)

A private, single-owner personal Operating System and Second Brain built for daily intelligence across Cricket, Kabaddi, Football, Tollywood, Janasena, Kakinada local updates, QA Automation & Performance Engineering, and personal growth.

## Key Features

- **Daily Pulse (`/pulse`):** Live local weather (Kakinada / Andhra Pradesh), Cricket/Kabaddi/Football Matchday Radar, multi-source RSS aggregator, AI Morning Briefing + 1-minute Audio Listen mode, daily habits, 30-day activity heatmap, and event countdowns.
- **Interest Vaults (`/vaults`, `/vaults/[slug]`):** Customizable vaults (Rohit Sharma, Sachin Tendulkar, Team India, Mumbai Indians, PKL Kabaddi, FC Barcelona, Lionel Messi, Pawan Kalyan, Janasena Party, Kakinada, and QA/AI Craft) with chronological milestones (add/edit/delete/reorder), interactive checklists, Nivriti/legacy notes, HD photo lightbox, and web/Blob gallery curation.
- **Jobs Radar & AI Fit Coach (`/jobs`):** Live QA Automation, SDET, Performance Engineering (`k6`/`JMeter`), and AI-in-QA job feeds paired with AI fit scoring, tailored resume highlights, and interview prep.
- **Tech & QA Radar (`/tech`):** Curated feeds across QA Automation, AI Agents, Next.js, and software engineering (Hacker News, Dev.to, TechCrunch AI, MIT Tech Review, Vercel Blog).
- **Creator & Teaching Studio (`/studio`):** Markdown posts, voice capture, QA & Performance snippet vault (`Playwright`, `k6`, `JMeter`, `AI in QA`), lesson blueprint generation with slide presenter + rehearsal quiz, and interactive flashcards.
- **Personal Journey & Knowledge Graph (`/journey`, `/graph`):** Past & Latest chapters, 7-day Weekly Review generator, and an interactive node graph connecting vaults, notes, and milestones.
- **AI Second Brain (`/ai`):** Hybrid `pgvector` RAG + SQL + live RSS tool-calling assistant (`@ai-sdk/google` & AI SDK v7).
- **Single-Owner Security & PWA:** Better Auth owner-only lock, public showcase landing page (`/`), `⌘K` Command Palette, Pomodoro timer, 3 themes (`Obsidian`, `Daylight`, `Saffron`), JSON export, Vercel Blob cloud snapshots, and installable PWA icons.

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components, React 19, Tailwind CSS v4)
- **Database & RAG:** Neon Postgres + Drizzle ORM + `pgvector` (`1536`-dim embeddings)
- **AI:** AI SDK v7 (`ai`, `@ai-sdk/react`, `@ai-sdk/google`, `@ai-sdk/gateway`)
- **Auth & Storage:** Better Auth + Vercel Blob + Vercel Schedules (`0 7,19 * * * Asia/Kolkata`)

## Local Development

```bash
npm install
npm run dev
```
