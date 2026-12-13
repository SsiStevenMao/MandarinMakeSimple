(function () {
  const SITE = window.__SITE__ || {
    name: 'Mandarin Made Simple',
    domain: 'simplemandarin.study',
    baseUrl: 'https://simplemandarin.study',
    watermark: 'Mandarin Made Simple  ·  Save & practice on simplemandarin.study',
    samplePdfUrl: '/downloads/mandarin-100-fix-sample.pdf'
  };
  const LESSONS = window.__LESSONS__ || [];

  function detectInitialLessonId() {
    if (window.__INITIAL_LESSON_ID__) return window.__INITIAL_LESSON_ID__;
    const match = window.location.pathname.match(/\/mistakes\/([^/]+)\/?$/);
    if (match && LESSONS.some(l => l.id === match[1])) {
      return match[1];
    }
    return LESSONS[0] ? LESSONS[0].id : 'renshi-vs-zhidao';
  }

  const state = {
    activeCategory: 'all',
    search: '',
    activeLessonId: detectInitialLessonId(),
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

  function selectLesson(lessonId, { pushHistory = true } = {}) {
    if (!LESSONS.some(l => l.id === lessonId)) return;
    state.activeLessonId = lessonId;
    state.quizIndex = 0;
    state.answeredCurrent = false;
    state.videoOpen = false;

    const lesson = getActiveLesson();
    if (pushHistory && window.history && window.history.pushState) {
      const targetUrl = `/mistakes/${lesson.id}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ lessonId: lesson.id }, '', targetUrl);
      }
    }
    document.title = `${lesson.title} — ${SITE.name}`;
    renderAll();
  }

  function renderLessonGrid() {
    const grid = document.getElementById('lessonGrid');
    const q = state.search.trim().toLowerCase();
    const filtered = LESSONS.filter(l => {
      const catMatch = state.activeCategory === 'all' || l.category === state.activeCategory;
      const textMatch = !q || l.title.toLowerCase().includes(q) || l.subtitle.toLowerCase().includes(q) || l.hook.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="col-span-full rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-muted">No matching fixes found. Try clearing your search.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(l => {
      const active = l.id === state.activeLessonId;
      const done = !!state.mastered[l.id];
      return `
        <a href="/mistakes/${l.id}" data-lesson-id="${l.id}" class="lesson-card flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${active ? 'border-seal bg-white ring-2 ring-seal/20 card-shadow' : 'border-stone-200 bg-white/80 hover:border-stone-300 hover:bg-white'}">
          <div>
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase tracking-wider ${active ? 'text-seal' : 'text-muted'}">${l.categoryLabel}</span>
              ${done ? '<span class="rounded-full bg-jade/10 px-2 py-0.5 text-[10px] font-semibold text-jade">Done</span>' : ''}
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
  }

  function renderWorkspace() {
    const lesson = getActiveLesson();
    if (!lesson) return;

    document.getElementById('globalScore').textContent = state.totalCorrect;
    document.getElementById('globalTotal').textContent = state.totalAnswered;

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
    extLink.href = lesson.youtubeUrl;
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
              <div class="flex items-baseline gap-2.5">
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

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + ' ';
      if (ctx.measureText(test).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, currY);
        line = words[i] + ' ';
        currY += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), x, currY);
    return currY + lineHeight;
  }

  function drawCheatSheet() {
    const lesson = getActiveLesson();
    const canvas = document.getElementById('cheatCanvas');
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, 720, 900);

    ctx.strokeStyle = '#E7E0D6';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 672, 852);

    ctx.fillStyle = '#C84B31';
    ctx.fillRect(48, 52, 10, 44);
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText(lesson.title, 74, 82);

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(48, 122, 624, 110);
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('THE 1-SECOND RULE', 68, 152);
    ctx.fillStyle = '#1E293B';
    ctx.font = '500 18px Inter, sans-serif';
    wrapText(ctx, lesson.rule, 68, 182, 584, 26);

    let yOffset = 264;
    lesson.sides.forEach(side => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(48, yOffset, 624, 250);
      ctx.strokeStyle = side.color === 'seal' ? '#C84B31' : '#0F766E';
      ctx.lineWidth = 2;
      ctx.strokeRect(48, yOffset, 624, 250);

      ctx.fillStyle = side.color === 'seal' ? '#C84B31' : '#0F766E';
      ctx.font = 'bold 40px "Noto Sans SC", Inter, sans-serif';
      ctx.fillText(side.word, 72, yOffset + 56);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText(side.pinyin + '  ·  ' + side.badge, 175, yOffset + 52);

      ctx.fillStyle = '#1E293B';
      ctx.font = '600 17px Inter, sans-serif';
      ctx.fillText(side.meaning, 72, yOffset + 92);

      let exY = yOffset + 132;
      side.examples.slice(0, 2).forEach(ex => {
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 20px "Noto Sans SC", Inter, sans-serif';
        ctx.fillText('• ' + ex.zh, 72, exY);
        ctx.fillStyle = '#64748B';
        ctx.font = '15px Inter, sans-serif';
        ctx.fillText(`${ex.py} — ${ex.en}`, 90, exY + 22);
        exY += 54;
      });

      yOffset += 274;
    });

    ctx.fillStyle = '#64748B';
    ctx.font = '600 16px Inter, sans-serif';
    ctx.fillText(SITE.watermark || `Mandarin Made Simple  ·  Save & practice on ${SITE.domain}`, 48, 845);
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
    renderLessonGrid();
    renderWorkspace();
  }

  document.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      document.querySelectorAll('.cat-tab').forEach(b => {
        b.className = 'cat-tab rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-stone-400 hover:text-ink';
      });
      btn.className = 'cat-tab rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition';
      renderLessonGrid();
    });
  });

  document.getElementById('searchInput').addEventListener('input', e => {
    state.search = e.target.value;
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
          source: window.location.pathname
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
    state.activeLessonId = LESSONS[0] ? LESSONS[0].id : 'renshi-vs-zhidao';
    state.quizIndex = 0;
    state.videoOpen = false;
    document.getElementById('searchInput').value = '';
    if (window.history && window.history.pushState && window.location.pathname !== '/') {
      window.history.pushState({ lessonId: state.activeLessonId }, '', '/');
    }
    document.title = `${SITE.name} — 1-Minute Real-Life Chinese Fixes`;
    renderAll();
  });

  window.addEventListener('popstate', () => {
    const id = detectInitialLessonId();
    state.activeLessonId = id;
    state.quizIndex = 0;
    state.answeredCurrent = false;
    state.videoOpen = false;
    renderAll();
  });

  renderAll();
})();
