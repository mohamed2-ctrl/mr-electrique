(async () => {
  const M = window.MrElectrique;
  const config = await M.loadConfig();
  const allLessons = await M.loadLessons(false);

  M.renderHeader(config, 'lessons');
  M.renderFooter(config);

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  const root = document.getElementById('lesson-root');

  let lesson = allLessons.find(l => l.slug === slug);
  if (!lesson && params.get('preview') === '1') {
    const draftAll = await M.loadLessons(true);
    lesson = draftAll.find(l => l.slug === slug);
  }

  if (!lesson) {
    root.innerHTML = `
      <div class="container" style="padding:56px 20px;">
        <div class="empty-state">
          <h1 style="margin:0 0 10px;color:var(--text);">الدرس غير موجود</h1>
          <p style="margin:0 0 18px;">ربما تم نقل الدرس أو تعديل الرابط.</p>
          <a href="index.html" class="btn btn-primary">العودة إلى الرئيسية</a>
        </div>
      </div>
    `;
    return;
  }

  const catName = M.getCategoryName(config, lesson.category);
  const canonicalTitle = `${lesson.title} | ${config.siteName}`;
  document.title = canonicalTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && lesson.excerpt) metaDesc.setAttribute('content', lesson.excerpt);

  // Inject Article JSON-LD schema for SEO
  const ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: lesson.title,
    description: lesson.excerpt,
    datePublished: lesson.date,
    author: { '@type': 'Organization', name: config.siteName },
    publisher: { '@type': 'Organization', name: config.siteName }
  });
  document.head.appendChild(ld);

  // Split markdown roughly at middle H2 to insert mid-article ad naturally
  const fullHtml = M.renderMarkdown(lesson.content || '');
  const h2Parts = fullHtml.split('<h2>');
  let bodyWithMidAd = fullHtml;
  if (h2Parts.length >= 3) {
    const midIdx = Math.ceil(h2Parts.length / 2);
    const firstHalf = h2Parts.slice(0, midIdx).join('<h2>');
    const secondHalf = h2Parts.slice(midIdx).join('<h2>');
    bodyWithMidAd = `${firstHalf}<div class="ad-slot-wrapper" data-ad-slot="articleMid"></div><h2>${secondHalf}`;
  }

  const embedUrl = M.getYouTubeEmbedUrl(lesson.youtubeUrl);
  const terms = Array.isArray(lesson.terms) ? lesson.terms : [];
  const quiz = Array.isArray(lesson.quiz) ? lesson.quiz : [];
  const related = allLessons.filter(l => l.slug !== lesson.slug).sort((a, b) => (a.category === lesson.category ? -1 : 1) - (b.category === lesson.category ? -1 : 1)).slice(0, 4);
  const pageUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(`${lesson.title} — ${config.siteName}`);

  root.innerHTML = `
    <div class="container">
      <div class="lesson-layout">
        <div>
          <nav class="breadcrumb" aria-label="مسار التنقل">
            <a href="index.html">الرئيسية</a>
            <span>/</span>
            <a href="index.html?cat=${encodeURIComponent(lesson.category)}#lessons">${M.escapeHtml(catName)}</a>
            <span>/</span>
            <span>${M.escapeHtml(lesson.title)}</span>
          </nav>

          <article class="article-card">
            <div class="article-cover">
              <img src="${M.escapeHtml(lesson.image || 'assets/images/hero-electricity.jpg')}" alt="${M.escapeHtml(lesson.title)}">
            </div>

            <header class="article-header">
              <span class="cat-pill">${M.escapeHtml(catName)}</span>
              <h1>${M.escapeHtml(lesson.title)}</h1>
              ${lesson.subtitleFr ? `<div class="article-subfr">${M.escapeHtml(lesson.subtitleFr)}</div>` : ''}
              <div class="article-meta">
                <span>المستوى: <strong>${M.escapeHtml(lesson.level || 'مبتدئ')}</strong></span>
                <span>•</span>
                <span>مدة القراءة: <strong>${M.escapeHtml(lesson.readTime || '5 دقائق')}</strong></span>
                <span>•</span>
                <span>${M.escapeHtml(M.formatDate(lesson.date))}</span>
              </div>
            </header>

            <div style="padding:0 32px;">
              <div class="ad-slot-wrapper" data-ad-slot="articleTop"></div>
            </div>

            ${terms.length ? `
              <section class="glossary-box" aria-label="مصطلحات الدرس">
                <h3>مصطلحات تقنية مهمة (عربي ↔ فرنسي)</h3>
                <div class="glossary-grid">
                  ${terms.map(t => `
                    <div class="term-item">
                      <span class="term-ar">${M.escapeHtml(t.ar)}</span>
                      <span class="term-fr">${M.escapeHtml(t.fr)}</span>
                      ${t.unit ? `<span class="term-unit">${M.escapeHtml(t.unit)}</span>` : ''}
                    </div>
                  `).join('')}
                </div>
              </section>
            ` : ''}

            ${embedUrl ? `
              <div class="video-wrap">
                <iframe src="${M.escapeHtml(embedUrl)}" title="${M.escapeHtml(lesson.title)}" allowfullscreen loading="lazy"></iframe>
              </div>
            ` : ''}

            <div class="article-body">
              ${bodyWithMidAd}
              <div class="ad-slot-wrapper" data-ad-slot="articleBottom"></div>
            </div>

            <div class="share-bar">
              <span style="font-weight:700;font-size:0.9rem;">شارك الدرس مع أصدقائك:</span>
              <div class="share-buttons">
                <a class="btn btn-secondary btn-sm" href="https://wa.me/?text=${shareText}%20${pageUrl}" target="_blank" rel="noopener noreferrer">واتساب</a>
                <a class="btn btn-secondary btn-sm" href="https://www.facebook.com/sharer/sharer.php?u=${pageUrl}" target="_blank" rel="noopener noreferrer">فيسبوك</a>
                <button type="button" class="btn btn-primary btn-sm" id="copy-link-btn">نسخ الرابط</button>
              </div>
            </div>
          </article>

          ${quiz.length ? `
            <section class="quiz-card" id="quiz-section">
              <h2>اختبر فهمك (Quiz تفاعلي)</h2>
              <p class="quiz-sub">أجب عن الأسئلة التالية للتأكد من استيعابك لمحاور الدرس.</p>
              <div id="quiz-container"></div>
              <div id="quiz-score-box"></div>
            </section>
          ` : ''}
        </div>

        <aside class="article-sidebar">
          <div class="sidebar-card">
            <h3>أدوات تساعدك في هذا الدرس</h3>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <a href="tools.html#ohm" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">حاسبة قانون أوم والقدرة</a>
              <a href="tools.html#cable" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">حاسبة مقطع الكابل والـ Disjoncteur</a>
              <a href="tools.html#bill" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">حاسبة استهلاك الكهرباء</a>
              <a href="tools.html#resistor" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">حاسبة ألوان المقاومة</a>
            </div>
          </div>

          <div class="ad-slot-wrapper" style="margin:0;" data-ad-slot="sidebar" data-ad-size="tall"></div>

          <div class="sidebar-card">
            <h3>دروس مقترحة</h3>
            <div class="mini-lesson-list">
              ${related.map(r => `
                <a href="lesson.html?slug=${encodeURIComponent(r.slug)}" class="mini-lesson-item">
                  <img src="${M.escapeHtml(r.image || 'assets/images/hero-electricity.jpg')}" alt="${M.escapeHtml(r.title)}" loading="lazy">
                  <span>${M.escapeHtml(r.title)}</span>
                </a>
              `).join('')}
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  M.renderAllAdSlots(config);

  document.getElementById('copy-link-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      M.showToast('تم نسخ رابط الدرس بنجاح!');
    } catch (e) {
      M.showToast('انسخ الرابط من شريط العنوان أعلى المتصفح.');
    }
  });

  // Render interactive quiz
  if (quiz.length) {
    const container = document.getElementById('quiz-container');
    const scoreBox = document.getElementById('quiz-score-box');
    const answers = {};

    function updateScore() {
      const answeredCount = Object.keys(answers).length;
      if (answeredCount < quiz.length) {
        scoreBox.innerHTML = '';
        return;
      }
      const correctCount = quiz.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0);
      const msg = correctCount === quiz.length ? 'ممتاز! فهم كامل للدرس' : correctCount >= Math.ceil(quiz.length / 2) ? 'جيد جداً! واصل التعلم' : 'أعد مراجعة الدرس وجرب مرة أخرى';
      scoreBox.innerHTML = `
        <div class="quiz-score">
          <span>النتيجة: <span class="mono">${correctCount} / ${quiz.length}</span> — ${msg}</span>
          <button type="button" class="btn btn-secondary btn-sm" id="retry-quiz-btn">إعادة الاختبار</button>
        </div>
      `;
      document.getElementById('retry-quiz-btn')?.addEventListener('click', () => {
        Object.keys(answers).forEach(k => delete answers[k]);
        renderQuiz();
      });
    }

    function renderQuiz() {
      container.innerHTML = quiz.map((q, qi) => `
        <div class="quiz-question" data-q="${qi}">
          <div class="quiz-q-title">${qi + 1}. ${M.escapeHtml(q.question)}</div>
          <div class="quiz-options">
            ${q.options.map((opt, oi) => `<button type="button" class="quiz-opt" data-q="${qi}" data-o="${oi}">${M.isLtrText(opt) ? `<span class="mono" style="font-weight:700;">${M.escapeHtml(opt)}</span>` : M.escapeHtml(opt)}</button>`).join('')}
          </div>
          <div class="quiz-feedback" id="qf-${qi}" style="display:none;"></div>
        </div>
      `).join('');

      container.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          const qi = Number(btn.dataset.q);
          const oi = Number(btn.dataset.o);
          if (answers[qi] !== undefined) return;
          answers[qi] = oi;
          const q = quiz[qi];
          const group = container.querySelectorAll(`.quiz-opt[data-q="${qi}"]`);
          group.forEach(b => {
            b.disabled = true;
            const idx = Number(b.dataset.o);
            if (idx === q.correctIndex) b.classList.add('correct');
            else if (idx === oi) b.classList.add('wrong');
          });
          const fb = document.getElementById(`qf-${qi}`);
          if (fb) {
            fb.style.display = 'block';
            fb.textContent = (oi === q.correctIndex ? 'إجابة صحيحة! ' : 'إجابة غير صحيحة. ') + (q.explanation || '');
          }
          updateScore();
        });
      });
      updateScore();
    }

    renderQuiz();
  }
})();
