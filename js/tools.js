(async () => {
  const M = window.MrElectrique;
  const config = await M.loadConfig();

  M.renderHeader(config, 'tools');
  M.renderFooter(config);
  M.renderAllAdSlots(config);

  // Tabs
  const tabs = document.querySelectorAll('.tool-tab');
  const panels = document.querySelectorAll('.calc-panel');

  function activateTab(id) {
    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === id));
    panels.forEach(p => p.classList.toggle('active', p.id === `panel-${id}`));
  }

  tabs.forEach(t => {
    t.addEventListener('click', () => {
      const id = t.dataset.tab;
      history.replaceState(null, '', `#${id}`);
      activateTab(id);
    });
  });

  const initialHash = window.location.hash.replace('#', '');
  if (['ohm', 'cable', 'bill', 'resistor'].includes(initialHash)) {
    activateTab(initialHash);
  }

  // 1) Ohm's Law & Power Calculator
  const ohmU = document.getElementById('ohm-u');
  const ohmI = document.getElementById('ohm-i');
  const ohmR = document.getElementById('ohm-r');
  const ohmP = document.getElementById('ohm-p');
  const ohmCos = document.getElementById('ohm-cos');
  const ohmOut = document.getElementById('ohm-results');
  const ohmFormula = document.getElementById('ohm-formula');

  function fmt(n, unit) {
    if (!Number.isFinite(n)) return '—';
    const v = Math.abs(n) >= 100 ? n.toFixed(1) : Math.abs(n) >= 1 ? n.toFixed(2) : n.toFixed(4);
    return `${parseFloat(v)} ${unit}`;
  }

  document.getElementById('ohm-calc-btn')?.addEventListener('click', () => {
    const U = parseFloat(ohmU.value);
    const I = parseFloat(ohmI.value);
    const R = parseFloat(ohmR.value);
    const P = parseFloat(ohmP.value);
    const cosPhi = Math.min(1, Math.max(0.1, parseFloat(ohmCos.value) || 1));

    const vals = {
      U: Number.isFinite(U) && U > 0 ? U : null,
      I: Number.isFinite(I) && I > 0 ? I : null,
      R: Number.isFinite(R) && R > 0 ? R : null,
      P: Number.isFinite(P) && P > 0 ? P : null
    };
    const count = Object.values(vals).filter(v => v !== null).length;
    if (count < 2) {
      ohmFormula.textContent = 'أدخل قيمتين موجبتين على الأقل (مثلاً U و R، أو P و U).';
      return;
    }

    let u = vals.U, i = vals.I, r = vals.R, p = vals.P;
    let formulaUsed = '';

    if (u !== null && i !== null) {
      r = u / i;
      p = u * i * cosPhi;
      formulaUsed = `R = U / I = ${fmt(r, 'Ω')}\nP = U × I × cosφ = ${fmt(p, 'W')}`;
    } else if (u !== null && r !== null) {
      i = u / r;
      p = (u * u) / r;
      formulaUsed = `I = U / R = ${fmt(i, 'A')}\nP = U² / R = ${fmt(p, 'W')}`;
    } else if (i !== null && r !== null) {
      u = r * i;
      p = r * i * i;
      formulaUsed = `U = R × I = ${fmt(u, 'V')}\nP = R × I² = ${fmt(p, 'W')}`;
    } else if (p !== null && u !== null) {
      i = p / (u * cosPhi);
      r = u / i;
      formulaUsed = `I = P / (U × cosφ) = ${fmt(i, 'A')}\nR = U / I = ${fmt(r, 'Ω')}`;
    } else if (p !== null && i !== null) {
      u = p / (i * cosPhi);
      r = u / i;
      formulaUsed = `U = P / (I × cosφ) = ${fmt(u, 'V')}\nR = U / I = ${fmt(r, 'Ω')}`;
    } else if (p !== null && r !== null) {
      u = Math.sqrt(p * r);
      i = Math.sqrt(p / r);
      formulaUsed = `U = √(P × R) = ${fmt(u, 'V')}\nI = √(P / R) = ${fmt(i, 'A')}`;
    }

    ohmOut.innerHTML = `
      <div class="metric-tile highlight"><span>التوتر (Tension U)</span><strong>${fmt(u, 'V')}</strong></div>
      <div class="metric-tile highlight"><span>شدة التيار (Courant I)</span><strong>${fmt(i, 'A')}</strong></div>
      <div class="metric-tile"><span>المقاومة (Résistance R)</span><strong>${fmt(r, 'Ω')}</strong></div>
      <div class="metric-tile"><span>القدرة (Puissance P)</span><strong>${fmt(p, 'W')}</strong></div>
    `;
    ohmFormula.textContent = formulaUsed;
  });

  document.getElementById('ohm-reset-btn')?.addEventListener('click', () => {
    ohmU.value = ''; ohmI.value = ''; ohmR.value = ''; ohmP.value = ''; ohmCos.value = '1';
    ohmOut.innerHTML = `
      <div class="metric-tile"><span>التوتر (U)</span><strong>—</strong></div>
      <div class="metric-tile"><span>التيار (I)</span><strong>—</strong></div>
      <div class="metric-tile"><span>المقاومة (R)</span><strong>—</strong></div>
      <div class="metric-tile"><span>القدرة (P)</span><strong>—</strong></div>
    `;
    ohmFormula.textContent = 'أدخل قيمتين واضغط "احسب" لعرض المعادلات.';
  });

  // 2) Cable Section & Disjoncteur Calculator (NFC 15-100 guidance)
  const cablePhase = document.getElementById('cable-phase');
  const cablePower = document.getElementById('cable-power');
  const cableLength = document.getElementById('cable-length');
  const cableMaterial = document.getElementById('cable-material');
  const cableCos = document.getElementById('cable-cos');
  const cableDropMax = document.getElementById('cable-drop-max');
  const cableOut = document.getElementById('cable-results');
  const cableNote = document.getElementById('cable-note');

  const STANDARD_SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];
  const AMPACITY_CU = { 1.5: 16, 2.5: 20, 4: 25, 6: 32, 10: 40, 16: 63, 25: 80, 35: 100, 50: 125, 70: 160, 95: 200, 120: 250 };
  const AMPACITY_AL = { 1.5: 10, 2.5: 16, 4: 20, 6: 25, 10: 32, 16: 50, 25: 63, 35: 80, 50: 100, 70: 125, 95: 160, 120: 200 };
  const STANDARD_BREAKERS = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

  function calcCable() {
    const isTri = cablePhase.value === 'tri';
    const U = isTri ? 400 : 230;
    const pKw = Math.max(0.1, parseFloat(cablePower.value) || 0);
    const L = Math.max(1, parseFloat(cableLength.value) || 1);
    const cosPhi = Math.min(1, Math.max(0.5, parseFloat(cableCos.value) || 0.9));
    const maxDropPct = Math.max(1, parseFloat(cableDropMax.value) || 3);
    const isCu = cableMaterial.value === 'cu';
    const rho = isCu ? 0.0225 : 0.036; // Ω·mm²/m at ~70°C working temperature
    const ampMap = isCu ? AMPACITY_CU : AMPACITY_AL;

    const I = isTri
      ? (pKw * 1000) / (Math.sqrt(3) * U * cosPhi)
      : (pKw * 1000) / (U * cosPhi);

    const bFactor = isTri ? Math.sqrt(3) : 2;
    const maxDeltaU = (maxDropPct / 100) * U;
    const sMinDrop = (bFactor * rho * L * I) / maxDeltaU;

    const recommended = STANDARD_SECTIONS.find(s => s >= sMinDrop && ampMap[s] >= I) || STANDARD_SECTIONS[STANDARD_SECTIONS.length - 1];
    const deltaU = (bFactor * rho * L * I) / recommended;
    const dropPct = (deltaU / U) * 100;
    const breaker = STANDARD_BREAKERS.find(b => b >= I && b <= ampMap[recommended]) || STANDARD_BREAKERS.find(b => b >= I) || 250;

    cableOut.innerHTML = `
      <div class="metric-tile highlight"><span>مقطع الكابل المقترح</span><strong>${recommended} mm²</strong></div>
      <div class="metric-tile highlight"><span>القاطع (Disjoncteur)</span><strong>${breaker} A</strong></div>
      <div class="metric-tile"><span>شدة التيار (I)</span><strong>${I.toFixed(2)} A</strong></div>
      <div class="metric-tile"><span>هبوط التوتر (Chute ΔU)</span><strong>${dropPct.toFixed(2)}% (${deltaU.toFixed(1)} V)</strong></div>
    `;
    cableNote.textContent = `التقدير مخصص للاستعمال التعليمي وفق قيم مرجعية (${isCu ? 'نحاس' : 'ألمنيوم'}، ${isTri ? 'ثلاثي الطور 400V' : 'أحادي الطور 230V'}). في المشاريع الصناعية والمنزلية الكبرى تحقق دائماً من طريقة التمديد ومعايير السلامة المحلية (NFC 15-100).`;
  }

  document.getElementById('cable-calc-btn')?.addEventListener('click', calcCable);
  calcCable();

  // 3) Home Electricity Bill Calculator (MAD / DH)
  const appListEl = document.getElementById('appliance-list');
  const kwhPriceEl = document.getElementById('kwh-price');
  const billOut = document.getElementById('bill-results');
  const currency = config.currencyLabel || 'DH';
  if (kwhPriceEl) kwhPriceEl.value = config.defaultKwhPrice || 1.25;

  let appliances = [
    { name: 'ثلاجة (Réfrigérateur)', watts: 180, hours: 10, qty: 1 },
    { name: 'تلفاز LED', watts: 90, hours: 5, qty: 1 },
    { name: 'مصابيح LED', watts: 12, hours: 6, qty: 8 },
    { name: 'مكيف / سخان (Climatiseur)', watts: 1500, hours: 2, qty: 1 }
  ];

  function renderAppliances() {
    appListEl.innerHTML = appliances.map((a, idx) => `
      <div class="appliance-row" data-idx="${idx}">
        <div class="app-name-col">
          <label>الجهاز</label>
          <input type="text" data-field="name" value="${M.escapeHtml(a.name)}">
        </div>
        <div>
          <label>القدرة (W)</label>
          <input type="number" min="1" data-field="watts" value="${a.watts}">
        </div>
        <div>
          <label>ساعات/يوم</label>
          <input type="number" min="0" max="24" step="0.5" data-field="hours" value="${a.hours}">
        </div>
        <div>
          <label>العدد</label>
          <input type="number" min="1" data-field="qty" value="${a.qty}">
        </div>
        <button type="button" class="icon-btn" data-remove="${idx}" title="حذف" style="width:36px;height:36px;color:var(--danger);">×</button>
      </div>
    `).join('');

    appListEl.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.closest('.appliance-row').dataset.idx);
        const f = inp.dataset.field;
        appliances[idx][f] = f === 'name' ? inp.value : (parseFloat(inp.value) || 0);
        updateBill();
      });
    });

    appListEl.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        appliances.splice(Number(btn.dataset.remove), 1);
        renderAppliances();
        updateBill();
      });
    });
  }

  function updateBill() {
    const price = Math.max(0, parseFloat(kwhPriceEl.value) || 0);
    const dailyKwh = appliances.reduce((sum, a) => sum + ((a.watts * a.hours * a.qty) / 1000), 0);
    const monthlyKwh = dailyKwh * 30;
    const dailyCost = dailyKwh * price;
    const monthlyCost = monthlyKwh * price;

    billOut.innerHTML = `
      <div class="metric-tile"><span>الاستهلاك اليومي</span><strong>${dailyKwh.toFixed(2)} kWh</strong></div>
      <div class="metric-tile"><span>الاستهلاك الشهري (30 يوم)</span><strong>${monthlyKwh.toFixed(1)} kWh</strong></div>
      <div class="metric-tile"><span>التكلفة اليومية</span><strong>${dailyCost.toFixed(2)} ${currency}</strong></div>
      <div class="metric-tile highlight"><span>الفاتورة الشهرية التقريبية</span><strong>${monthlyCost.toFixed(1)} ${currency}</strong></div>
    `;
  }

  document.getElementById('add-appliance-btn')?.addEventListener('click', () => {
    appliances.push({ name: 'جهاز جديد', watts: 500, hours: 1, qty: 1 });
    renderAppliances();
    updateBill();
  });
  kwhPriceEl?.addEventListener('input', updateBill);
  renderAppliances();
  updateBill();

  // 4) Resistor Color Code Calculator (4-band)
  const DIGIT_COLORS = [
    { name: 'أسود (Noir)', val: 0, hex: '#18181b' },
    { name: 'بني (Marron)', val: 1, hex: '#78350f' },
    { name: 'أحمر (Rouge)', val: 2, hex: '#dc2626' },
    { name: 'برتقالي (Orange)', val: 3, hex: '#ea580c' },
    { name: 'أصفر (Jaune)', val: 4, hex: '#eab308' },
    { name: 'أخضر (Vert)', val: 5, hex: '#16a34a' },
    { name: 'أزرق (Bleu)', val: 6, hex: '#2563eb' },
    { name: 'بنفسجي (Violet)', val: 7, hex: '#7c3aed' },
    { name: 'رمادي (Gris)', val: 8, hex: '#64748b' },
    { name: 'أبيض (Blanc)', val: 9, hex: '#f8fafc' }
  ];

  const MULT_COLORS = [
    { name: 'أسود (×1)', mult: 1, hex: '#18181b' },
    { name: 'بني (×10)', mult: 10, hex: '#78350f' },
    { name: 'أحمر (×100)', mult: 100, hex: '#dc2626' },
    { name: 'برتقالي (×1 kΩ)', mult: 1000, hex: '#ea580c' },
    { name: 'أصفر (×10 kΩ)', mult: 10000, hex: '#eab308' },
    { name: 'أخضر (×100 kΩ)', mult: 100000, hex: '#16a34a' },
    { name: 'أزرق (×1 MΩ)', mult: 1000000, hex: '#2563eb' },
    { name: 'ذهبي (×0.1)', mult: 0.1, hex: '#ca8a04' },
    { name: 'فضي (×0.01)', mult: 0.01, hex: '#94a3b8' }
  ];

  const TOL_COLORS = [
    { name: 'ذهبي (±5%)', tol: '±5%', hex: '#ca8a04' },
    { name: 'فضي (±10%)', tol: '±10%', hex: '#94a3b8' },
    { name: 'بني (±1%)', tol: '±1%', hex: '#78350f' },
    { name: 'أحمر (±2%)', tol: '±2%', hex: '#dc2626' }
  ];

  const b1 = document.getElementById('res-b1');
  const b2 = document.getElementById('res-b2');
  const b3 = document.getElementById('res-b3');
  const b4 = document.getElementById('res-b4');

  function fillSelect(sel, items, defaultIdx) {
    if (!sel) return;
    sel.innerHTML = items.map((it, i) => `<option value="${i}" ${i === defaultIdx ? 'selected' : ''}>${it.name}</option>`).join('');
  }

  fillSelect(b1, DIGIT_COLORS, 1); // Brown
  fillSelect(b2, DIGIT_COLORS, 0); // Black
  fillSelect(b3, MULT_COLORS, 2);  // Red (1 kΩ)
  fillSelect(b4, TOL_COLORS, 0);   // Gold (±5%)

  function formatOhms(val) {
    if (val >= 1e6) return `${parseFloat((val / 1e6).toFixed(3))} MΩ`;
    if (val >= 1e3) return `${parseFloat((val / 1e3).toFixed(3))} kΩ`;
    return `${parseFloat(val.toFixed(3))} Ω`;
  }

  function updateResistor() {
    const c1 = DIGIT_COLORS[Number(b1.value)];
    const c2 = DIGIT_COLORS[Number(b2.value)];
    const c3 = MULT_COLORS[Number(b3.value)];
    const c4 = TOL_COLORS[Number(b4.value)];
    const ohms = ((c1.val * 10) + c2.val) * c3.mult;

    document.getElementById('band-rect-1').setAttribute('fill', c1.hex);
    document.getElementById('band-rect-2').setAttribute('fill', c2.hex);
    document.getElementById('band-rect-3').setAttribute('fill', c3.hex);
    document.getElementById('band-rect-4').setAttribute('fill', c4.hex);

    document.getElementById('res-results').innerHTML = `
      <div class="metric-tile highlight"><span>قيمة المقاومة</span><strong>${formatOhms(ohms)}</strong></div>
      <div class="metric-tile"><span>نسبة الخطأ (Tolérance)</span><strong>${c4.tol}</strong></div>
    `;
    document.getElementById('res-raw-ohms').textContent = `${c1.val}${c2.val} × ${c3.mult} = ${ohms.toLocaleString('en-US')} Ω (${c4.tol})`;
  }

  [b1, b2, b3, b4].forEach(sel => sel?.addEventListener('change', updateResistor));
  updateResistor();
})();
