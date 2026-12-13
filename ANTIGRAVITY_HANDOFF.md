# Mandarin Made Simple — Antigravity Handoff Manifest

## 1\. Project Location & URLs (Google Drive)

- **Google Drive Project Folder:** [https\://drive.google.com/drive/folders/1AVAW0t7HB0\_jinY8CTFG-71ltNr1uZmt](https://drive.google.com/drive/folders/1AVAW0t7HB0_jinY8CTFG-71ltNr1uZmt)  
- **Raw `index.html` (43.9 KB, ready to deploy):** [https\://drive.google.com/file/d/1YpMUoCuMGXjtWHjAs2-2Uh1632Hj7H0j/view?usp=drivesdk](https://drive.google.com/file/d/1YpMUoCuMGXjtWHjAs2-2Uh1632Hj7H0j/view?usp=drivesdk)  
- **Note:** Ignore the auto-converted Google Doc named `index` in the same folder; always pull the raw `index.html` file above.  
- **Anchor YouTube Short (Episode 1):** [https\://www\.youtube.com/shorts/khlPPc9q2UY](https://www.youtube.com/shorts/khlPPc9q2UY)

## 2\. Project Positioning & Design Direction

- **Target Audience:** English-speaking learners who want practical, real-life spoken Mandarin (social nuances, commonly confused word pairs, particles) rather than HSK exam prep.  
- **Core Loop:** YouTube Shorts ("Mandarin Made Simple", 60s pain-point hook) \-\> Companion Web Page (1-Second Rule \+ clickable audio examples at 1.0x/0.7x \+ 30-second 3-question drill \+ downloadable PNG Cheat Sheet).  
- **Visual Style:** Warm rice-paper editorial minimalism (`#FAF6F0` paper background, `#1E293B` ink, `#C84B31` vermilion seal accent, `#0F766E` jade contrast), matching the Shorts aesthetic.  
- **Domain Guidance:** Avoid `.cv` (confused with resume/CV). Prefer `simplemandarin.study`, `simplemandarin.co`, `trysimplemandarin.com`, or `mandarinfix.com`.

## 3\. Current Demo Architecture (`index.html`)

- **Zero-build static site:** Single self-contained `index.html` (Tailwind CSS `3.4.17` CDN, Lucide Icons `0.460.0` CDN, Google Fonts `Inter` \+ `Noto Sans SC` \+ `Noto Serif SC`).  
- **Included Demo Lessons (4):**  
  1. `renshi-vs-zhidao` (`认识 vs. 知道` — linked to YouTube Short `khlPPc9q2UY` with embed drawer)  
  2. `xiang-vs-yao` (`想 vs. 要` — polite vs. direct ordering)  
  3. `er-vs-liang` (`二 vs. 两` — digits/order vs. measure words)  
  4. `ba-vs-ma` (`吧 vs. 吗` — softeners vs. neutral questions)  
- **Interactive Features:**  
  - Category filter tabs \+ live keyword search  
  - Web Speech API (`zh-CN`) audio playback with `1.0x` / `0.7x` speed toggle  
  - 3-question interactive drill per lesson with instant explanation & `localStorage` score/mastery persistence (`mms_demo_state_v1`)  
  - HTML5 `<canvas>` Cheat Sheet renderer \+ one-click PNG download  
  - Waitlist modal for the planned "100 Real-Life Mandarin Fixes Pack"

## 4\. Immediate Deployment to Cloudflare Pages

2. Download `index.html` into a clean local directory (e.g. `dist/index.html`).  
3. Deploy directly via Wrangler or Cloudflare Pages Git integration with **no build command** and output directory `.` (or `dist`).  
   - Example CLI: `npx wrangler pages deploy . --project-name=simple-mandarin`

## 5\. Recommended Next Engineering Steps for Antigravity

- [ ] **Deploy initial demo** to Cloudflare Pages and verify mobile/desktop rendering and YouTube Shorts iframe playback.  
- [ ] **Split data & SEO routes:** Extract `LESSONS` into structured JSON/Markdown and generate static per-lesson SEO pages (e.g., `/mistakes/renshi-vs-zhidao`, `/mistakes/xiang-vs-yao`) with unique `<title>`, `<meta description>`, and OpenGraph tags.  
- [ ] **Upgrade audio reliability:** Replace browser `speechSynthesis` with pre-generated high-quality MP3s (e.g., Edge/Azure/Google TTS or native recordings) served from `/audio/` so iOS Safari and all browsers play consistent, natural Mandarin tones.  
- [ ] **Connect waitlist / lead magnet:** Wire the `100-Fix Pack` email form to Cloudflare Workers \+ D1 (or Resend/ConvertKit) to deliver a sample PDF automatically.  
- [ ] **Sync Cheat Sheet domain watermark:** Update the footer watermark string in `drawCheatSheet()` (`simplemandarin.study`) once the final custom domain is purchased.