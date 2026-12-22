(async () => {
  const M = window.MrElectrique;
  const GH_STORAGE = 'mr_electrique_gh_creds';

  const PRESET_IMAGES = [
    'assets/images/cover-bases.jpg',
    'assets/images/cover-batiment.jpg',
    'assets/images/cover-industrielle.jpg',
    'assets/images/cover-electronique.jpg',
    'assets/images/cover-mesures.jpg',
    'assets/images/hero-electricity.jpg'
  ];

  let config = await M.loadConfig();
  let lessons = await M.loadLessons(true);
  let editingId = null;
  let editorTerms = [];
  let editorQuiz = [];

  function hasLocalChanges() {
    return Boolean(
      localStorage.getItem(M.STORAGE_KEYS.localLessons) ||
      localStorage.getItem(M.STORAGE_KEYS.localConfig)
    );
  }

  function updateDraftBanner() {
    const b = document.getElementById('draft-banner');
    if (b) b.classList.toggle('show', hasLocalChanges());
  }

  function saveLocalLessons() {
    localStorage.setItem(M.STORAGE_KEYS.localLessons, JSON.stringify(lessons));
    updateDraftBanner();
  }

  function saveLocalConfig() {
    localStorage.setItem(M.STORAGE_KEYS.localConfig, JSON.stringify(config));
    updateDraftBanner();
  }

  // Navigation
  const viewTitles = {
    overview: ['نظرة عامة', 'أضف دروساً جديدة، عدّل الإعلانات، وانشر التغييرات على موقعك بسهولة.'],
    lessons: ['كل الدروس', 'ابحث، عدّل، انشر أو أخفِ الدروس في أي محور.'],
    editor: ['محرر الدروس', 'اكتب الدرس بأزرار ساهلة وشاهد المعاينة مباشرة قبل الحفظ.'],
    settings: ['الإعدادات والإعلانات', 'إدارة هوية Mr Electrique، روابط إنستغرام وأكواد Google AdSense.'],
    publish: ['النشر والحفظ', 'اربط حساب GitHub لنشر التغييرات بضغطة واحدة أو حمّل ملفات JSON.']
  };

  function switchView(name) {
    document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    document.querySelectorAll('.admin-view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    if (viewTitles[name]) {
      document.getElementById('view-title').textContent = viewTitles[name][0];
      document.getElementById('view-subtitle').textContent = viewTitles[name][1];
    }
    history.replaceState(null, '', `#${name}`);
    if (name === 'overview') renderOverview();
    if (name === 'lessons') renderLessonsTable();
    if (name === 'settings') populateSettingsForm();
  }

  document.querySelectorAll('.admin-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.getElementById('top-new-lesson-btn')?.addEventListener('click', () => openEditor(null));
  document.getElementById('top-go-publish-btn')?.addEventListener('click', () => switchView('publish'));
  document.getElementById('banner-publish-btn')?.addEventListener('click', () => switchView('publish'));
  document.getElementById('admin-theme-btn')?.addEventListener('click', () => M.toggleTheme());

  // Populate category selects
  function populateCategorySelects() {
    const cats = config.categories || [];
    const filterSel = document.getElementById('admin-cat-filter');
    const edSel = document.getElementById('ed-cat');
    if (filterSel) {
      filterSel.innerHTML = `<option value="all">كل المحاور</option>` + cats.map(c => `<option value="${M.escapeHtml(c.id)}">${M.escapeHtml(c.name)}</option>`).join('');
    }
    if (edSel) {
      edSel.innerHTML = cats.map(c => `<option value="${M.escapeHtml(c.id)}">${M.escapeHtml(c.name)} (${M.escapeHtml(c.nameFr || '')})</option>`).join('');
    }
  }

  // Overview
  function renderOverview() {
    const published = lessons.filter(l => (l.status || 'published') === 'published').length;
    const drafts = lessons.length - published;
    const totalQ = lessons.reduce((sum, l) => sum + (Array.isArray(l.quiz) ? l.quiz.length : 0), 0);
    const activeSlots = config.ads && config.ads.slots
      ? Object.values(config.ads.slots).filter(v => v && v.trim()).length
      : 0;

    document.getElementById('admin-stats-row').innerHTML = `
      <div class="stat-card"><span>الدروس المنشورة</span><strong>${published}</strong></div>
      <div class="stat-card"><span>المسودات</span><strong>${drafts}</strong></div>
      <div class="stat-card"><span>أسئلة الاختبارات (Quiz)</span><strong>${totalQ}</strong></div>
      <div class="stat-card"><span>أماكن إعلانات مفعّلة</span><strong class="mono" style="display:inline-block;">${activeSlots} / 7</strong></div>
    `;

    const cats = config.categories || [];
    document.getElementById('overview-cats').innerHTML = cats.map(c => {
      const cnt = lessons.filter(l => l.category === c.id).length;
      return `
        <div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:14px;">
          <strong style="display:block;font-size:0.96rem;">${M.escapeHtml(c.name)}</strong>
          <span class="ltr" style="font-size:0.78rem;color:var(--tech);">${M.escapeHtml(c.nameFr || '')}</span>
          <div style="margin-top:8px;font-weight:800;color:var(--accent-ink);">${M.formatLessonCount(cnt)}</div>
        </div>
      `;
    }).join('');
  }

  // Lessons Table
  function renderLessonsTable() {
    const q = (document.getElementById('admin-search').value || '').trim().toLowerCase();
    const catF = document.getElementById('admin-cat-filter').value;
    const statusF = document.getElementById('admin-status-filter').value;

    const filtered = lessons.filter(l => {
      if (catF !== 'all' && l.category !== catF) return false;
      const st = l.status || 'published';
      if (statusF !== 'all' && st !== statusF) return false;
      if (q && !`${l.title} ${l.subtitleFr || ''} ${l.slug}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const tbody = document.getElementById('admin-lessons-tbody');
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:26px;">لا توجد دروس مطابقة.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(l => {
      const st = l.status || 'published';
      return `
        <tr>
          <td>
            <strong style="display:block;">${M.escapeHtml(l.title)}</strong>
            <span class="mono" style="font-size:0.76rem;color:var(--text-muted);">${M.escapeHtml(l.slug)}</span>
          </td>
          <td>${M.escapeHtml(M.getCategoryName(config, l.category))}</td>
          <td>${M.escapeHtml(l.level || 'مبتدئ')}</td>
          <td><span class="status-pill ${st === 'published' ? 'status-published' : 'status-draft'}">${st === 'published' ? 'منشور' : 'مسودة'}</span></td>
          <td style="white-space:nowrap;">${M.escapeHtml(l.date || '')}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-edit="${M.escapeHtml(l.id)}">تعديل</button>
              <button type="button" class="btn btn-secondary btn-sm" data-toggle="${M.escapeHtml(l.id)}">${st === 'published' ? 'إخفاء' : 'نشر'}</button>
              <a class="btn btn-ghost btn-sm" href="../lesson.html?slug=${encodeURIComponent(l.slug)}&preview=1" target="_blank">عرض</a>
              <button type="button" class="btn btn-ghost btn-sm" data-del="${M.escapeHtml(l.id)}" style="color:var(--danger);">حذف</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEditor(b.dataset.edit)));
    tbody.querySelectorAll('[data-toggle]').forEach(b => {
      b.addEventListener('click', () => {
        const item = lessons.find(x => x.id === b.dataset.toggle);
        if (!item) return;
        item.status = (item.status || 'published') === 'published' ? 'draft' : 'published';
        saveLocalLessons();
        renderLessonsTable();
        M.showToast(item.status === 'published' ? 'تم تحويل الدرس إلى منشور.' : 'تم تحويل الدرس إلى مسودة.');
      });
    });
    tbody.querySelectorAll('[data-del]').forEach(b => {
      b.addEventListener('click', () => {
        if (!confirm('هل تريد حذف هذا الدرس نهائياً؟')) return;
        lessons = lessons.filter(x => x.id !== b.dataset.del);
        saveLocalLessons();
        renderLessonsTable();
        M.showToast('تم حذف الدرس.');
      });
    });
  }

  document.getElementById('admin-search')?.addEventListener('input', renderLessonsTable);
  document.getElementById('admin-cat-filter')?.addEventListener('change', renderLessonsTable);
  document.getElementById('admin-status-filter')?.addEventListener('change', renderLessonsTable);

  // Editor Helpers
  const edTitle = document.getElementById('ed-title');
  const edSubfr = document.getElementById('ed-subfr');
  const edSlug = document.getElementById('ed-slug');
  const edCat = document.getElementById('ed-cat');
  const edLevel = document.getElementById('ed-level');
  const edReadtime = document.getElementById('ed-readtime');
  const edDate = document.getElementById('ed-date');
  const edStatus = document.getElementById('ed-status');
  const edYoutube = document.getElementById('ed-youtube');
  const edImage = document.getElementById('ed-image');
  const edExcerpt = document.getElementById('ed-excerpt');
  const edContent = document.getElementById('ed-content');
  const edPreview = document.getElementById('ed-preview');

  function renderImagePresets() {
    const root = document.getElementById('image-presets');
    if (!root) return;
    root.innerHTML = PRESET_IMAGES.map(path => `
      <button type="button" class="preset-thumb ${edImage.value === path ? 'active' : ''}" data-path="${path}" title="${path}">
        <img src="../${path}" alt="صورة جاهزة">
      </button>
    `).join('');
    root.querySelectorAll('.preset-thumb').forEach(btn => {
      btn.addEventListener('click', () => {
        edImage.value = btn.dataset.path;
        renderImagePresets();
      });
    });
  }

  function updateEditorPreview() {
    edPreview.innerHTML = M.renderMarkdown(edContent.value || '');
  }

  edContent?.addEventListener('input', updateEditorPreview);
  edImage?.addEventListener('input', renderImagePresets);

  // Slug auto-generator when creating new lesson
  edSubfr?.addEventListener('input', () => {
    if (editingId) return;
    if (edSubfr.value.trim()) {
      edSlug.value = edSubfr.value
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
  });

  // Editor Toolbar
  const SNIPPETS = {
    h2: '\n## عنوان القسم الرئيسي\n',
    h3: '\n### عنوان فرعي\n',
    bold: '**نص عريض**',
    code: '`Tension (U)`',
    list: '\n- العنصر الأول\n- العنصر الثاني\n- العنصر الثالث\n',
    formula: '\n:::formula\nU = R × I\nP = U × I\n:::\n',
    tip: '\n:::tip\nاكتب معلومة أو نصيحة مفيدة للطلبة هنا.\n:::\n',
    warning: '\n:::warning\nاقطع التيار الكهربائي دائماً وتحقق من غياب التوتر قبل العمل!\n:::\n',
    table: '\n| المقدار | الرمز | الوحدة |\n|---|---|---|\n| Tension | U | V |\n| Courant | I | A |\n',
    link: '[الحاسبات التفاعلية](tools.html)',
    img: '\n![وصف الصورة](assets/images/cover-bases.jpg)\n'
  };

  document.getElementById('editor-toolbar')?.querySelectorAll('[data-insert]').forEach(btn => {
    btn.addEventListener('click', () => {
      const snip = SNIPPETS[btn.dataset.insert] || '';
      const start = edContent.selectionStart || edContent.value.length;
      const end = edContent.selectionEnd || edContent.value.length;
      edContent.value = edContent.value.slice(0, start) + snip + edContent.value.slice(end);
      edContent.focus();
      updateEditorPreview();
    });
  });

  // Terms Repeater
  function renderTermsRepeater() {
    const root = document.getElementById('terms-repeater');
    if (!editorTerms.length) {
      root.innerHTML = '<p style="margin:0;color:var(--text-muted);font-size:0.88rem;">لا توجد مصطلحات بعد. اضغط "+ إضافة مصطلح".</p>';
      return;
    }
    root.innerHTML = editorTerms.map((t, idx) => `
      <div class="term-editor-row" data-tidx="${idx}">
        <input type="text" data-tf="ar" value="${M.escapeHtml(t.ar || '')}" placeholder="المصطلح بالعربية">
        <input type="text" data-tf="fr" class="ltr" value="${M.escapeHtml(t.fr || '')}" placeholder="Terme français">
        <input type="text" data-tf="unit" class="ltr" value="${M.escapeHtml(t.unit || '')}" placeholder="الوحدة (V, A, Ω...)">
        <button type="button" class="icon-btn" data-tdel="${idx}" style="width:36px;height:36px;color:var(--danger);">×</button>
      </div>
    `).join('');

    root.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.closest('.term-editor-row').dataset.tidx);
        editorTerms[idx][inp.dataset.tf] = inp.value;
      });
    });
    root.querySelectorAll('[data-tdel]').forEach(btn => {
      btn.addEventListener('click', () => {
        editorTerms.splice(Number(btn.dataset.tdel), 1);
        renderTermsRepeater();
      });
    });
  }

  document.getElementById('add-term-btn')?.addEventListener('click', () => {
    editorTerms.push({ ar: '', fr: '', unit: '' });
    renderTermsRepeater();
  });

  // Quiz Repeater
  function renderQuizRepeater() {
    const root = document.getElementById('quiz-repeater');
    if (!editorQuiz.length) {
      root.innerHTML = '<p style="margin:0;color:var(--text-muted);font-size:0.88rem;">لا توجد أسئلة بعد. اضغط "+ إضافة سؤال" لإضافة اختبار تفاعلي للدرس.</p>';
      return;
    }
    root.innerHTML = editorQuiz.map((q, qi) => `
      <div class="quiz-editor-card" data-qidx="${qi}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong>سؤال ${qi + 1}</strong>
          <button type="button" class="btn btn-ghost btn-sm" data-qdel="${qi}" style="color:var(--danger);">حذف السؤال</button>
        </div>
        <div class="field">
          <input type="text" data-qf="question" value="${M.escapeHtml(q.question || '')}" placeholder="نص السؤال...">
        </div>
        <div class="quiz-editor-opts">
          ${[0, 1, 2, 3].map(oi => `
            <div style="display:flex;align-items:center;gap:6px;">
              <input type="radio" name="correct-${qi}" value="${oi}" ${Number(q.correctIndex) === oi ? 'checked' : ''} data-qcorrect="${oi}" title="الإجابة الصحيحة">
              <input type="text" data-qopt="${oi}" value="${M.escapeHtml((q.options && q.options[oi]) || '')}" placeholder="الخيار ${oi + 1}" style="flex:1;padding:8px 10px;border-radius:6px;border:1px solid var(--border-strong);background:var(--surface);">
            </div>
          `).join('')}
        </div>
        <div class="field">
          <input type="text" data-qf="explanation" value="${M.escapeHtml(q.explanation || '')}" placeholder="تفسير الإجابة الصحيحة (يظهر للطالب بعد الحل)">
        </div>
      </div>
    `).join('');

    root.querySelectorAll('[data-qf]').forEach(inp => {
      inp.addEventListener('input', () => {
        const qi = Number(inp.closest('.quiz-editor-card').dataset.qidx);
        editorQuiz[qi][inp.dataset.qf] = inp.value;
      });
    });
    root.querySelectorAll('[data-qopt]').forEach(inp => {
      inp.addEventListener('input', () => {
        const qi = Number(inp.closest('.quiz-editor-card').dataset.qidx);
        const oi = Number(inp.dataset.qopt);
        if (!Array.isArray(editorQuiz[qi].options)) editorQuiz[qi].options = ['', '', '', ''];
        editorQuiz[qi].options[oi] = inp.value;
      });
    });
    root.querySelectorAll('[data-qcorrect]').forEach(r => {
      r.addEventListener('change', () => {
        const qi = Number(r.closest('.quiz-editor-card').dataset.qidx);
        editorQuiz[qi].correctIndex = Number(r.dataset.qcorrect);
      });
    });
    root.querySelectorAll('[data-qdel]').forEach(b => {
      b.addEventListener('click', () => {
        editorQuiz.splice(Number(b.dataset.qdel), 1);
        renderQuizRepeater();
      });
    });
  }

  document.getElementById('add-quiz-btn')?.addEventListener('click', () => {
    editorQuiz.push({ question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' });
    renderQuizRepeater();
  });

  function openEditor(id) {
    editingId = id;
    const heading = document.getElementById('editor-heading');
    if (id) {
      const l = lessons.find(x => x.id === id);
      if (!l) return;
      heading.textContent = `تعديل الدرس: ${l.title}`;
      edTitle.value = l.title || '';
      edSubfr.value = l.subtitleFr || '';
      edSlug.value = l.slug || '';
      edCat.value = l.category || (config.categories[0]?.id || 'bases');
      edLevel.value = l.level || 'مبتدئ';
      edReadtime.value = l.readTime || '5 دقائق';
      edDate.value = l.date || new Date().toISOString().slice(0, 10);
      edStatus.value = l.status || 'published';
      edYoutube.value = l.youtubeUrl || '';
      edImage.value = l.image || PRESET_IMAGES[0];
      edExcerpt.value = l.excerpt || '';
      edContent.value = l.content || '';
      editorTerms = JSON.parse(JSON.stringify(l.terms || []));
      editorQuiz = JSON.parse(JSON.stringify(l.quiz || []));
    } else {
      heading.textContent = 'إضافة درس جديد';
      edTitle.value = '';
      edSubfr.value = '';
      edSlug.value = `lesson-${Date.now().toString().slice(-5)}`;
      edCat.value = config.categories[0]?.id || 'bases';
      edLevel.value = 'مبتدئ';
      edReadtime.value = '5 دقائق';
      edDate.value = new Date().toISOString().slice(0, 10);
      edStatus.value = 'published';
      edYoutube.value = '';
      edImage.value = PRESET_IMAGES[0];
      edExcerpt.value = '';
      edContent.value = '## مقدمة الدرس\nاكتب شرحك الواضح هنا...\n\n:::formula\nU = R × I\n:::\n\n:::tip\nنصيحة سريعة للمتعلمين.\n:::\n';
      editorTerms = [{ ar: '', fr: '', unit: '' }];
      editorQuiz = [];
    }
    renderImagePresets();
    renderTermsRepeater();
    renderQuizRepeater();
    updateEditorPreview();
    switchView('editor');
  }

  document.getElementById('editor-cancel-btn')?.addEventListener('click', () => switchView('lessons'));

  document.getElementById('editor-preview-page-btn')?.addEventListener('click', () => {
    const slug = edSlug.value.trim();
    if (!slug) {
      M.showToast('احفظ الدرس أولاً قبل المعاينة.');
      return;
    }
    window.open(`../lesson.html?slug=${encodeURIComponent(slug)}&preview=1`, '_blank');
  });

  document.getElementById('lesson-editor-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const slug = edSlug.value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || `lesson-${Date.now()}`;
    const cleanTerms = editorTerms.filter(t => (t.ar || '').trim() || (t.fr || '').trim());
    const cleanQuiz = editorQuiz.filter(q => (q.question || '').trim() && (q.options || []).filter(o => o.trim()).length >= 2);

    const payload = {
      id: editingId || `lesson-${Date.now()}`,
      slug,
      title: edTitle.value.trim(),
      subtitleFr: edSubfr.value.trim(),
      category: edCat.value,
      level: edLevel.value,
      readTime: edReadtime.value.trim() || '5 دقائق',
      date: edDate.value || new Date().toISOString().slice(0, 10),
      featured: false,
      status: edStatus.value,
      image: edImage.value.trim() || PRESET_IMAGES[0],
      youtubeUrl: edYoutube.value.trim(),
      excerpt: edExcerpt.value.trim(),
      terms: cleanTerms,
      content: edContent.value,
      quiz: cleanQuiz
    };

    if (editingId) {
      const idx = lessons.findIndex(x => x.id === editingId);
      if (idx >= 0) lessons[idx] = { ...lessons[idx], ...payload };
    } else {
      lessons.unshift(payload);
    }

    saveLocalLessons();
    editingId = payload.id;
    M.showToast('تم حفظ الدرس محلياً! يمكنك المعاينة أو النشر من قسم "النشر والحفظ".');
    renderOverview();
    switchView('lessons');
  });

  // Upload image directly to GitHub
  document.getElementById('ed-image-upload')?.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const creds = getGhCreds();
    if (!creds.repo || !creds.token) {
      M.showToast('اربط مستودع GitHub أولاً في قسم "النشر والحفظ" لرفع الصور مباشرة.');
      e.target.value = '';
      return;
    }
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const path = `assets/uploads/${safeName}`;
    try {
      const b64 = await fileToBase64(file);
      await githubPutFile(creds, path, b64, `Upload image ${safeName}`, true);
      edImage.value = path;
      M.showToast('تم رفع الصورة إلى GitHub بنجاح!');
    } catch (err) {
      M.showToast(`تعذر رفع الصورة: ${err.message}`);
    }
    e.target.value = '';
  });

  // Settings & Ads
  function populateSettingsForm() {
    document.getElementById('set-name').value = config.siteName || 'Mr Electrique';
    document.getElementById('set-ig-handle').value = config.instagramHandle || '';
    document.getElementById('set-ig-url').value = config.instagramUrl || '';
    document.getElementById('set-email').value = config.email || '';
    document.getElementById('set-currency').value = config.currencyLabel || 'DH';
    document.getElementById('set-kwh').value = config.defaultKwhPrice || 1.25;
    document.getElementById('set-desc').value = config.siteDescription || '';

    const ann = config.announcement || {};
    document.getElementById('set-ann-enabled').checked = Boolean(ann.enabled);
    document.getElementById('set-ann-text').value = ann.text || '';
    document.getElementById('set-ann-link').value = ann.link || '';

    const ads = config.ads || {};
    const slots = ads.slots || {};
    document.getElementById('ads-enabled').checked = ads.enabled !== false;
    document.getElementById('ads-placeholders').checked = ads.showPlaceholders !== false;
    document.getElementById('ads-pub-id').value = ads.publisherId || '';
    document.getElementById('ads-auto-script').value = ads.autoAdsScript || '';
    ['header', 'inFeed', 'articleTop', 'articleMid', 'articleBottom', 'sidebar', 'tools'].forEach(k => {
      const el = document.getElementById(`slot-${k}`);
      if (el) el.value = slots[k] || '';
    });
  }

  document.getElementById('settings-form')?.addEventListener('submit', e => {
    e.preventDefault();
    config = {
      ...config,
      siteName: document.getElementById('set-name').value.trim() || 'Mr Electrique',
      instagramHandle: document.getElementById('set-ig-handle').value.trim(),
      instagramUrl: document.getElementById('set-ig-url').value.trim(),
      email: document.getElementById('set-email').value.trim(),
      currencyLabel: document.getElementById('set-currency').value.trim() || 'DH',
      defaultKwhPrice: parseFloat(document.getElementById('set-kwh').value) || 1.25,
      siteDescription: document.getElementById('set-desc').value.trim(),
      announcement: {
        enabled: document.getElementById('set-ann-enabled').checked,
        text: document.getElementById('set-ann-text').value.trim(),
        link: document.getElementById('set-ann-link').value.trim()
      },
      ads: {
        enabled: document.getElementById('ads-enabled').checked,
        showPlaceholders: document.getElementById('ads-placeholders').checked,
        publisherId: document.getElementById('ads-pub-id').value.trim(),
        autoAdsScript: document.getElementById('ads-auto-script').value.trim(),
        slots: {
          header: document.getElementById('slot-header').value,
          inFeed: document.getElementById('slot-inFeed').value,
          articleTop: document.getElementById('slot-articleTop').value,
          articleMid: document.getElementById('slot-articleMid').value,
          articleBottom: document.getElementById('slot-articleBottom').value,
          sidebar: document.getElementById('slot-sidebar').value,
          tools: document.getElementById('slot-tools').value
        }
      }
    };
    saveLocalConfig();
    M.showToast('تم حفظ الإعدادات والإعلانات! اضغط نشر في قسم "النشر والحفظ" لتطبيقها للجميع.');
  });

  // GitHub Publishing
  function getGhCreds() {
    try {
      return JSON.parse(localStorage.getItem(GH_STORAGE) || '{}');
    } catch (e) {
      return {};
    }
  }

  function populateGhCreds() {
    const c = getGhCreds();
    document.getElementById('gh-repo').value = c.repo || '';
    document.getElementById('gh-branch').value = c.branch || 'main';
    document.getElementById('gh-token').value = c.token || '';
  }

  function logPublish(msg) {
    const log = document.getElementById('publish-log');
    if (!log) return;
    log.classList.add('show');
    log.textContent += `[${new Date().toLocaleTimeString('en-GB')}] ${msg}\n`;
    log.scrollTop = log.scrollHeight;
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach(b => binary += String.fromCharCode(b));
    return btoa(binary);
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function githubPutFile(creds, path, contentOrBase64, message, isAlreadyBase64 = false) {
    const url = `https://api.github.com/repos/${creds.repo}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${creds.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };

    let sha = undefined;
    const getRes = await fetch(`${url}?ref=${encodeURIComponent(creds.branch || 'main')}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    const body = {
      message,
      content: isAlreadyBase64 ? contentOrBase64 : utf8ToBase64(contentOrBase64),
      branch: creds.branch || 'main'
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`HTTP ${putRes.status}: ${errText.slice(0, 180)}`);
    }
    return putRes.json();
  }

  document.getElementById('gh-save-creds-btn')?.addEventListener('click', () => {
    const creds = {
      repo: document.getElementById('gh-repo').value.trim(),
      branch: document.getElementById('gh-branch').value.trim() || 'main',
      token: document.getElementById('gh-token').value.trim()
    };
    localStorage.setItem(GH_STORAGE, JSON.stringify(creds));
    M.showToast('تم حفظ إعدادات GitHub محلياً في متصفحك.');
  });

  document.getElementById('gh-test-btn')?.addEventListener('click', async () => {
    const creds = {
      repo: document.getElementById('gh-repo').value.trim(),
      branch: document.getElementById('gh-branch').value.trim() || 'main',
      token: document.getElementById('gh-token').value.trim()
    };
    if (!creds.repo || !creds.token) {
      M.showToast('أدخل اسم المستودع والتوكن أولاً.');
      return;
    }
    logPublish(`Testing access to ${creds.repo}...`);
    try {
      const res = await fetch(`https://api.github.com/repos/${creds.repo}`, {
        headers: { Authorization: `Bearer ${creds.token}`, Accept: 'application/vnd.github+json' }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      logPublish(`Connected OK! Default branch: ${data.default_branch}`);
      M.showToast('الاتصال بـ GitHub ناجح!');
    } catch (err) {
      logPublish(`Connection failed: ${err.message}`);
      M.showToast('فشل الاتصال بـ GitHub — تأكد من التوكن واسم المستودع.');
    }
  });

  document.getElementById('gh-publish-btn')?.addEventListener('click', async () => {
    const creds = {
      repo: document.getElementById('gh-repo').value.trim(),
      branch: document.getElementById('gh-branch').value.trim() || 'main',
      token: document.getElementById('gh-token').value.trim()
    };
    if (!creds.repo || !creds.token) {
      M.showToast('أدخل بيانات GitHub أولاً.');
      return;
    }
    localStorage.setItem(GH_STORAGE, JSON.stringify(creds));
    logPublish('Publishing data/lessons.json ...');
    try {
      await githubPutFile(
        creds,
        'data/lessons.json',
        JSON.stringify({ lessons }, null, 2),
        'Update lessons via Mr Electrique Admin'
      );
      logPublish('data/lessons.json updated successfully.');

      logPublish('Publishing data/config.json ...');
      await githubPutFile(
        creds,
        'data/config.json',
        JSON.stringify(config, null, 2),
        'Update site config and ads via Mr Electrique Admin'
      );
      logPublish('data/config.json updated successfully. Site will redeploy automatically!');
      localStorage.removeItem(M.STORAGE_KEYS.localLessons);
      localStorage.removeItem(M.STORAGE_KEYS.localConfig);
      updateDraftBanner();
      M.showToast('تم النشر على GitHub بنجاح! سيتحدث الموقع خلال ثوانٍ.');
    } catch (err) {
      logPublish(`Publish error: ${err.message}`);
      M.showToast('حدث خطأ أثناء النشر — راجع السجل.');
    }
  });

  // Export / Import JSON
  function downloadJson(filename, dataObj) {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById('export-lessons-btn')?.addEventListener('click', () => {
    downloadJson('lessons.json', { lessons });
    M.showToast('تم تحميل ملف lessons.json');
  });

  document.getElementById('export-config-btn')?.addEventListener('click', () => {
    downloadJson('config.json', config);
    M.showToast('تم تحميل ملف config.json');
  });

  document.getElementById('import-lessons-input')?.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.lessons;
      if (!Array.isArray(list)) throw new Error('تنسيق JSON غير صالح');
      lessons = list;
      saveLocalLessons();
      renderOverview();
      renderLessonsTable();
      M.showToast(`تم استيراد ${lessons.length} درس بنجاح!`);
    } catch (err) {
      M.showToast(`تعذر الاستيراد: ${err.message}`);
    }
    e.target.value = '';
  });

  document.getElementById('reset-local-btn')?.addEventListener('click', async () => {
    if (!confirm('سيتم مسح التعديلات المحلية غير المنشورة والرجوع للنسخة الأصلية. متابعة؟')) return;
    localStorage.removeItem(M.STORAGE_KEYS.localLessons);
    localStorage.removeItem(M.STORAGE_KEYS.localConfig);
    config = await M.loadConfig();
    lessons = await M.loadLessons(true);
    updateDraftBanner();
    renderOverview();
    renderLessonsTable();
    populateSettingsForm();
    M.showToast('تم الرجوع للنسخة الأصلية.');
  });

  // Init
  populateCategorySelects();
  populateGhCreds();
  updateDraftBanner();

  const startHash = window.location.hash.replace('#', '');
  if (['overview', 'lessons', 'editor', 'settings', 'publish'].includes(startHash)) {
    switchView(startHash);
  } else {
    renderOverview();
  }
})();
