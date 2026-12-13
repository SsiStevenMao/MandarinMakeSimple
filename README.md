# Mandarin Made Simple

1-minute real-life Chinese fixes for English speakers — zero HSK textbook fluff. Built as a companion site to the **Mandarin Made Simple** YouTube Shorts series.

## Live Preview

- **Cloudflare Pages:** `https://simple-mandarin.pages.dev`
- **Anchor Short (Episode 1):** https://www.youtube.com/shorts/khlPPc9q2UY

## Features

- **4 High-Frequency Pain-Point Lessons:** `认识 vs. 知道`, `想 vs. 要`, `二 vs. 两`, `吧 vs. 吗` with category filtering and live search.
- **Static SEO Routes:** Pre-generated per-lesson pages (`/mistakes/renshi-vs-zhidao`, `/mistakes/xiang-vs-yao`, `/mistakes/er-vs-liang`, `/mistakes/ba-vs-ma`) with unique `<title>`, `<meta description>`, OpenGraph/Twitter tags, canonical URLs, JSON-LD `LearningResource`, `sitemap.xml`, and `robots.txt`.
- **Reliable Native Mandarin Audio:** 26 pre-generated MP3 clips in `/audio/` (Edge TTS `zh-CN-XiaoxiaoNeural`) with `1.0x / 0.7x` pitch-preserved playback (consistent on iOS Safari & desktop), plus automatic `speechSynthesis` fallback.
- **30-Second Interactive Quizzes:** 3 questions per lesson with instant explanations and `localStorage` mastery/score tracking.
- **Downloadable PNG Cheat Sheets:** HTML5 Canvas renderer synced to `data/lessons.json` site watermark (`simplemandarin.study`).
- **100-Fix Pack Waitlist Backend:** Cloudflare Pages Function (`functions/api/waitlist.js`) backed by Cloudflare D1 (`mandarin-waitlist-db`), delivering an immediate downloadable sample PDF (`/downloads/mandarin-100-fix-sample.pdf`) and optional Resend email delivery.

## Project Structure

```text
.
├── index.html                          # Generated homepage (zero-build deployable)
├── mistakes/<slug>/index.html          # Generated per-lesson SEO pages
├── data/lessons.json                   # Single source of truth for lessons & site/domain config
├── assets/app.js                       # Client interactivity, audio player, canvas, waitlist form
├── audio/*.mp3                         # Pre-generated zh-CN MP3 audio clips
├── downloads/mandarin-100-fix-sample.pdf
├── functions/api/waitlist.js           # Cloudflare Pages Function (D1 + optional Resend)
├── migrations/0001_create_waitlist.sql # D1 schema
├── scripts/
│   ├── build.mjs                       # Static HTML + sitemap + robots generator
│   ├── generate_audio.py               # Regenerate /audio/*.mp3 via edge-tts
│   └── generate_sample_pdf.py          # Regenerate sample PDF
├── sitemap.xml
├── robots.txt
└── wrangler.toml
```

## Updating Content & Rebuilding

1. Edit `data/lessons.json` (add lessons, or update `site.domain` / `site.baseUrl` / `site.watermark` once a custom domain is finalized).
2. Regenerate static routes and audio if needed:
   ```bash
   node scripts/build.mjs
   python scripts/generate_audio.py
   python scripts/generate_sample_pdf.py
   ```
3. Deploy to Cloudflare Pages (no build command required, output directory `.`):
   ```bash
   npx wrangler pages deploy . --project-name=simple-mandarin --branch=main
   ```

## Optional: Email Auto-Delivery (Resend)

In Cloudflare Pages → **Settings → Environment variables**, set:
- `RESEND_API_KEY`
- `RESEND_FROM` (e.g. `Mandarin Made Simple <hello@simplemandarin.study>`)

When configured, `POST /api/waitlist` automatically emails the sample PDF link in addition to storing the signup in D1 and showing the instant download button.
