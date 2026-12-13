import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_DATA_PATH = path.join(ROOT, 'data', 'lessons.json');
const FIXES_PATH = path.join(ROOT, 'fixes-100.json');

const siteConfig = JSON.parse(fs.readFileSync(SITE_DATA_PATH, 'utf-8'));
const site = siteConfig.site;
const lessons = JSON.parse(fs.readFileSync(FIXES_PATH, 'utf-8'));

const counts = {
  all: lessons.length,
  pairs: lessons.filter(l => l.category === 'pairs').length,
  social: lessons.filter(l => l.category === 'social').length,
  particles: lessons.filter(l => l.category === 'particles').length,
  traps: lessons.filter(l => l.category === 'traps').length
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNumber(num) {
  return String(num || 1).padStart(2, '0');
}

function buildSeoDescription(lesson) {
  if (lesson.seoDescription) return lesson.seoDescription;
  return `Learn the 1-second rule for ${lesson.shortTitle} in Mandarin Chinese. ${lesson.subtitle}. Hear audio at 1.0x/0.7x, take a quick drill, and save the printable cheat sheet.`;
}

function renderPage({ isHome, lesson }) {
  const pageTitle = isHome
    ? `${site.name} — 100 Real-Life 1-Minute Chinese Fixes`
    : `${lesson.title} — ${site.name}`;
  const pageDesc = isHome
    ? 'Stop sounding like a textbook. Master 100 real-life Mandarin word pairs, social nuances, particles, and common traps in 60 seconds with audio, quizzes, and printable cheat sheets.'
    : buildSeoDescription(lesson);
  const canonicalUrl = isHome
    ? `${site.baseUrl}/`
    : `${site.baseUrl}/mistakes/${lesson.id}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': isHome ? 'WebSite' : 'LearningResource',
    name: pageTitle,
    description: pageDesc,
    url: canonicalUrl,
    inLanguage: ['en', 'zh-CN'],
    ...(isHome
      ? {}
      : {
          educationalLevel: 'Beginner to Intermediate',
          learningResourceType: 'Interactive Lesson',
          teaches: lesson.rule
        })
  };

  const safeSiteJson = JSON.stringify(site).replace(/<\/script>/gi, '<\\/script>');
  const safeFallbackJson = JSON.stringify([lesson]).replace(/<\/script>/gi, '<\\/script>');
  const dataUrl = isHome ? './fixes-100.json' : '/fixes-100.json';
  const initialLessonId = isHome ? '' : lesson.id;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(pageDesc)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

  <!-- Open Graph / Social -->
  <meta property="og:type" content="${isHome ? 'website' : 'article'}" />
  <meta property="og:site_name" content="${escapeHtml(site.name)}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(pageDesc)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDesc)}" />

  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com/3.4.17"></script>
  <script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            paper: '#FAF6F0',
            ink: '#1E293B',
            muted: '#64748B',
            seal: '#C84B31',
            jade: '#0F766E',
            amberwarm: '#D97706'
          },
          fontFamily: {
            sans: ['Inter', 'Noto Sans SC', 'sans-serif'],
            serifsc: ['Noto Serif SC', 'serif']
          }
        }
      }
    };
  </script>
  <style>
    body {
      background-color: #FAF6F0;
      color: #1E293B;
      font-family: 'Inter', 'Noto Sans SC', sans-serif;
    }
    .hanzi {
      font-family: 'Noto Sans SC', 'Inter', sans-serif;
    }
    .hanzi-serif {
      font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
    }
    .card-shadow {
      box-shadow: 0 4px 20px -4px rgba(30, 41, 59, 0.07), 0 1px 3px rgba(30, 41, 59, 0.04);
    }
  </style>
</head>
<body class="min-h-screen antialiased selection:bg-seal/15 selection:text-seal">

  <!-- Top Navigation -->
  <header class="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF6F0]/95 backdrop-blur">
    <div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
      <a id="brandHomeBtn" href="/" class="flex items-center gap-2.5 text-left focus:outline-none">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-seal text-white font-serifsc font-bold text-lg shadow-sm">简</span>
        <div>
          <span class="block text-sm font-bold tracking-tight text-ink sm:text-base">${escapeHtml(site.name)}</span>
          <span class="block text-[11px] text-muted">${escapeHtml(site.tagline)}</span>
        </div>
      </a>

      <div class="flex items-center gap-2 sm:gap-3">
        <div class="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-ink sm:flex">
          <i data-lucide="flame" class="h-3.5 w-3.5 text-seal"></i>
          <span>Quiz Score: <strong id="globalScore">0</strong>/<span id="globalTotal">0</span></span>
        </div>
        <button id="speedToggleBtn" type="button" class="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-seal hover:text-seal" title="Toggle Mandarin playback speed">
          <i data-lucide="gauge" class="h-3.5 w-3.5 text-jade"></i>
          <span id="speedLabel">Audio: 1.0x</span>
        </button>
        <button id="openWaitlistBtn" type="button" class="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-seal">
          100-Fix Pack
        </button>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">

    <!-- Filter & Search Strip -->
    <section class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex flex-wrap items-center gap-2" id="categoryTabs">
        <button type="button" data-cat="all" class="cat-tab rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition">All Fixes (${counts.all})</button>
        <button type="button" data-cat="pairs" class="cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink">Word Pairs (${counts.pairs})</button>
        <button type="button" data-cat="social" class="cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink">Social Nuance (${counts.social})</button>
        <button type="button" data-cat="particles" class="cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink">Particles (${counts.particles})</button>
        <button type="button" data-cat="traps" class="cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink">Common Traps (${counts.traps})</button>
      </div>
      <div class="relative w-full lg:w-64">
        <i data-lucide="search" class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"></i>
        <input id="searchInput" type="text" placeholder="Search 100 fixes (e.g. know, #42)..." class="w-full rounded-full border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-muted/70 focus:border-seal focus:outline-none" />
      </div>
    </section>

    <!-- Lesson Selector Cards + Pagination -->
    <section class="mb-7">
      <div id="lessonGrid" class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"></div>
      <div id="lessonPagination" class="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted"></div>
    </section>

    <!-- Active Lesson Workspace -->
    <section id="workspace" class="rounded-2xl border border-stone-200/90 bg-white p-5 card-shadow sm:p-8">

      <!-- Lesson Header -->
      <div class="mb-6 flex flex-col gap-4 border-b border-stone-100 pb-6 md:flex-row md:items-start md:justify-between">
        <div class="max-w-2xl">
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <span id="lessonNumberPill" class="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">#${formatNumber(lesson.number)}</span>
            <span id="lessonBadge" class="inline-flex items-center rounded-full bg-seal/10 px-2.5 py-0.5 text-[11px] font-semibold text-seal">${escapeHtml(lesson.categoryLabel)}</span>
            <span id="lessonDuration" class="inline-flex items-center gap-1 text-xs text-muted">
              <i data-lucide="clock" class="h-3.5 w-3.5"></i> 60-sec Fix
            </span>
            <span id="lessonCompletedPill" class="hidden items-center gap-1 rounded-full bg-jade/10 px-2.5 py-0.5 text-[11px] font-semibold text-jade">
              <i data-lucide="check-circle-2" class="h-3 w-3"></i> Mastered
            </span>
          </div>
          <h1 id="lessonTitle" class="text-2xl font-bold tracking-tight text-ink sm:text-3xl">${escapeHtml(lesson.title)}</h1>
          <p id="lessonHook" class="mt-2 text-sm leading-relaxed text-muted sm:text-base">${escapeHtml(lesson.hook)}</p>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button id="toggleVideoBtn" type="button" class="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF6F0] px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-seal hover:text-seal">
            <i data-lucide="play-circle" class="h-4 w-4 text-seal"></i>
            <span id="videoBtnText">Watch 60s Short</span>
          </button>
          <button id="downloadSheetBtn" type="button" class="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-seal">
            <i data-lucide="download" class="h-4 w-4"></i>
            <span>Save Cheat Sheet</span>
          </button>
        </div>
      </div>

      <!-- Optional Shorts Video Drawer -->
      <div id="videoDrawer" class="mb-6 hidden overflow-hidden rounded-xl border border-stone-200 bg-stone-950">
        <div class="flex items-center justify-between border-b border-stone-800 px-4 py-2 text-xs text-stone-300">
          <span id="videoDrawerTitle">60-Second Video Lesson</span>
          <a id="youtubeExternalLink" href="${escapeHtml(lesson.youtubeUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-amber-400 hover:underline">
            Open on YouTube <i data-lucide="external-link" class="h-3 w-3"></i>
          </a>
        </div>
        <div id="videoEmbedContainer" class="flex justify-center bg-black py-3"></div>
      </div>

      <!-- 1-Second Rule Banner -->
      <div class="mb-6 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3.5">
        <div class="flex items-start gap-3">
          <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amberwarm text-white text-xs font-bold">!</span>
          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-amber-900">The 1-Second Rule</p>
            <p id="oneSecondRule" class="mt-0.5 text-sm font-medium text-ink sm:text-base">${escapeHtml(lesson.rule)}</p>
          </div>
        </div>
      </div>

      <!-- Side-by-Side Comparison Cards -->
      <div id="comparisonGrid" class="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2"></div>

      <!-- Interactive 30-Second Quiz -->
      <div class="rounded-2xl border border-stone-200 bg-[#FAF6F0] p-5 sm:p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-seal">30-Second Drill</span>
            <h2 class="text-lg font-bold text-ink">Test Yourself Before You Forget</h2>
          </div>
          <span id="quizProgressLabel" class="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted border border-stone-200">Question 1 of ${lesson.quiz.length}</span>
        </div>

        <div id="quizBox">
          <p id="quizPrompt" class="mb-4 text-base font-semibold text-ink"></p>
          <div id="quizOptions" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"></div>
          <div id="quizFeedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-sm"></div>
          <div class="mt-4 flex items-center justify-between">
            <button id="quizAudioHintBtn" type="button" class="inline-flex items-center gap-1.5 text-xs font-semibold text-jade hover:underline">
              <i data-lucide="volume-2" class="h-4 w-4"></i> Hear correct phrase
            </button>
            <button id="nextQuestionBtn" type="button" class="hidden rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-seal">
              Next Question →
            </button>
          </div>
        </div>
      </div>

    </section>

    <!-- Footer -->
    <footer class="mt-10 flex flex-col items-center justify-between gap-3 border-t border-stone-200/80 pt-6 text-xs text-muted sm:flex-row">
      <p>${escapeHtml(site.name)} · Built for real conversations, not exams.</p>
      <div class="flex items-center gap-4">
        <button id="previewSheetModalBtn" type="button" class="font-medium text-ink hover:text-seal">Preview Printable Cheat Sheet</button>
        <a href="${escapeHtml(site.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer" class="font-medium text-ink hover:text-seal">YouTube Channel</a>
      </div>
    </footer>
  </main>

  <!-- Cheat Sheet Preview Modal -->
  <div id="sheetModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
    <div class="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-sm font-bold text-ink">Cheat Sheet Preview</h3>
        <button id="closeSheetModalBtn" type="button" class="rounded-lg p-1 text-muted hover:bg-stone-100 hover:text-ink">
          <i data-lucide="x" class="h-4 w-4"></i>
        </button>
      </div>
      <div class="flex justify-center rounded-xl border border-stone-200 bg-[#FAF6F0] p-3">
        <canvas id="cheatCanvas" width="720" height="900" class="max-h-[60vh] w-auto rounded-lg shadow-sm"></canvas>
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <button id="closeSheetModalBtn2" type="button" class="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-ink hover:bg-stone-50">Close</button>
        <button id="confirmDownloadPngBtn" type="button" class="inline-flex items-center gap-1.5 rounded-xl bg-seal px-4 py-2 text-xs font-semibold text-white hover:bg-seal/90">
          <i data-lucide="download" class="h-3.5 w-3.5"></i> Download PNG
        </button>
      </div>
    </div>
  </div>

  <!-- 100-Fix Pack Modal -->
  <div id="waitlistModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
      <div class="mb-3 flex items-center justify-between">
        <span class="rounded-full bg-seal/10 px-2.5 py-0.5 text-[11px] font-semibold text-seal">Early Access</span>
        <button id="closeWaitlistBtn" type="button" class="rounded-lg p-1 text-muted hover:bg-stone-100 hover:text-ink">
          <i data-lucide="x" class="h-4 w-4"></i>
        </button>
      </div>
      <h3 class="text-lg font-bold text-ink">100 Real-Life Mandarin Fixes Pack</h3>
      <p class="mt-1.5 text-sm text-muted">All 100 high-res printable cheat sheets + native slow/normal audio Anki deck—zero HSK filler.</p>
      <form id="waitlistForm" class="mt-4 space-y-3">
        <input id="waitlistEmail" type="email" required placeholder="you@example.com" class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-ink focus:border-seal focus:outline-none" />
        <button type="submit" class="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-white transition hover:bg-seal">Notify Me &amp; Get Free Sample PDF</button>
      </form>
      <p id="waitlistSuccess" class="mt-3 hidden rounded-xl bg-jade/10 px-3.5 py-2.5 text-xs font-medium text-jade"></p>
    </div>
  </div>

  <!-- Toast -->
  <div id="toast" class="pointer-events-none fixed bottom-5 left-1/2 z-50 hidden -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white shadow-lg"></div>

  <script>
    window.__SITE__ = ${safeSiteJson};
    window.__FALLBACK_LESSONS__ = ${safeFallbackJson};
    window.__DATA_URL__ = ${JSON.stringify(dataUrl)};
    window.__INITIAL_LESSON_ID__ = ${JSON.stringify(initialLessonId)};
  </script>
  <script src="/assets/app.js"></script>
</body>
</html>
`;
}

// 1. Build homepage index.html
fs.writeFileSync(path.join(ROOT, 'index.html'), renderPage({ isHome: true, lesson: lessons[0] }), 'utf-8');

// 2. Build per-lesson SEO routes: /mistakes/<slug>/index.html
const mistakesDir = path.join(ROOT, 'mistakes');
fs.mkdirSync(mistakesDir, { recursive: true });
for (const lesson of lessons) {
  const dir = path.join(mistakesDir, lesson.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderPage({ isHome: false, lesson }), 'utf-8');
}

// 3. Build sitemap.xml & robots.txt
const urls = [
  `${site.baseUrl}/`,
  ...lessons.map(l => `${site.baseUrl}/mistakes/${l.id}`)
];
const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>\n    <loc>${escapeHtml(u)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf-8');

const robots = `User-agent: *
Allow: /
Sitemap: ${site.baseUrl}/sitemap.xml
`;
fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf-8');

console.log(`Built index.html, ${lessons.length} SEO routes under /mistakes/, sitemap.xml, and robots.txt`, counts);
