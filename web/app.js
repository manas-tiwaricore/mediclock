(() => {
  const MAX_MEDS = 20;
  const NAME_LEN = 30;
  const DOSE_LEN = 20;
  const LOW_STOCK = 3;
  const STORAGE_KEY = 'mediclock_web_meds_v1';

  // Exact sample dataset compiled and verified with ./mediclock
  const SAMPLE_MEDS = [
    { name: 'Pantoprazole 40mg', dosage: '1 capsule', morning: 1, afternoon: 0, night: 0, beforeFood: 1, stock: 12 },
    { name: 'Paracetamol 500mg', dosage: '1 tablet',  morning: 1, afternoon: 1, night: 1, beforeFood: 0, stock: 2 },
    { name: 'Metformin 500mg',   dosage: '1 tablet',  morning: 1, afternoon: 0, night: 1, beforeFood: 0, stock: 18 },
    { name: 'Vitamin D3',        dosage: '1 softgel', morning: 0, afternoon: 1, night: 0, beforeFood: 0, stock: 3 },
    { name: 'Melatonin 3mg',     dosage: '1 tablet',  morning: 0, afternoon: 0, night: 1, beforeFood: 0, stock: 10 },
  ];

  // Pool used when clicking "1. Add sample" inside the interactive console
  const CONSOLE_SAMPLE_POOL = [
    { name: 'Amoxicillin 500mg', dosage: '1 capsule', morning: 1, afternoon: 0, night: 1, beforeFood: 0, stock: 14 },
    { name: 'Cetirizine 10mg',   dosage: '1 tablet',  morning: 0, afternoon: 0, night: 1, beforeFood: 0, stock: 2 },
    { name: 'Calcium Carbonate', dosage: '1 tablet',  morning: 0, afternoon: 1, night: 0, beforeFood: 0, stock: 20 },
    { name: 'Omeprazole 20mg',   dosage: '1 capsule', morning: 1, afternoon: 0, night: 0, beforeFood: 1, stock: 3 },
    { name: 'Zinc Sulfate',      dosage: '1 tablet',  morning: 0, afternoon: 1, night: 0, beforeFood: 0, stock: 15 },
    { name: 'Aspirin 75mg',      dosage: '1 tablet',  morning: 1, afternoon: 0, night: 0, beforeFood: 0, stock: 1 },
  ];

  let meds = loadState();
  let sourceLines = [];
  let activeRange = 'all';
  let consoleSampleIdx = 0;

  // ---------- Helpers ----------
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, MAX_MEDS).map((m) => ({
            name: String(m.name || '').slice(0, NAME_LEN - 1),
            dosage: String(m.dosage || '').slice(0, DOSE_LEN - 1),
            morning: m.morning ? 1 : 0,
            afternoon: m.afternoon ? 1 : 0,
            night: m.night ? 1 : 0,
            beforeFood: m.beforeFood ? 1 : 0,
            stock: Math.max(0, Math.min(999, parseInt(m.stock, 10) || 0)),
          }));
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return SAMPLE_MEDS.map((m) => ({ ...m }));
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meds));
    } catch (_) {
      // ignore storage errors
    }
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('is-visible'), 2200);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`${label} copied!`),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(`${label} copied!`);
    } catch (_) {
      showToast('Copy failed — please select manually.');
    }
    document.body.removeChild(ta);
  }

  function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function countLowStock() {
    return meds.filter((m) => m.stock <= LOW_STOCK).length;
  }

  // ---------- Exact C Output Generators ----------
  function buildDatString() {
    const lines = [String(meds.length)];
    for (const m of meds) {
      lines.push(m.name);
      lines.push(m.dosage);
      lines.push(`${m.morning} ${m.afternoon} ${m.night} ${m.beforeFood} ${m.stock}`);
    }
    return lines.join('\n') + '\n';
  }

  function writeExactColumn(title, cssClass, slotKey) {
    const out = [];
    out.push(`    <div class="column ${cssClass}">`);
    out.push(`      <h2>${title}</h2>`);
    let found = false;
    for (const m of meds) {
      if (!m[slotKey]) continue;
      found = true;
      out.push(`      <div class="card">`);
      out.push(`        <div class="name">${escapeHtml(m.name)}</div>`);
      out.push(`        <div class="dose">Dose: ${escapeHtml(m.dosage)}</div>`);
      if (m.beforeFood) {
        out.push(`        <span class="badge before">Before Food</span>`);
      } else {
        out.push(`        <span class="badge after">After Food</span>`);
      }
      if (m.stock <= LOW_STOCK) {
        out.push(`        <span class="badge low">Low Stock: ${m.stock} left</span>`);
      }
      out.push(`      </div>`);
    }
    if (!found) {
      out.push(`      <p class="none">No medicines</p>`);
    }
    out.push(`    </div>`);
    return out.join('\n');
  }

  function buildExactScheduleHtml() {
    const low = countLowStock();
    const parts = [];
    parts.push(`<!DOCTYPE html>`);
    parts.push(`<html>`);
    parts.push(`<head>`);
    parts.push(`<meta charset="UTF-8">`);
    parts.push(`<title>MediClock Schedule</title>`);
    parts.push(`<style>`);
    parts.push(`  body { font-family: Arial, sans-serif; background: #f4f6f8; margin: 20px; }`);
    parts.push(`  h1 { text-align: center; color: #16243e; margin-bottom: 4px; }`);
    parts.push(`  .sub { text-align: center; color: #555; margin-bottom: 20px; }`);
    parts.push(`  .alert { background: #fdecea; color: #b71c1c; border: 2px solid #e53935;`);
    parts.push(`           padding: 10px; border-radius: 8px; margin-bottom: 20px;`);
    parts.push(`           text-align: center; font-weight: bold; }`);
    parts.push(`  .grid { display: flex; gap: 15px; }`);
    parts.push(`  .column { flex: 1; border-radius: 10px; padding: 12px; }`);
    parts.push(`  .column h2 { text-align: center; margin-top: 0; }`);
    parts.push(`  .morning   { background: #fff4d6; border: 2px solid #f5a623; }`);
    parts.push(`  .afternoon { background: #dff1fc; border: 2px solid #2d8fd5; }`);
    parts.push(`  .night     { background: #e6e8fa; border: 2px solid #5b63a8; }`);
    parts.push(`  .card { background: white; border-radius: 8px; padding: 10px;`);
    parts.push(`          margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }`);
    parts.push(`  .name { font-size: 18px; font-weight: bold; }`);
    parts.push(`  .dose { color: #444; margin: 4px 0 8px; }`);
    parts.push(`  .badge { display: inline-block; padding: 3px 9px; border-radius: 12px;`);
    parts.push(`           color: white; font-size: 13px; margin-right: 5px; }`);
    parts.push(`  .before { background: #2f855a; }`);
    parts.push(`  .after  { background: #4a5568; }`);
    parts.push(`  .low    { background: #d32f2f; }`);
    parts.push(`  .none   { text-align: center; color: #888; }`);
    parts.push(`  @media print { body { background: white; } }`);
    parts.push(`</style>`);
    parts.push(`</head>`);
    parts.push(`<body>`);
    parts.push(`  <h1>MediClock - Daily Medicine Schedule</h1>`);
    parts.push(`  <div class="sub">Take medicines at the right time, with or without food as shown</div>`);
    if (low > 0) {
      parts.push(`  <div class="alert">Refill needed for ${low} medicine(s) - stock is ${LOW_STOCK} or less!</div>`);
    }
    parts.push(`  <div class="grid">`);
    parts.push(writeExactColumn('Morning', 'morning', 'morning'));
    parts.push(writeExactColumn('Afternoon', 'afternoon', 'afternoon'));
    parts.push(writeExactColumn('Night', 'night', 'night'));
    parts.push(`  </div>`);
    parts.push(`</body>`);
    parts.push(`</html>\n`);
    return parts.join('\n');
  }

  // ---------- Render All Synchronized Views ----------
  function renderAll() {
    renderKPIs();
    renderTable();
    renderBoard();
    renderOutputPreviews();
  }

  function renderKPIs() {
    const mCount = meds.filter((m) => m.morning).length;
    const aCount = meds.filter((m) => m.afternoon).length;
    const nCount = meds.filter((m) => m.night).length;
    const lowCount = countLowStock();

    document.getElementById('kpiTotal').textContent = String(meds.length);
    document.getElementById('kpiDoses').textContent = String(mCount + aCount + nCount);
    document.getElementById('kpiSlotsBreakdown').textContent = `M: ${mCount} · A: ${aCount} · N: ${nCount}`;
    document.getElementById('kpiLow').textContent = String(lowCount);
    document.getElementById('medCountBadge').textContent = `${meds.length} / ${MAX_MEDS}`;

    const lowCard = document.getElementById('kpiLowCard');
    lowCard.classList.toggle('has-alert', lowCount > 0);
  }

  function renderTable() {
    const tbody = document.getElementById('medTableBody');
    if (meds.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No medicines added yet. Use the form above or click "Reset Sample Data".</td></tr>`;
      return;
    }

    tbody.innerHTML = meds.map((m, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <span class="med-table-name">${escapeHtml(m.name)}</span>
          <span class="med-table-dose">${escapeHtml(m.dosage)}</span>
        </td>
        <td>
          <div class="slot-dots">
            <span class="slot-pill ${m.morning ? 'on-m' : ''}" title="Morning">M</span>
            <span class="slot-pill ${m.afternoon ? 'on-a' : ''}" title="Afternoon">A</span>
            <span class="slot-pill ${m.night ? 'on-n' : ''}" title="Night">N</span>
          </div>
        </td>
        <td>
          <span class="food-tag ${m.beforeFood ? 'food-before' : 'food-after'}">${m.beforeFood ? 'Before' : 'After'}</span>
        </td>
        <td>
          <div class="stock-stepper">
            <button type="button" class="step-btn" data-action="dec" data-idx="${idx}" aria-label="Decrease stock for ${escapeHtml(m.name)}">−</button>
            <span class="stock-num ${m.stock <= LOW_STOCK ? 'is-low' : ''}">${m.stock}</span>
            <button type="button" class="step-btn" data-action="inc" data-idx="${idx}" aria-label="Increase stock for ${escapeHtml(m.name)}">+</button>
          </div>
        </td>
        <td>
          <button type="button" class="del-btn" data-action="del" data-idx="${idx}" title="Remove ${escapeHtml(m.name)}" aria-label="Remove ${escapeHtml(m.name)}">×</button>
        </td>
      </tr>
    `).join('');
  }

  function renderBoard() {
    const low = countLowStock();
    const banner = document.getElementById('lowStockBanner');
    if (low > 0) {
      banner.hidden = false;
      banner.innerHTML = `<span>⚠</span><span>Refill needed for ${low} medicine(s) — stock is ${LOW_STOCK} or less!</span>`;
    } else {
      banner.hidden = true;
    }

    const slots = [
      { key: 'morning', title: 'Morning', icon: '☀', cls: 'morning' },
      { key: 'afternoon', title: 'Afternoon', icon: '◐', cls: 'afternoon' },
      { key: 'night', title: 'Night', icon: '☾', cls: 'night' },
    ];

    const grid = document.getElementById('scheduleGrid');
    grid.innerHTML = slots.map((slot) => {
      const items = meds.filter((m) => m[slot.key]);
      const cardsHtml = items.length === 0
        ? `<p class="sched-none">No medicines</p>`
        : items.map((m) => `
          <div class="med-card">
            <div class="med-card-name">${escapeHtml(m.name)}</div>
            <div class="med-card-dose">Dose: ${escapeHtml(m.dosage)}</div>
            <div class="badge-row">
              <span class="badge ${m.beforeFood ? 'before' : 'after'}">${m.beforeFood ? 'Before Food' : 'After Food'}</span>
              ${m.stock <= LOW_STOCK ? `<span class="badge low">Low Stock: ${m.stock} left</span>` : ''}
            </div>
          </div>
        `).join('');

      return `
        <div class="sched-col ${slot.cls}">
          <div class="sched-col-head">
            <h4><span aria-hidden="true">${slot.icon}</span> ${slot.title}</h4>
            <span class="sched-count">${items.length}</span>
          </div>
          ${cardsHtml}
        </div>
      `;
    }).join('');
  }

  function renderOutputPreviews() {
    const exactHtml = buildExactScheduleHtml();
    document.getElementById('exactHtmlFrame').srcdoc = exactHtml;
    document.getElementById('generatedHtmlCode').textContent = exactHtml;
    document.getElementById('datPreviewCode').textContent = buildDatString();
  }

  // ---------- Form & Table Events ----------
  function setFeedback(text, kind = '') {
    const el = document.getElementById('formFeedback');
    el.textContent = text;
    el.className = `form-feedback ${kind}`.trim();
  }

  document.getElementById('medForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (meds.length >= MAX_MEDS) {
      setFeedback(`List is full (max ${MAX_MEDS} medicines).`, 'error');
      return;
    }

    const name = document.getElementById('medName').value.trim().slice(0, NAME_LEN - 1);
    const dosage = document.getElementById('medDosage').value.trim().slice(0, DOSE_LEN - 1) || '1 tablet';
    let morning = document.getElementById('slotMorning').checked ? 1 : 0;
    const afternoon = document.getElementById('slotAfternoon').checked ? 1 : 0;
    const night = document.getElementById('slotNight').checked ? 1 : 0;
    const beforeFood = parseInt(document.getElementById('medFood').value, 10) ? 1 : 0;
    const stockRaw = parseInt(document.getElementById('medStock').value, 10);

    if (!name) {
      setFeedback('Name cannot be empty.', 'error');
      return;
    }
    if (meds.some((m) => m.name === name)) {
      setFeedback(`'${name}' is already in the list.`, 'error');
      return;
    }
    if (Number.isNaN(stockRaw) || stockRaw < 0 || stockRaw > 999) {
      setFeedback('Please enter a stock number between 0 and 999.', 'error');
      return;
    }

    let defaulted = false;
    if (!morning && !afternoon && !night) {
      morning = 1;
      defaulted = true;
    }

    meds.push({ name, dosage, morning, afternoon, night, beforeFood, stock: stockRaw });
    saveState();
    renderAll();

    document.getElementById('medName').value = '';
    document.getElementById('medDosage').value = '';
    document.getElementById('medStock').value = '10';

    if (defaulted) {
      setFeedback(`Saved '${name}'. Not scheduled in any slot — defaulted to Morning.`, 'warn');
    } else {
      setFeedback(`Saved. Total medicines: ${meds.length}`, 'ok');
    }
    showToast(`Added ${name}`);
  });

  document.getElementById('medTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const idx = parseInt(btn.dataset.idx, 10);
    if (Number.isNaN(idx) || !meds[idx]) return;

    const action = btn.dataset.action;
    if (action === 'inc') {
      meds[idx].stock = Math.min(999, meds[idx].stock + 1);
    } else if (action === 'dec') {
      meds[idx].stock = Math.max(0, meds[idx].stock - 1);
    } else if (action === 'del') {
      const removed = meds[idx].name;
      meds.splice(idx, 1);
      showToast(`Removed ${removed}`);
    }
    saveState();
    renderAll();
  });

  document.getElementById('btnClearAll').addEventListener('click', () => {
    meds = [];
    saveState();
    renderAll();
    setFeedback('Cleared all medicines.', '');
    showToast('Schedule cleared');
  });

  document.getElementById('btnResetSample').addEventListener('click', () => {
    meds = SAMPLE_MEDS.map((m) => ({ ...m }));
    saveState();
    renderAll();
    setFeedback('Sample dataset restored (5 medicines).', 'ok');
    showToast('Restored 5 sample medicines');
  });

  document.getElementById('btnPrintSchedule').addEventListener('click', () => {
    switchOutputTab('board');
    setTimeout(() => window.print(), 100);
  });

  document.getElementById('btnDownloadSchedule').addEventListener('click', () => {
    downloadFile('schedule.html', buildExactScheduleHtml(), 'text/html;charset=utf-8');
  });
  document.getElementById('btnDownloadSchedule2').addEventListener('click', () => {
    downloadFile('schedule.html', buildExactScheduleHtml(), 'text/html;charset=utf-8');
  });
  document.getElementById('btnCopyHtml').addEventListener('click', () => {
    copyText(buildExactScheduleHtml(), 'schedule.html');
  });
  document.getElementById('btnCopyDat').addEventListener('click', () => {
    copyText(buildDatString(), 'medicines.dat');
  });

  // ---------- Output Tabs ----------
  function switchOutputTab(tabName) {
    document.querySelectorAll('.tab-btn[data-output-tab]').forEach((b) => {
      const active = b.dataset.outputTab === tabName;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    ['board', 'exact', 'htmlcode', 'dat'].forEach((id) => {
      const pane = document.getElementById(`pane-${id}`);
      pane.hidden = id !== tabName;
      pane.classList.toggle('is-active', id === tabName);
    });
  }

  document.querySelectorAll('.tab-btn[data-output-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchOutputTab(btn.dataset.outputTab));
  });

  // ---------- Terminal Tabs & Interactive Menu ----------
  document.querySelectorAll('.term-tab[data-term-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.termTab;
      document.querySelectorAll('.term-tab[data-term-tab]').forEach((b) => {
        const active = b.dataset.termTab === target;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      ['interactive', 'verified'].forEach((id) => {
        const pane = document.getElementById(`term-${id}`);
        pane.hidden = id !== target;
        pane.classList.toggle('is-active', id === target);
      });
    });
  });

  function appendTerm(html) {
    const out = document.getElementById('termOutput');
    out.insertAdjacentHTML('beforeend', html);
    out.scrollTop = out.scrollHeight;
  }

  function pad(str, len) {
    const s = String(str);
    return s.length >= len ? s + ' ' : s + ' '.repeat(len - s.length);
  }

  function printMenuPrompt() {
    appendTerm(
      `<span class="t-dim">\n1. Add medicines\n2. View medicines\n3. Check low stock\n4. Generate schedule (schedule.html)\n5. Exit\n</span>` +
      `<span class="t-accent">Enter your choice: </span>`
    );
  }

  function resetInteractiveConsole() {
    const out = document.getElementById('termOutput');
    out.innerHTML = '';
    appendTerm(
      `<span class="t-accent">=====================================\n   MediClock - Medicine Scheduler\n=====================================\n</span>`
    );
    if (meds.length > 0) {
      appendTerm(`<span class="t-green">Loaded ${meds.length} saved medicine(s).\n</span>`);
    }
    printMenuPrompt();
  }

  function runMenuChoice(raw) {
    const trimmed = String(raw || '').trim();
    appendTerm(`<span class="t-cmd">${escapeHtml(trimmed || '(empty)')}\n</span>`);

    const num = Number(trimmed);
    if (!/^[1-5]$/.test(trimmed) || Number.isNaN(num)) {
      appendTerm(`<span class="t-yellow">  Please enter a number between 1 and 5.\n</span><span class="t-accent">Enter your choice: </span>`);
      return;
    }

    if (num === 1) {
      if (meds.length >= MAX_MEDS) {
        appendTerm(`<span class="t-warn">  List is full (max ${MAX_MEDS} medicines).\n</span>`);
      } else {
        let candidate = null;
        for (let tries = 0; tries < CONSOLE_SAMPLE_POOL.length; tries++) {
          const item = CONSOLE_SAMPLE_POOL[(consoleSampleIdx + tries) % CONSOLE_SAMPLE_POOL.length];
          if (!meds.some((m) => m.name === item.name)) {
            candidate = { ...item };
            consoleSampleIdx = (consoleSampleIdx + tries + 1) % CONSOLE_SAMPLE_POOL.length;
            break;
          }
        }
        if (!candidate) {
          candidate = {
            name: `Sample Med ${meds.length + 1}`,
            dosage: '1 tablet',
            morning: 1, afternoon: 0, night: 0, beforeFood: 0, stock: 5,
          };
        }
        meds.push(candidate);
        saveState();
        renderAll();
        appendTerm(
          `How many medicines to add? 1\n` +
          `\n--- Medicine ${meds.length} ---\n` +
          `Medicine name       : ${escapeHtml(candidate.name)}\n` +
          `Dosage (e.g. 1 tablet): ${escapeHtml(candidate.dosage)}\n` +
          `Morning?   (1 = Yes, 0 = No): ${candidate.morning}\n` +
          `Afternoon? (1 = Yes, 0 = No): ${candidate.afternoon}\n` +
          `Night?     (1 = Yes, 0 = No): ${candidate.night}\n` +
          `Food (1 = Before, 0 = After): ${candidate.beforeFood}\n` +
          `Tablets in stock          : ${candidate.stock}\n` +
          `<span class="t-green">\n  Saved. Total medicines: ${meds.length}\n</span>`
        );
      }
      printMenuPrompt();
    } else if (num === 2) {
      if (meds.length === 0) {
        appendTerm(`  No medicines added yet.\n`);
      } else {
        let lines = `\n` + pad('No', 4) + pad('Name', 21) + pad('Dosage', 15) + pad('M', 5) + pad('A', 5) + pad('N', 5) + pad('Food', 8) + `Stock\n`;
        lines += `-----------------------------------------------------------------------\n`;
        meds.forEach((m, i) => {
          lines +=
            pad(i + 1, 4) +
            pad(m.name, 21) +
            pad(m.dosage, 15) +
            pad(m.morning ? 'Yes' : '-', 5) +
            pad(m.afternoon ? 'Yes' : '-', 5) +
            pad(m.night ? 'Yes' : '-', 5) +
            pad(m.beforeFood ? 'Before' : 'After', 8) +
            `${m.stock}\n`;
        });
        appendTerm(escapeHtml(lines));
      }
      printMenuPrompt();
    } else if (num === 3) {
      let low = 0;
      meds.forEach((m) => {
        if (m.stock <= LOW_STOCK) {
          low++;
          appendTerm(`<span class="t-warn">  [!] LOW STOCK: ${escapeHtml(m.name)} - only ${m.stock} left. Please refill.\n</span>`);
        }
      });
      if (low === 0) {
        appendTerm(`<span class="t-green">  All medicines have enough stock.\n</span>`);
      }
      printMenuPrompt();
    } else if (num === 4) {
      if (meds.length === 0) {
        appendTerm(`<span class="t-yellow">  Add some medicines first.\n</span>`);
      } else {
        renderOutputPreviews();
        appendTerm(`<span class="t-green">  schedule.html created successfully. Preview updated above!\n</span>`);
      }
      printMenuPrompt();
    } else if (num === 5) {
      appendTerm(`<span class="t-accent">Stay healthy. Goodbye!\n</span><span class="t-dim">[Program exited with code 0 — click Reset or enter 1–5 to run again]\n</span>`);
    }
  }

  document.querySelectorAll('.cmd-chip[data-menu-choice]').forEach((chip) => {
    chip.addEventListener('click', () => runMenuChoice(chip.dataset.menuChoice));
  });

  document.getElementById('btnClearTerm').addEventListener('click', resetInteractiveConsole);

  document.getElementById('termInputForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('termInput');
    runMenuChoice(input.value);
    input.value = '';
  });

  // ---------- Lightweight C Syntax Highlighter ----------
  const C_KEYWORDS = new Set([
    'int', 'char', 'void', 'const', 'struct', 'return', 'if', 'else',
    'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'NULL',
    'FILE', 'sizeof'
  ]);

  function highlightCLine(line, state) {
    let i = 0;
    let out = '';
    const trimmed = line.trimStart();

    if (!state.inBlockComment && trimmed.startsWith('#')) {
      return `<span class="syn-pp">${escapeHtml(line)}</span>`;
    }

    while (i < line.length) {
      if (state.inBlockComment) {
        const end = line.indexOf('*/', i);
        if (end === -1) {
          out += `<span class="syn-cmt">${escapeHtml(line.slice(i))}</span>`;
          return out;
        }
        out += `<span class="syn-cmt">${escapeHtml(line.slice(i, end + 2))}</span>`;
        i = end + 2;
        state.inBlockComment = false;
        continue;
      }

      if (line.startsWith('/*', i)) {
        state.inBlockComment = true;
        const end = line.indexOf('*/', i + 2);
        if (end === -1) {
          out += `<span class="syn-cmt">${escapeHtml(line.slice(i))}</span>`;
          return out;
        }
        out += `<span class="syn-cmt">${escapeHtml(line.slice(i, end + 2))}</span>`;
        i = end + 2;
        state.inBlockComment = false;
        continue;
      }

      if (line.startsWith('//', i)) {
        out += `<span class="syn-cmt">${escapeHtml(line.slice(i))}</span>`;
        return out;
      }

      const ch = line[i];
      if (ch === '"' || ch === "'") {
        let j = i + 1;
        while (j < line.length) {
          if (line[j] === '\\') { j += 2; continue; }
          if (line[j] === ch) { j++; break; }
          j++;
        }
        out += `<span class="syn-str">${escapeHtml(line.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
        let j = i + 1;
        while (j < line.length && /[0-9]/.test(line[j])) j++;
        out += `<span class="syn-num">${escapeHtml(line.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
        const word = line.slice(i, j);
        out += C_KEYWORDS.has(word)
          ? `<span class="syn-kw">${escapeHtml(word)}</span>`
          : escapeHtml(word);
        i = j;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function renderSourceCode() {
    const codeEl = document.getElementById('sourceCodeBlock');
    if (sourceLines.length === 0) return;

    let start = 1;
    let end = sourceLines.length;
    if (activeRange !== 'all') {
      const [s, e] = activeRange.split('-').map(Number);
      start = s;
      end = e;
    }

    const state = { inBlockComment: false };
    const html = sourceLines.map((line, idx) => {
      const lineNo = idx + 1;
      const highlighted = activeRange !== 'all' && lineNo >= start && lineNo <= end;
      const codeHtml = highlightCLine(line, state);
      return `<div class="code-line${highlighted ? ' is-highlighted' : ''}" data-ln="${lineNo}"><span class="ln">${lineNo}</span><span class="lc">${codeHtml || ' '}</span></div>`;
    }).join('');

    codeEl.innerHTML = html;

    if (activeRange !== 'all') {
      const target = codeEl.querySelector(`.code-line[data-ln="${start}"]`);
      const scroller = document.getElementById('sourceScroll');
      if (target && scroller) {
        scroller.scrollTop = Math.max(0, target.offsetTop - 24);
      }
    }
  }

  document.querySelectorAll('.filter-chip[data-range]').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeRange = chip.dataset.range;
      document.querySelectorAll('.filter-chip[data-range]').forEach((c) => {
        c.classList.toggle('is-active', c === chip);
      });
      renderSourceCode();
    });
  });

  // ---------- Load Static Project Artifacts ----------
  let rawSourceText = '';
  let rawVerifiedText = '';

  fetch('mediclock.cpp')
    .then((r) => r.text())
    .then((text) => {
      rawSourceText = text;
      sourceLines = text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
      renderSourceCode();
    })
    .catch(() => {
      document.getElementById('sourceCodeBlock').textContent = 'Could not load mediclock.cpp.';
    });

  fetch('sample-output.txt')
    .then((r) => r.text())
    .then((text) => {
      rawVerifiedText = text;
      const el = document.getElementById('verifiedOutput');
      el.innerHTML = escapeHtml(text).replace(
        /(\[!\] LOW STOCK:[^\n]*)/g,
        '<span class="t-warn">$1</span>'
      );
    })
    .catch(() => {
      document.getElementById('verifiedOutput').textContent = 'Could not load sample-output.txt.';
    });

  document.getElementById('btnCopySource').addEventListener('click', () => {
    if (rawSourceText) copyText(rawSourceText, 'mediclock.cpp');
  });

  document.getElementById('btnCopyVerified').addEventListener('click', () => {
    if (rawVerifiedText) copyText(rawVerifiedText, 'Verified output');
  });

  // ---------- Boot ----------
  renderAll();
  resetInteractiveConsole();
})();
