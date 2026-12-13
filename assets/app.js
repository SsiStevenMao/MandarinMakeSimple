(function () {
  const PAGE_SIZE = 8;

  const SITE = window.__SITE__ || {
    name: 'Mandarin Made Simple',
    domain: 'simplemandarin.study',
    baseUrl: 'https://simplemandarin.study',
    watermark: 'Mandarin Made Simple  ·  Save & practice on simplemandarin.study',
    samplePdfUrl: '/downloads/mandarin-100-fix-sample.pdf'
  };

  let LESSONS =
    Array.isArray(window.__FALLBACK_LESSONS__) && window.__FALLBACK_LESSONS__.length
      ? window.__FALLBACK_LESSONS__.slice()
      : Array.isArray(window.__LESSONS__) && window.__LESSONS__.length
        ? window.__LESSONS__.slice()
        : [];

  const DATA_URL = window.__DATA_URL__ || './fixes-100.json';

  function formatNumber(num, fallbackIdx) {
    const n = typeof num === 'number' && Number.isFinite(num) ? num : (fallbackIdx || 0) + 1;
    return String(n).padStart(2, '0');
  }

  function detectDeepLinkId() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fixParam = (params.get('fix') || '').trim();
      if (fixParam) return fixParam;
    } catch (e) {}

    const hashId = (window.location.hash || '').replace(/^#/, '').trim();
    if (hashId) return hashId;

    const pathMatch = window.location.pathname.match(/\/mistakes\/([^/]+)\/?$/);
    if (pathMatch && pathMatch[1]) {
      return decodeURIComponent(pathMatch[1]);
    }

    return '';
  }

  function resolveLessonId(lessonsList) {
    const deepId = detectDeepLinkId();
    if (deepId && lessonsList.some(l => l.id === deepId)) {
      return deepId;
    }
    if (window.__INITIAL_LESSON_ID__ && lessonsList.some(l => l.id === window.__INITIAL_LESSON_ID__)) {
      return window.__INITIAL_LESSON_ID__;
    }
    return lessonsList[0] ? lessonsList[0].id : 'renshi-vs-zhidao';
  }

  const state = {
    activeCategory: 'all',
    search: '',
    currentPage: 1,
    activeLessonId: resolveLessonId(LESSONS),
    quizIndex: 0,
    answeredCurrent: false,
    playbackRate: 1.0,
    videoOpen: false,
    mastered: {},
    totalCorrect: 0,
    totalAnswered: 0
  };

  try {
    const saved = JSON.parse(localStorage.getItem('mms_demo_state_v1') || '{}');
    if (saved.mastered) state.mastered = saved.mastered;
    if (typeof saved.totalCorrect === 'number') state.totalCorrect = saved.totalCorrect;
    if (typeof saved.totalAnswered === 'number') state.totalAnswered = saved.totalAnswered;
  } catch (e) {}

  function persistState() {
    try {
      localStorage.setItem('mms_demo_state_v1', JSON.stringify({
        mastered: state.mastered,
        totalCorrect: state.totalCorrect,
        totalAnswered: state.totalAnswered
      }));
    } catch (e) {}
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  let currentAudio = null;

  function fallbackSpeechSynthesis(text) {
    if (!('speechSynthesis' in window)) {
      showToast('Audio playback is unavailable in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = state.playbackRate;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;
    window.speechSynthesis.speak(utter);
    showToast(`Playing (${state.playbackRate}x): ${text}`);
  }

  function speakMandarin(text, audioKey) {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (!audioKey) {
      fallbackSpeechSynthesis(text);
      return;
    }

    const audio = new Audio(`/audio/${audioKey}.mp3`);
    audio.playbackRate = state.playbackRate;
    if ('preservesPitch' in audio) audio.preservesPitch = true;
    if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;
    if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = true;
    currentAudio = audio;

    audio.addEventListener('error', () => {
      if (currentAudio === audio) currentAudio = null;
      fallbackSpeechSynthesis(text);
    }, { once: true });

    const playPromise = audio.play();
    showToast(`Playing (${state.playbackRate}x): ${text}`);
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (currentAudio === audio) currentAudio = null;
        fallbackSpeechSynthesis(text);
      });
    }
  }

  function getActiveLesson() {
    return LESSONS.find(l => l.id === state.activeLessonId) || LESSONS[0];
  }

  function getFilteredLessons() {
    const q = state.search.trim().toLowerCase();
    const qNoHash = q.replace(/^#/, '');
    return LESSONS.filter((l, idx) => {
      const catMatch = state.activeCategory === 'all' || l.category === state.activeCategory;
      if (!catMatch) return false;
      if (!q) return true;

      const numStr = formatNumber(l.number, idx);
      const rawNum = String(l.number || idx + 1);
      if (numStr === qNoHash || rawNum === qNoHash || `#${numStr}` === q) return true;

      if (
        (l.id && l.id.toLowerCase().includes(q)) ||
        (l.title && l.title.toLowerCase().includes(q)) ||
        (l.shortTitle && l.shortTitle.toLowerCase().includes(q)) ||
        (l.subtitle && l.subtitle.toLowerCase().includes(q)) ||
        (l.hook && l.hook.toLowerCase().includes(q)) ||
        (l.rule && l.rule.toLowerCase().includes(q))
      ) {
        return true;
      }

      if (Array.isArray(l.sides)) {
        return l.sides.some(
          s =>
            (s.word && s.word.toLowerCase().includes(q)) ||
            (s.pinyin && s.pinyin.toLowerCase().includes(q)) ||
            (s.meaning && s.meaning.toLowerCase().includes(q))
        );
      }
      return false;
    });
  }

  function syncPageToLesson(lessonId) {
    const filtered = getFilteredLessons();
    const idx = filtered.findIndex(l => l.id === lessonId);
    if (idx >= 0) {
      state.currentPage = Math.floor(idx / PAGE_SIZE) + 1;
    }
  }

  function updateCategoryCounts() {
    const counts = {
      all: LESSONS.length,
      pairs: LESSONS.filter(l => l.category === 'pairs').length,
      social: LESSONS.filter(l => l.category === 'social').length,
      particles: LESSONS.filter(l => l.category === 'particles').length,
      traps: LESSONS.filter(l => l.category === 'traps').length
    };
    const labels = {
      all: 'All Fixes',
      pairs: 'Word Pairs',
      social: 'Social Nuance',
      particles: 'Particles',
      traps: 'Common Traps'
    };
    document.querySelectorAll('.cat-tab').forEach(btn => {
      const cat = btn.dataset.cat;
      if (labels[cat] && typeof counts[cat] === 'number') {
        btn.textContent = `${labels[cat]} (${counts[cat]})`;
      }
    });
  }

  function syncCategoryTabStyles() {
    document.querySelectorAll('.cat-tab').forEach(b => {
      if (b.dataset.cat === state.activeCategory) {
        b.className = 'cat-tab rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition';
      } else {
        b.className = 'cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink';
      }
    });
  }

  function selectLesson(lessonId, { pushHistory = true, syncPage = false } = {}) {
    if (!LESSONS.some(l => l.id === lessonId)) return;
    state.activeLessonId = lessonId;
    state.quizIndex = 0;
    state.answeredCurrent = false;
    state.videoOpen = false;
    if (syncPage) {
      syncPageToLesson(lessonId);
    }

    const lesson = getActiveLesson();
    if (pushHistory && window.history && window.history.pushState) {
      const onMistakeRoute = /^\/mistakes\/[^/]+\/?$/.test(window.location.pathname);
      const targetUrl = onMistakeRoute
        ? `/mistakes/${lesson.id}`
        : `${window.location.pathname}?fix=${encodeURIComponent(lesson.id)}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState({ lessonId: lesson.id }, '', targetUrl);
      }
    }
    document.title = `${lesson.title} — ${SITE.name}`;
    renderAll();
  }

  function renderLessonGrid() {
    const grid = document.getElementById('lessonGrid');
    const paginationEl = document.getElementById('lessonPagination');
    if (!grid) return;

    const filtered = getFilteredLessons();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    if (state.currentPage < 1) state.currentPage = 1;

    if (!total) {
      grid.innerHTML = `<div class="col-span-full rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-muted">No matching fixes found. Try clearing your search or switching categories.</div>`;
      if (paginationEl) paginationEl.innerHTML = '';
      return;
    }

    const startIdx = (state.currentPage - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);
    const pageItems = filtered.slice(startIdx, endIdx);

    grid.innerHTML = pageItems.map((l, i) => {
      const active = l.id === state.activeLessonId;
      const done = !!state.mastered[l.id];
      const numStr = formatNumber(l.number, startIdx + i);
      return `
        <a href="?fix=${encodeURIComponent(l.id)}" data-lesson-id="${l.id}" class="lesson-card flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${active ? 'border-seal bg-white ring-2 ring-seal/20 card-shadow' : 'border-stone-200 bg-white/80 hover:border-stone-300 hover:bg-white'}">
          <div>
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-1.5">
                <span class="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${active ? 'bg-seal/10 text-seal' : 'bg-stone-100 text-ink/70'}">#${numStr}</span>
                <span class="truncate text-[10px] font-bold uppercase tracking-wider ${active ? 'text-seal' : 'text-muted'}">${l.categoryLabel}</span>
              </div>
              ${done ? '<span class="shrink-0 rounded-full bg-jade/10 px-2 py-0.5 text-[10px] font-semibold text-jade">Done</span>' : ''}
            </div>
            <p class="text-sm font-bold text-ink hanzi">${l.shortTitle}</p>
            <p class="mt-0.5 text-xs text-muted line-clamp-2">${l.subtitle}</p>
          </div>
        </a>
      `;
    }).join('');

    grid.querySelectorAll('.lesson-card').forEach(link => {
      link.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        selectLesson(link.dataset.lessonId, { pushHistory: true });
      });
    });

    if (paginationEl) {
      const isFirst = state.currentPage <= 1;
      const isLast = state.currentPage >= totalPages;
      paginationEl.innerHTML = `
        <span class="text-xs text-muted">
          Showing <strong class="text-ink">${startIdx + 1}–${endIdx}</strong> of <strong class="text-ink">${total}</strong> fixes
        </span>
        <div class="flex items-center gap-2">
          <button id="prevPageBtn" type="button" ${isFirst ? 'disabled' : ''} class="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-ink transition hover:border-seal hover:text-seal disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:text-ink">
            ← Prev
          </button>
          <span class="min-w-[82px] text-center font-medium text-ink">Page ${state.currentPage} / ${totalPages}</span>
          <button id="nextPageBtn" type="button" ${isLast ? 'disabled' : ''} class="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-ink transition hover:border-seal hover:text-seal disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:text-ink">
            Next →
          </button>
        </div>
      `;

      const prevBtn = document.getElementById('prevPageBtn');
      const nextBtn = document.getElementById('nextPageBtn');
      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          if (state.currentPage > 1) {
            state.currentPage -= 1;
            renderLessonGrid();
          }
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          if (state.currentPage < totalPages) {
            state.currentPage += 1;
            renderLessonGrid();
          }
        });
      }
    }
  }

  function renderWorkspace() {
    const lesson = getActiveLesson();
    if (!lesson) return;

    document.getElementById('globalScore').textContent = state.totalCorrect;
    document.getElementById('globalTotal').textContent = state.totalAnswered;

    const numPill = document.getElementById('lessonNumberPill');
    if (numPill) {
      const idx = LESSONS.findIndex(l => l.id === lesson.id);
      numPill.textContent = `#${formatNumber(lesson.number, idx >= 0 ? idx : 0)}`;
    }

    document.getElementById('lessonBadge').textContent = lesson.categoryLabel;
    document.getElementById('lessonTitle').textContent = lesson.title;
    document.getElementById('lessonHook').textContent = lesson.hook;
    document.getElementById('oneSecondRule').textContent = lesson.rule;

    const pill = document.getElementById('lessonCompletedPill');
    if (state.mastered[lesson.id]) {
      pill.classList.remove('hidden');
      pill.classList.add('inline-flex');
    } else {
      pill.classList.add('hidden');
      pill.classList.remove('inline-flex');
    }

    const drawer = document.getElementById('videoDrawer');
    const embedBox = document.getElementById('videoEmbedContainer');
    const extLink = document.getElementById('youtubeExternalLink');
    extLink.href = lesson.youtubeUrl || SITE.youtubeChannelUrl;
    document.getElementById('videoBtnText').textContent = state.videoOpen ? 'Hide Video' : 'Watch 60s Short';

    if (state.videoOpen) {
      drawer.classList.remove('hidden');
      if (lesson.youtubeId) {
        embedBox.innerHTML = `<iframe class="h-[420px] w-[240px] rounded-lg" src="https://www.youtube.com/embed/${lesson.youtubeId}" title="${lesson.title}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        embedBox.innerHTML = `<div class="px-6 py-10 text-center text-xs text-stone-300">Video coming soon — watch Episode 1 on YouTube in the meantime.</div>`;
      }
    } else {
      drawer.classList.add('hidden');
      embedBox.innerHTML = '';
    }

    const compGrid = document.getElementById('comparisonGrid');
    compGrid.innerHTML = lesson.sides.map(side => {
      const isSeal = side.color === 'seal';
      const borderClass = isSeal ? 'border-seal/30 bg-seal/[0.03]' : 'border-jade/30 bg-jade/[0.03]';
      const pillClass = isSeal ? 'bg-seal/10 text-seal' : 'bg-jade/10 text-jade';
      const wordColor = isSeal ? 'text-seal' : 'text-jade';

      return `
        <div class="rounded-2xl border p-5 ${borderClass}">
          <div class="mb-3 flex items-start justify-between gap-2">
            <div>
              <div class="flex flex-wrap items-baseline gap-2.5">
                <span class="hanzi-serif text-3xl font-bold ${wordColor}">${side.word}</span>
                <span class="text-sm font-semibold text-muted">${side.pinyin}</span>
              </div>
              <p class="mt-1 text-xs font-medium text-ink">${side.meaning}</p>
            </div>
            <span class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${pillClass}">${side.badge}</span>
          </div>
          <div class="space-y-2">
            ${side.examples.map(ex => `
              <button type="button" data-speak="${ex.zh}" data-audio="${ex.audio || ''}" class="speak-btn group flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 text-left transition hover:border-ink/40">
                <div>
                  <p class="hanzi text-sm font-semibold text-ink">${ex.zh}</p>
                  <p class="text-[11px] text-muted">${ex.py} · <span class="text-ink/80">${ex.en}</span></p>
                </div>
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-100 text-ink transition group-hover:bg-ink group-hover:text-white">
                  <i data-lucide="volume-2" class="h-3.5 w-3.5"></i>
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    compGrid.querySelectorAll('.speak-btn').forEach(btn => {
      btn.addEventListener('click', () => speakMandarin(btn.dataset.speak, btn.dataset.audio));
    });

    renderQuiz();
    if (window.lucide) window.lucide.createIcons();
  }

  function renderQuiz() {
    const lesson = getActiveLesson();
    if (!lesson || !Array.isArray(lesson.quiz) || !lesson.quiz.length) return;
    if (state.quizIndex >= lesson.quiz.length) state.quizIndex = 0;

    const q = lesson.quiz[state.quizIndex];
    document.getElementById('quizProgressLabel').textContent = `Question ${state.quizIndex + 1} of ${lesson.quiz.length}`;
    document.getElementById('quizPrompt').textContent = q.prompt;

    const optionsEl = document.getElementById('quizOptions');
    const feedbackEl = document.getElementById('quizFeedback');
    const nextBtn = document.getElementById('nextQuestionBtn');

    feedbackEl.classList.add('hidden');
    nextBtn.classList.add('hidden');
    state.answeredCurrent = false;

    optionsEl.innerHTML = q.options.map((opt, idx) => `
      <button type="button" data-idx="${idx}" class="quiz-opt rounded-xl border border-stone-200 bg-white p-3.5 text-left transition hover:border-ink">
        <p class="hanzi text-base font-bold text-ink">${opt.text}</p>
        <p class="mt-0.5 text-xs text-muted">${opt.sub}</p>
      </button>
    `).join('');

    optionsEl.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.answeredCurrent) return;
        state.answeredCurrent = true;
        const idx = Number(btn.dataset.idx);
        const chosen = q.options[idx];
        state.totalAnswered += 1;

        optionsEl.querySelectorAll('.quiz-opt').forEach((b, i) => {
          b.disabled = true;
          if (q.options[i].correct) {
            b.classList.add('border-jade', 'bg-jade/10');
          } else if (i === idx && !chosen.correct) {
            b.classList.add('border-seal', 'bg-seal/10');
          }
        });

        feedbackEl.classList.remove('hidden', 'border-jade/30', 'bg-jade/10', 'text-jade', 'border-seal/30', 'bg-seal/10', 'text-seal');
        if (chosen.correct) {
          state.totalCorrect += 1;
          feedbackEl.classList.add('border-jade/30', 'bg-jade/10', 'text-ink');
          feedbackEl.innerHTML = `<strong class="text-jade">Spot on!</strong> ${q.explanation}`;
          if (state.quizIndex === lesson.quiz.length - 1) {
            state.mastered[lesson.id] = true;
            const pill = document.getElementById('lessonCompletedPill');
            if (pill) {
              pill.classList.remove('hidden');
              pill.classList.add('inline-flex');
            }
          }
        } else {
          feedbackEl.classList.add('border-seal/30', 'bg-seal/10', 'text-ink');
          feedbackEl.innerHTML = `<strong class="text-seal">Not quite!</strong> ${q.explanation}`;
        }

        persistState();
        document.getElementById('globalScore').textContent = state.totalCorrect;
        document.getElementById('globalTotal').textContent = state.totalAnswered;
        renderLessonGrid();

        nextBtn.textContent = state.quizIndex < lesson.quiz.length - 1 ? 'Next Question →' : 'Restart Drill ↻';
        nextBtn.classList.remove('hidden');
      });
    });

    document.getElementById('quizAudioHintBtn').onclick = () => speakMandarin(q.answerZh, q.answerAudio);
  }

  // CJK + English aware text wrapper for HTML5 Canvas
  function computeWrappedLines(ctx, text, maxWidth, maxLines) {
    const str = String(text || '').trim();
    if (!str) return [''];
    const tokens = str.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]+|\s+/g) || [str];
    const lines = [];
    let line = '';

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!line && /^\s+$/.test(tok)) continue;
      const test = line + tok;
      if (ctx.measureText(test).width > maxWidth && line.trim()) {
        lines.push(line.trim());
        line = /^\s+$/.test(tok) ? '' : tok;
      } else {
        line = test;
      }
    }
    if (line.trim()) lines.push(line.trim());

    if (maxLines && lines.length > maxLines) {
      const clipped = lines.slice(0, maxLines);
      let last = clipped[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
        last = last.slice(0, -1).trimEnd();
      }
      clipped[maxLines - 1] = last + '…';
      return clipped;
    }
    return lines;
  }

  function drawWrappedLines(ctx, lines, x, startY, lineHeight) {
    let y = startY;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y);
      y += lineHeight;
    }
    return y;
  }

  function drawCheatSheet() {
    const lesson = getActiveLesson();
    if (!lesson) return;
    const canvas = document.getElementById('cheatCanvas');
    const ctx = canvas.getContext('2d');

    // Background & outer frame
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, 720, 900);

    ctx.strokeStyle = '#E7E0D6';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 672, 852);

    // Header: #number badge + wrapped title
    const lessonIdx = LESSONS.findIndex(l => l.id === lesson.id);
    const numTag = `#${formatNumber(lesson.number, lessonIdx >= 0 ? lessonIdx : 0)} · ${lesson.categoryLabel.toUpperCase()}`;

    ctx.fillStyle = '#C84B31';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(numTag, 72, 62);

    let titleFontSize = 27;
    ctx.font = `bold ${titleFontSize}px Inter, "Noto Sans SC", sans-serif`;
    let titleLines = computeWrappedLines(ctx, lesson.title, 594, 3);
    if (titleLines.length > 2) {
      titleFontSize = 23;
      ctx.font = `bold ${titleFontSize}px Inter, "Noto Sans SC", sans-serif`;
      titleLines = computeWrappedLines(ctx, lesson.title, 594, 2);
    }
    const titleLineHeight = titleFontSize + 7;
    const titleBlockHeight = 20 + titleLines.length * titleLineHeight;

    ctx.fillStyle = '#C84B31';
    ctx.fillRect(48, 50, 10, Math.max(44, titleBlockHeight - 4));

    ctx.fillStyle = '#1E293B';
    ctx.font = `bold ${titleFontSize}px Inter, "Noto Sans SC", sans-serif`;
    drawWrappedLines(ctx, titleLines, 72, 92, titleLineHeight);

    // 1-Second Rule Box (dynamic height)
    const ruleBoxY = 50 + Math.max(54, titleBlockHeight) + 18;
    ctx.font = '500 17px Inter, "Noto Sans SC", sans-serif';
    const ruleLines = computeWrappedLines(ctx, lesson.rule, 584, 4);
    const ruleLineHeight = 24;
    const ruleBoxHeight = 46 + ruleLines.length * ruleLineHeight + 12;

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(48, ruleBoxY, 624, ruleBoxHeight);
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText('THE 1-SECOND RULE', 68, ruleBoxY + 26);

    ctx.fillStyle = '#1E293B';
    ctx.font = '500 17px Inter, "Noto Sans SC", sans-serif';
    drawWrappedLines(ctx, ruleLines, 68, ruleBoxY + 52, ruleLineHeight);

    // Side Comparison Cards (fitted cleanly above footer)
    const footerY = 852;
    const cardsStartY = ruleBoxY + ruleBoxHeight + 20;
    const cardGap = 18;
    const sideCount = Math.min(2, (lesson.sides || []).length);
    const availableHeight = footerY - 26 - cardsStartY;
    const cardHeight = Math.floor((availableHeight - cardGap * Math.max(0, sideCount - 1)) / Math.max(1, sideCount));

    let yOffset = cardsStartY;
    (lesson.sides || []).slice(0, 2).forEach(side => {
      const accent = side.color === 'seal' ? '#C84B31' : '#0F766E';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(48, yOffset, 624, cardHeight);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(48, yOffset, 624, cardHeight);

      // Word + dynamically positioned pinyin/badge (zero overlap even for 4+ char words)
      const wordFontSize = side.word.length >= 5 ? 28 : side.word.length >= 4 ? 32 : 38;
      ctx.fillStyle = accent;
      ctx.font = `bold ${wordFontSize}px "Noto Sans SC", Inter, sans-serif`;
      ctx.fillText(side.word, 72, yOffset + 48);
      const wordWidth = ctx.measureText(side.word).width;

      const metaX = 72 + wordWidth + 14;
      const metaMaxWidth = 652 - metaX;
      const metaText = `${side.pinyin}  ·  ${side.badge}`;
      ctx.fillStyle = '#64748B';
      ctx.font = '600 17px Inter, "Noto Sans SC", sans-serif';

      let meaningStartY = yOffset + 80;
      if (metaMaxWidth >= 140 && ctx.measureText(metaText).width <= metaMaxWidth) {
        ctx.fillText(metaText, metaX, yOffset + 44);
      } else {
        const metaLines = computeWrappedLines(ctx, metaText, 576, 1);
        ctx.fillText(metaLines[0], 72, yOffset + 74);
        meaningStartY = yOffset + 98;
      }

      // Meaning (wrapped)
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 16px Inter, "Noto Sans SC", sans-serif';
      const meaningLines = computeWrappedLines(ctx, side.meaning, 576, 2);
      let cursorY = drawWrappedLines(ctx, meaningLines, 72, meaningStartY, 21) + 8;

      // Examples (up to 2, fitted within cardHeight)
      const cardBottom = yOffset + cardHeight - 14;
      (side.examples || []).slice(0, 2).forEach(ex => {
        if (cursorY + 34 > cardBottom) return;
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 18px "Noto Sans SC", Inter, sans-serif';
        const zhLine = computeWrappedLines(ctx, '• ' + ex.zh, 576, 1)[0];
        ctx.fillText(zhLine, 72, cursorY);

        ctx.fillStyle = '#64748B';
        ctx.font = '14px Inter, "Noto Sans SC", sans-serif';
        const subLine = computeWrappedLines(ctx, `${ex.py} — ${ex.en}`, 558, 1)[0];
        ctx.fillText(subLine, 90, cursorY + 20);
        cursorY += 46;
      });

      yOffset += cardHeight + cardGap;
    });

    // Footer watermark
    ctx.fillStyle = '#64748B';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText(SITE.watermark || `Mandarin Made Simple  ·  Save & practice on ${SITE.domain}`, 48, footerY);
  }

  function downloadCheatSheetPng() {
    drawCheatSheet();
    const canvas = document.getElementById('cheatCanvas');
    const link = document.createElement('a');
    link.download = `${getActiveLesson().id}-cheatsheet.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Cheat sheet PNG downloaded!');
  }

  function renderAll() {
    syncCategoryTabStyles();
    renderLessonGrid();
    renderWorkspace();
  }

  async function initLessons() {
    try {
      const res = await fetch(DATA_URL, { cache: 'default' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const loaded = await res.json();
      if (Array.isArray(loaded) && loaded.length) {
        LESSONS = loaded;
        updateCategoryCounts();
        const resolvedId = resolveLessonId(LESSONS);
        state.activeLessonId = resolvedId;
        syncPageToLesson(resolvedId);
        const activeLesson = getActiveLesson();
        if (activeLesson && (detectDeepLinkId() || window.__INITIAL_LESSON_ID__)) {
          document.title = `${activeLesson.title} — ${SITE.name}`;
        }
        renderAll();
      }
    } catch (err) {
      console.warn('Failed to fetch fixes-100.json, using fallback lesson:', err);
      updateCategoryCounts();
    }
  }

  document.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      state.currentPage = 1;
      syncCategoryTabStyles();
      renderLessonGrid();
    });
  });

  document.getElementById('searchInput').addEventListener('input', e => {
    state.search = e.target.value;
    state.currentPage = 1;
    renderLessonGrid();
  });

  document.getElementById('speedToggleBtn').addEventListener('click', () => {
    state.playbackRate = state.playbackRate === 1.0 ? 0.7 : 1.0;
    document.getElementById('speedLabel').textContent = `Audio: ${state.playbackRate}x`;
    showToast(`Mandarin audio speed set to ${state.playbackRate}x`);
  });

  document.getElementById('toggleVideoBtn').addEventListener('click', () => {
    state.videoOpen = !state.videoOpen;
    renderWorkspace();
  });

  document.getElementById('nextQuestionBtn').addEventListener('click', () => {
    const lesson = getActiveLesson();
    state.quizIndex = (state.quizIndex + 1) % lesson.quiz.length;
    renderQuiz();
  });

  document.getElementById('downloadSheetBtn').addEventListener('click', () => {
    drawCheatSheet();
    document.getElementById('sheetModal').classList.remove('hidden');
    document.getElementById('sheetModal').classList.add('flex');
  });

  document.getElementById('previewSheetModalBtn').addEventListener('click', () => {
    drawCheatSheet();
    document.getElementById('sheetModal').classList.remove('hidden');
    document.getElementById('sheetModal').classList.add('flex');
  });

  ['closeSheetModalBtn', 'closeSheetModalBtn2'].forEach(id => {
    document.getElementById(id).addEventListener('click', () => {
      document.getElementById('sheetModal').classList.add('hidden');
      document.getElementById('sheetModal').classList.remove('flex');
    });
  });

  document.getElementById('confirmDownloadPngBtn').addEventListener('click', downloadCheatSheetPng);

  document.getElementById('openWaitlistBtn').addEventListener('click', () => {
    document.getElementById('waitlistModal').classList.remove('hidden');
    document.getElementById('waitlistModal').classList.add('flex');
  });

  document.getElementById('closeWaitlistBtn').addEventListener('click', () => {
    document.getElementById('waitlistModal').classList.add('hidden');
    document.getElementById('waitlistModal').classList.remove('flex');
  });

  document.getElementById('waitlistForm').addEventListener('submit', async e => {
    e.preventDefault();
    const emailInput = document.getElementById('waitlistEmail');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const box = document.getElementById('waitlistSuccess');
    const email = emailInput.value.trim();
    if (!email) return;

    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
    box.classList.add('hidden');

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          lessonId: state.activeLessonId,
          source: window.location.pathname + window.location.search
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not join waitlist right now.');
      }
      const pdfUrl = data.samplePdfUrl || SITE.samplePdfUrl || '/downloads/mandarin-100-fix-sample.pdf';
      box.className = 'mt-3 rounded-xl bg-jade/10 px-3.5 py-2.5 text-xs font-medium text-jade';
      box.innerHTML = `${data.message || `You're on the list (${email})!`} <a href="${pdfUrl}" download class="ml-1 underline font-bold text-ink hover:text-seal">Download Free Sample PDF →</a>`;
      emailInput.value = '';
    } catch (err) {
      box.className = 'mt-3 rounded-xl bg-seal/10 px-3.5 py-2.5 text-xs font-medium text-seal';
      box.textContent = err.message || 'Something went wrong. Please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  document.getElementById('brandHomeBtn').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    state.activeCategory = 'all';
    state.search = '';
    state.currentPage = 1;
    state.activeLessonId = LESSONS[0] ? LESSONS[0].id : 'renshi-vs-zhidao';
    state.quizIndex = 0;
    state.videoOpen = false;
    document.getElementById('searchInput').value = '';
    if (window.history && window.history.pushState) {
      window.history.pushState({ lessonId: state.activeLessonId }, '', '/');
    }
    document.title = `${SITE.name} — 100 Real-Life 1-Minute Chinese Fixes`;
    renderAll();
  });

  function handleUrlChange() {
    const id = resolveLessonId(LESSONS);
    if (id && LESSONS.some(l => l.id === id)) {
      state.activeLessonId = id;
      state.quizIndex = 0;
      state.answeredCurrent = false;
      state.videoOpen = false;
      syncPageToLesson(id);
      const lesson = getActiveLesson();
      if (lesson) document.title = `${lesson.title} — ${SITE.name}`;
      renderAll();
    }
  }

  window.addEventListener('popstate', handleUrlChange);
  window.addEventListener('hashchange', handleUrlChange);

  // Instant first-paint render with fallback lesson, then load all 100 fixes asynchronously
  renderAll();
  initLessons();
})();
