(async () => {
  const M = window.MrElectrique;
  const config = await M.loadConfig();
  const lessons = await M.loadLessons(false);

  M.renderHeader(config, 'home');
  M.renderFooter(config);
  M.renderAllAdSlots(config);

  const params = new URLSearchParams(window.location.search);
  let activeCategory = params.get('cat') || 'all';
  let searchQuery = params.get('q') || '';

  const axesGrid = document.getElementById('axes-grid');
  const filterBar = document.getElementById('filter-bar');
  const lessonsGrid = document.getElementById('lessons-grid');
  const searchInput = document.getElementById('hero-search-input');
  const searchForm = document.getElementById('hero-search-form');
  const statLessons = document.getElementById('stat-lessons');
  const statAxes = document.getElementById('stat-axes');
  const statQuizzes = document.getElementById('stat-quizzes');
  const igHandleEl = document.getElementById('ig-handle-text');
  const igBtnEl = document.getElementById('ig-cta-btn');

  if (statLessons) statLessons.textContent = `${lessons.length}+`;
  if (statAxes) statAxes.textContent = `${(config.categories || []).length}`;
  if (statQuizzes) {
    const totalQ = lessons.reduce((sum, l) => sum + (Array.isArray(l.quiz) ? l.quiz.length : 0), 0);
    statQuizzes.textContent = `${totalQ}+`;
  }
  if (igHandleEl) igHandleEl.textContent = config.instagramHandle || '@mr__electrique';
  if (igBtnEl) igBtnEl.href = config.instagramUrl || '#';

  if (searchInput && searchQuery) searchInput.value = searchQuery;

  function renderAxes() {
    if (!axesGrid) return;
    const cats = config.categories || [];
    axesGrid.innerHTML = cats.map(cat => {
      const count = lessons.filter(l => l.category === cat.id).length;
      return `
        <button type="button" class="axis-card ${activeCategory === cat.id ? 'active' : ''}" data-cat="${M.escapeHtml(cat.id)}">
          <div class="axis-top">
            <span class="axis-icon">${M.getIcon(cat.icon)}</span>
            <span class="axis-count">${M.formatLessonCount(count)}</span>
          </div>
          <h3>${M.escapeHtml(cat.name)}</h3>
          <span class="axis-fr">${M.escapeHtml(cat.nameFr || '')}</span>
          <p>${M.escapeHtml(cat.description || '')}</p>
        </button>
      `;
    }).join('');

    axesGrid.querySelectorAll('.axis-card').forEach(card => {
      card.addEventListener('click', () => {
        activeCategory = card.dataset.cat;
        renderAxes();
        renderFilterChips();
        renderLessons();
        document.getElementById('lessons')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function renderFilterChips() {
    if (!filterBar) return;
    const cats = config.categories || [];
    filterBar.innerHTML = `
      <button type="button" class="chip ${activeCategory === 'all' ? 'active' : ''}" data-cat="all">الكل (${lessons.length})</button>
      ${cats.map(cat => {
        const count = lessons.filter(l => l.category === cat.id).length;
        return `<button type="button" class="chip ${activeCategory === cat.id ? 'active' : ''}" data-cat="${M.escapeHtml(cat.id)}">${M.escapeHtml(cat.name)} (${count})</button>`;
      }).join('')}
    `;
    filterBar.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.cat;
        renderAxes();
        renderFilterChips();
        renderLessons();
      });
    });
  }

  function renderLessons() {
    if (!lessonsGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = lessons.filter(lesson => {
      const matchCat = activeCategory === 'all' || lesson.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const haystack = [
        lesson.title,
        lesson.subtitleFr,
        lesson.excerpt,
        M.getCategoryName(config, lesson.category),
        ...(lesson.terms || []).map(t => `${t.ar} ${t.fr}`)
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });

    if (!filtered.length) {
      lessonsGrid.innerHTML = `
        <div class="empty-state">
          <p style="font-size:1.05rem;font-weight:700;color:var(--text);margin:0 0 6px;">لا توجد دروس مطابقة لبحثك حالياً.</p>
          <p style="margin:0 0 14px;">جرب كلمة مفتاحية أخرى أو اعرض كل المحاور.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="reset-filters-btn">عرض جميع الدروس</button>
        </div>
      `;
      document.getElementById('reset-filters-btn')?.addEventListener('click', () => {
        activeCategory = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        renderAxes();
        renderFilterChips();
        renderLessons();
      });
      return;
    }

    lessonsGrid.innerHTML = filtered.map(lesson => {
      const catName = M.getCategoryName(config, lesson.category);
      const imgSrc = lesson.image || 'assets/images/hero-electricity.jpg';
      const href = `lesson.html?slug=${encodeURIComponent(lesson.slug)}`;
      return `
        <article class="lesson-card">
          <a href="${href}" class="lesson-card-media" aria-label="${M.escapeHtml(lesson.title)}">
            <img src="${M.escapeHtml(imgSrc)}" alt="${M.escapeHtml(lesson.title)}" loading="lazy">
            <span class="lesson-badge">${M.escapeHtml(catName)}</span>
          </a>
          <div class="lesson-card-body">
            <div class="lesson-meta">
              <span class="level-tag">${M.escapeHtml(lesson.level || 'مبتدئ')}</span>
              <span>${M.escapeHtml(lesson.readTime || '5 دقائق')}</span>
              <span>${M.escapeHtml(M.formatDate(lesson.date))}</span>
            </div>
            <h3 class="lesson-card-title">
              <a href="${href}">${M.escapeHtml(lesson.title)}</a>
            </h3>
            ${lesson.subtitleFr ? `<div class="lesson-card-fr">${M.escapeHtml(lesson.subtitleFr)}</div>` : ''}
            <p class="lesson-card-excerpt">${M.escapeHtml(lesson.excerpt || '')}</p>
            <a href="${href}" class="lesson-card-footer">
              <span>اقرأ الدرس والاختبار</span>
              <span>←</span>
            </a>
          </div>
        </article>
      `;
    }).join('');
  }

  if (searchForm) {
    searchForm.addEventListener('submit', e => {
      e.preventDefault();
      searchQuery = searchInput ? searchInput.value : '';
      renderLessons();
      document.getElementById('lessons')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderLessons();
    });
  }

  renderAxes();
  renderFilterChips();
  renderLessons();
})();
