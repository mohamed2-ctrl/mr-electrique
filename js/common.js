(() => {
  const STORAGE_KEYS = {
    theme: 'mr_electrique_theme',
    localLessons: 'mr_electrique_draft_lessons',
    localConfig: 'mr_electrique_draft_config'
  };

  const ICONS = {
    bolt: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
    factory: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M4 20V8l5 3V8l5 3V4h6v16"/><path d="M10 16h2M15 16h2"/></svg>',
    cpu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    gauge: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
    book: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    instagram: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg>'
  };

  function getIcon(name) {
    return ICONS[name] || ICONS.bolt;
  }

  function formatLessonCount(n) {
    const count = Number(n) || 0;
    if (count === 0) return 'لا توجد دروس';
    if (count === 1) return 'درس واحد';
    if (count === 2) return 'درسان';
    if (count <= 10) return `${count} دروس`;
    return `${count} درساً`;
  }

  function isLtrText(str) {
    const s = String(str || '').trim();
    if (!s) return false;
    return !/[\u0600-\u06FF]/.test(s) && /[A-Za-z0-9Ω⎓~]/.test(s);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getBasePath() {
    const path = window.location.pathname;
    if (path.includes('/admin/')) return '../';
    return '';
  }

  function isDraftMode() {
    const isAdmin = window.location.pathname.includes('/admin/');
    const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    return isAdmin || isPreview;
  }

  async function loadConfig() {
    const base = getBasePath();
    let cfg = null;
    try {
      const res = await fetch(`${base}data/config.json?v=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) cfg = await res.json();
    } catch (e) {
      console.warn('Could not load config.json', e);
    }
    if (isDraftMode()) {
      try {
        const local = localStorage.getItem(STORAGE_KEYS.localConfig);
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed && typeof parsed === 'object') cfg = parsed;
        }
      } catch (e) {}
    }
    return cfg || {
      siteName: 'Mr Electrique',
      siteTagline: 'دروس الكهرباء ببساطة',
      instagramHandle: '@mr__electrique',
      instagramUrl: 'https://www.instagram.com/mr__electrique',
      email: 'contact@mrelectrique.com',
      currencyLabel: 'DH',
      defaultKwhPrice: 1.25,
      announcement: { enabled: false, text: '', link: '' },
      ads: { enabled: true, showPlaceholders: false, publisherId: '', slots: {} },
      categories: []
    };
  }

  async function loadLessons(includeDrafts = false) {
    const base = getBasePath();
    let lessons = [];
    try {
      const res = await fetch(`${base}data/lessons.json?v=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        lessons = Array.isArray(data.lessons) ? data.lessons : [];
      }
    } catch (e) {
      console.warn('Could not load lessons.json', e);
    }
    if (isDraftMode()) {
      try {
        const local = localStorage.getItem(STORAGE_KEYS.localLessons);
        if (local) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed)) lessons = parsed;
        }
      } catch (e) {}
    }
    if (!includeDrafts) {
      lessons = lessons.filter(l => (l.status || 'published') === 'published');
    }
    return lessons.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const preferred = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const theme = saved || preferred;
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.innerHTML = next === 'dark' ? ICONS.sun : ICONS.moon;
      btn.setAttribute('aria-label', next === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن');
    });
  }

  function renderHeader(config, activePage) {
    const headerRoot = document.getElementById('site-header-root');
    if (!headerRoot) return;
    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

    const ann = config.announcement && config.announcement.enabled && config.announcement.text
      ? `<div class="announcement-bar"><div class="container"><span>${escapeHtml(config.announcement.text)}</span>${config.announcement.link ? `<a href="${escapeHtml(config.announcement.link)}">جرب الآن ←</a>` : ''}</div></div>`
      : '';

    const links = [
      { href: 'index.html', label: 'الرئيسية', key: 'home' },
      { href: 'index.html#lessons', label: 'الدروس', key: 'lessons' },
      { href: 'tools.html', label: 'الحاسبات', key: 'tools' },
      { href: 'about.html', label: 'من نحن', key: 'about' },
      { href: 'contact.html', label: 'اتصل بنا', key: 'contact' }
    ];

    headerRoot.innerHTML = `
      ${ann}
      <header class="site-header">
        <div class="container header-inner">
          <a href="index.html" class="brand" aria-label="${escapeHtml(config.siteName)}">
            <span class="brand-mark">${ICONS.bolt}</span>
            <span class="brand-name">Mr <span>Electrique</span></span>
          </a>
          <nav class="site-nav" aria-label="التنقل الرئيسي">
            ${links.map(l => `<a class="nav-link ${activePage === l.key ? 'active' : ''}" href="${l.href}">${l.label}</a>`).join('')}
          </nav>
          <div class="header-actions">
            <a class="icon-btn" href="${escapeHtml(config.instagramUrl || '#')}" target="_blank" rel="noopener noreferrer" title="إنستغرام ${escapeHtml(config.instagramHandle || '')}" aria-label="إنستغرام">
              ${ICONS.instagram}
            </a>
            <button type="button" class="icon-btn" data-theme-toggle title="تبديل المظهر" aria-label="تبديل المظهر">
              ${theme === 'dark' ? ICONS.sun : ICONS.moon}
            </button>
            <button type="button" class="icon-btn menu-toggle" id="mobile-menu-btn" aria-label="فتح القائمة">
              ${ICONS.menu}
            </button>
          </div>
        </div>
        <div class="mobile-nav" id="mobile-nav">
          ${links.map(l => `<a class="nav-link ${activePage === l.key ? 'active' : ''}" href="${l.href}">${l.label}</a>`).join('')}
        </div>
      </header>
    `;

    headerRoot.querySelectorAll('[data-theme-toggle]').forEach(btn => btn.addEventListener('click', toggleTheme));
    const menuBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', () => mobileNav.classList.toggle('open'));
    }
  }

  function renderFooter(config) {
    const footerRoot = document.getElementById('site-footer-root');
    if (!footerRoot) return;
    const cats = (config.categories || []).slice(0, 6);
    const year = new Date().getFullYear();

    footerRoot.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          ${config.footerNote ? `<div class="footer-safety"><strong>تنبيه سلامة:</strong> ${escapeHtml(config.footerNote)}</div>` : ''}
          <div class="footer-grid">
            <div class="footer-col">
              <div class="brand" style="margin-bottom:10px">
                <span class="brand-mark">${ICONS.bolt}</span>
                <span class="brand-name">Mr <span>Electrique</span></span>
              </div>
              <p style="margin:0;color:var(--text-secondary);font-size:0.9rem;max-width:34ch;">
                ${escapeHtml(config.siteDescription || config.siteTagline || '')}
              </p>
              <p style="margin:10px 0 0;font-size:0.88rem;">
                <a href="${escapeHtml(config.instagramUrl || '#')}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:700;">
                  إنستغرام: <span class="ltr">${escapeHtml(config.instagramHandle || '@mr__electrique')}</span>
                </a>
              </p>
            </div>
            <div class="footer-col">
              <h4>المحاور</h4>
              <ul>
                ${cats.map(c => `<li><a href="index.html?cat=${encodeURIComponent(c.id)}#lessons">${escapeHtml(c.name)}</a></li>`).join('')}
              </ul>
            </div>
            <div class="footer-col">
              <h4>الأدوات والموقع</h4>
              <ul>
                <li><a href="tools.html#ohm">حاسبة قانون أوم</a></li>
                <li><a href="tools.html#cable">حاسبة مقطع الكابل</a></li>
                <li><a href="tools.html#bill">حاسبة فاتورة الكهرباء</a></li>
                <li><a href="tools.html#resistor">حاسبة ألوان المقاومة</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>صفحات مهمة</h4>
              <ul>
                <li><a href="about.html">من نحن</a></li>
                <li><a href="contact.html">اتصل بنا</a></li>
                <li><a href="privacy.html">سياسة الخصوصية</a></li>
                <li><a href="terms.html">شروط الاستخدام وإخلاء المسؤولية</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${year} <span class="ltr">Mr Electrique</span> — جميع الحقوق محفوظة.</span>
            <span class="ltr" style="font-size:0.82rem;">${escapeHtml(config.email || '')}</span>
          </div>
        </div>
      </footer>
    `;
  }

  function injectAdSenseScript(config) {
    if (!config.ads || !config.ads.enabled) return;
    if (config.ads.publisherId && !document.getElementById('adsense-loader')) {
      const s = document.createElement('script');
      s.id = 'adsense-loader';
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.ads.publisherId)}`;
      document.head.appendChild(s);
    }
    if (config.ads.autoAdsScript && config.ads.autoAdsScript.trim() && !document.getElementById('custom-head-ad')) {
      const container = document.createElement('div');
      container.id = 'custom-head-ad';
      container.innerHTML = config.ads.autoAdsScript;
      container.querySelectorAll('script').forEach(oldScript => {
        const ns = document.createElement('script');
        Array.from(oldScript.attributes).forEach(attr => ns.setAttribute(attr.name, attr.value));
        ns.text = oldScript.text;
        document.head.appendChild(ns);
      });
    }
  }

  function renderAdSlot(el, slotKey, config, options = {}) {
    if (!el || !config.ads || !config.ads.enabled) {
      if (el) el.innerHTML = '';
      return;
    }
    const rawCode = (config.ads.slots && config.ads.slots[slotKey]) ? config.ads.slots[slotKey].trim() : '';
    if (rawCode) {
      el.innerHTML = `<div class="ad-live-label">إعلان</div><div class="ad-live-body">${rawCode}</div>`;
      el.querySelectorAll('script').forEach(oldScript => {
        const ns = document.createElement('script');
        Array.from(oldScript.attributes).forEach(attr => ns.setAttribute(attr.name, attr.value));
        ns.text = oldScript.text;
        oldScript.parentNode.replaceChild(ns, oldScript);
      });
      return;
    }
    if (config.ads.showPlaceholders) {
      const labels = {
        header: 'مساحة إعلانية أفقية (728×90 / متجاوبة)',
        inFeed: 'مساحة إعلانية بين الدروس (In-Feed Ad)',
        articleTop: 'مساحة إعلانية أعلى الدرس',
        articleMid: 'مساحة إعلانية وسط الدرس (أعلى نقر)',
        articleBottom: 'مساحة إعلانية أسفل الدرس',
        sidebar: 'مساحة إعلانية جانبية (300×250)',
        tools: 'مساحة إعلانية داخل صفحة الحاسبات'
      };
      el.innerHTML = `
        <div class="ad-placeholder ${options.tall ? 'tall' : ''}">
          <strong>${labels[slotKey] || 'مساحة إعلانية'}</strong>
          <span>تُستبدل تلقائياً بكود Google AdSense أو أي شبكة إعلانية من <a href="admin/index.html#settings" style="color:var(--accent);text-decoration:underline;font-weight:700;">لوحة التحكم</a></span>
        </div>
      `;
    } else {
      el.innerHTML = '';
    }
  }

  function renderAllAdSlots(config) {
    injectAdSenseScript(config);
    document.querySelectorAll('[data-ad-slot]').forEach(el => {
      renderAdSlot(el, el.dataset.adSlot, config, { tall: el.dataset.adSize === 'tall' });
    });
  }

  function getYouTubeEmbedUrl(url) {
    if (!url) return '';
    try {
      const u = new URL(url.trim());
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '').trim();
        return id ? `https://www.youtube.com/embed/${id}` : '';
      }
      if (u.hostname.includes('youtube.com')) {
        if (u.pathname.startsWith('/embed/')) return url.trim();
        if (u.pathname.startsWith('/shorts/')) {
          const id = u.pathname.split('/shorts/')[1].split('/')[0];
          return id ? `https://www.youtube.com/embed/${id}` : '';
        }
        const v = u.searchParams.get('v');
        return v ? `https://www.youtube.com/embed/${v}` : '';
      }
    } catch (e) {}
    return '';
  }

  // Clean lightweight Markdown + callout renderer (safe escaping + rich formatting)
  function formatInline(text) {
    let s = escapeHtml(text);
    // Inline code
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Images
    s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
    // Links
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safeUrl = /^(https?:|mailto:|\/|[a-zA-Z0-9._-]+\.html|#)/.test(url.trim()) ? url.trim() : '#';
      const ext = /^https?:/.test(safeUrl) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${safeUrl}"${ext}>${label}</a>`;
    });
    // Bold & italic
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }

  function renderMarkdown(raw) {
    const text = String(raw || '').replace(/\r\n/g, '\n');
    const lines = text.split('\n');
    let html = '';
    let i = 0;

    while (i < lines.length) {
      const line = lines[i].trim();

      if (!line) {
        i++;
        continue;
      }

      // Custom blocks :::formula / :::tip / :::warning
      const blockMatch = line.match(/^:::(formula|tip|warning)$/);
      if (blockMatch) {
        const type = blockMatch[1];
        const inner = [];
        i++;
        while (i < lines.length && lines[i].trim() !== ':::') {
          inner.push(lines[i]);
          i++;
        }
        i++; // skip closing :::
        if (type === 'formula') {
          html += `<pre class="formula-box">${escapeHtml(inner.join('\n').trim())}</pre>`;
        } else {
          const title = type === 'warning' ? 'تحذير سلامة' : 'معلومة مفيدة';
          const body = inner.map(l => l.trim()).filter(Boolean).map(l => {
            if (l.startsWith('- ')) return `<li>${formatInline(l.slice(2))}</li>`;
            return `<p style="margin:0 0 6px">${formatInline(l)}</p>`;
          }).join('');
          const wrapped = body.includes('<li>')
            ? body.replace(/(<li>[\s\S]*<\/li>)/, '<ul style="margin:6px 0 0;padding-right:20px">$1</ul>')
            : body;
          html += `<div class="callout callout-${type}"><strong>${title}:</strong> ${wrapped}</div>`;
        }
        continue;
      }

      // Headings
      if (line.startsWith('### ')) {
        html += `<h3>${formatInline(line.slice(4))}</h3>`;
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        html += `<h2>${formatInline(line.slice(3))}</h2>`;
        i++;
        continue;
      }
      if (line.startsWith('# ')) {
        html += `<h2>${formatInline(line.slice(2))}</h2>`;
        i++;
        continue;
      }

      // Markdown tables
      if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s\-:|]+\|$/.test(lines[i + 1].trim())) {
        const headers = line.split('|').slice(1, -1).map(c => c.trim());
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(lines[i].trim().split('|').slice(1, -1).map(c => c.trim()));
          i++;
        }
        html += `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${formatInline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => isLtrText(c) ? `<td class="ltr" style="text-align:right;">${formatInline(c)}</td>` : `<td>${formatInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        html += `<ul>${items.map(it => `<li>${formatInline(it)}</li>`).join('')}</ul>`;
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        html += `<ol>${items.map(it => `<li>${formatInline(it)}</li>`).join('')}</ol>`;
        continue;
      }

      // Standalone image
      if (/^!\[[^\]]*\]\([^)]+\)$/.test(line)) {
        html += `<p>${formatInline(line)}</p>`;
        i++;
        continue;
      }

      // Paragraph
      const para = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3}\s|:::|[-*]\s|\d+\.\s|\|)/.test(lines[i].trim())
      ) {
        para.push(lines[i].trim());
        i++;
      }
      html += `<p>${formatInline(para.join(' '))}</p>`;
    }

    return html;
  }

  function showToast(message) {
    let toast = document.getElementById('global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'global-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
      return new Intl.DateTimeFormat('ar-MA', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(dateStr));
    } catch (e) {
      return dateStr;
    }
  }

  function getCategoryName(config, catId) {
    const found = (config.categories || []).find(c => c.id === catId);
    return found ? found.name : catId;
  }

  window.MrElectrique = {
    STORAGE_KEYS,
    getIcon,
    formatLessonCount,
    isLtrText,
    escapeHtml,
    loadConfig,
    loadLessons,
    initTheme,
    toggleTheme,
    renderHeader,
    renderFooter,
    renderAdSlot,
    renderAllAdSlots,
    renderMarkdown,
    getYouTubeEmbedUrl,
    showToast,
    formatDate,
    getCategoryName
  };

  initTheme();
})();
