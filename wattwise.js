/* ═══════════════════════════════════════════════════════════
   WattWise — Smart Energy Intelligence  |  wattwise.js
   Full Application Logic
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ══════════════════════════════════════════════════════════════
// APPLIANCE DATABASE
// ══════════════════════════════════════════════════════════════
const APPLIANCE_DB = [
  { id: 'fan',       name: 'Ceiling Fan',        emoji: '🌀', watt: 75,   defaultHrs: 8,  defaultQty: 3, energyClass: 'B', tip: 'Use 5-blade fans for better airflow at same watt.' },
  { id: 'bulb',      name: 'LED Bulb',            emoji: '💡', watt: 9,    defaultHrs: 6,  defaultQty: 8, energyClass: 'A', tip: 'Already efficient. Prefer warm-white for bedrooms.' },
  { id: 'tube',      name: 'Tube Light',          emoji: '🔦', watt: 20,   defaultHrs: 5,  defaultQty: 4, energyClass: 'B', tip: 'Replace old tubes with LED strips to save 60%.' },
  { id: 'fridge',    name: 'Refrigerator',        emoji: '🧊', watt: 200,  defaultHrs: 24, defaultQty: 1, energyClass: 'B', tip: 'Set temperature to 3–4°C. Clean coils quarterly.' },
  { id: 'tv',        name: 'Television',          emoji: '📺', watt: 100,  defaultHrs: 5,  defaultQty: 1, energyClass: 'B', tip: 'Enable sleep timer. OLED uses 30% more than LCD.' },
  { id: 'ac',        name: 'Air Conditioner',     emoji: '❄️', watt: 1500, defaultHrs: 6,  defaultQty: 1, energyClass: 'D', tip: 'Set to 24°C. Each °C lower adds 6% to consumption.' },
  { id: 'washer',    name: 'Washing Machine',     emoji: '👕', watt: 500,  defaultHrs: 1,  defaultQty: 1, energyClass: 'C', tip: 'Use cold cycles. Run full loads only.' },
  { id: 'microwave', name: 'Microwave Oven',      emoji: '🍲', watt: 1200, defaultHrs: 0.5,defaultQty: 1, energyClass: 'C', tip: 'Microwave is efficient vs stove for small portions.' },
  { id: 'geyser',    name: 'Water Geyser',        emoji: '🚿', watt: 2000, defaultHrs: 1,  defaultQty: 1, energyClass: 'D', tip: 'Use solar water heater. Biggest quick-win appliance.' },
  { id: 'laptop',    name: 'Laptop',              emoji: '💻', watt: 65,   defaultHrs: 8,  defaultQty: 1, energyClass: 'A', tip: 'Enable power-save mode when on battery.' },
  { id: 'desktop',   name: 'Desktop Computer',   emoji: '🖥️', watt: 250,  defaultHrs: 6,  defaultQty: 1, energyClass: 'C', tip: 'Switch to laptop to save 75% on computing power.' },
  { id: 'mobile',    name: 'Mobile Charger',      emoji: '📱', watt: 5,    defaultHrs: 3,  defaultQty: 3, energyClass: 'A', tip: 'Unplug charger when not in use to avoid phantom load.' },
  { id: 'induction', name: 'Induction Cooktop',  emoji: '🔥', watt: 1800, defaultHrs: 1.5,defaultQty: 1, energyClass: 'B', tip: 'Induction is 90% efficient vs 55% for gas — great choice.' },
  { id: 'kettle',    name: 'Electric Kettle',     emoji: '☕', watt: 1500, defaultHrs: 0.5,defaultQty: 1, energyClass: 'B', tip: 'Boil only the water you need.' },
  { id: 'pump',      name: 'Water Pump',          emoji: '💧', watt: 750,  defaultHrs: 1,  defaultQty: 1, energyClass: 'C', tip: 'Install pressure tank to reduce pump cycles.' },
  { id: 'iron',      name: 'Clothes Iron',        emoji: '🧺', watt: 1000, defaultHrs: 0.5,defaultQty: 1, energyClass: 'C', tip: 'Iron in batches. Use steam mode for wrinkle-free results.' },
  { id: 'mixer',     name: 'Mixer Grinder',       emoji: '🥤', watt: 500,  defaultHrs: 0.3,defaultQty: 1, energyClass: 'B', tip: 'Grind in short bursts to protect motor & save energy.' },
  { id: 'ro',        name: 'RO Water Purifier',   emoji: '🚰', watt: 25,   defaultHrs: 4,  defaultQty: 1, energyClass: 'A', tip: 'Run RO during off-peak hours. Clean filter every 3 months.' },
  { id: 'wifi',      name: 'WiFi Router',         emoji: '📡', watt: 10,   defaultHrs: 24, defaultQty: 1, energyClass: 'A', tip: 'Use a smart plug timer to shut off at night.' },
  { id: 'exhaust',   name: 'Exhaust Fan',         emoji: '💨', watt: 40,   defaultHrs: 4,  defaultQty: 2, energyClass: 'A', tip: 'Clean blades monthly to maintain airflow efficiency.' },
];

const REF_AVG_HRS = { fan:8, bulb:6, tube:5, fridge:24, tv:5, ac:6, washer:1, microwave:0.5, geyser:1, laptop:8, desktop:6, mobile:3, induction:1.5, kettle:0.5, pump:1, iron:0.5, mixer:0.3, ro:4, wifi:24, exhaust:4 };

// ══════════════════════════════════════════════════════════════
// APP STATE
// ══════════════════════════════════════════════════════════════
let state = {
  appliances: [],       // [{id, name, emoji, watt, qty, hrs, energyClass, tip}]
  rate: 7,
  solarCostPerKW: 70000,
  windCostPerKW: 85000,
  results: null,
  barChart: null,
  doughnutChart: null,
};

let customIdCounter = 100;

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initNavbar();
  initParticles();
  initRevealObserver();
  initAnimatedCounters();
  setDefaultMonth();
  buildApplianceTable();
  buildRefTable();
  injectSvgDefs();
  handleResize();
  window.addEventListener('resize', handleResize);
});

// ── Loader ──
function initLoader() {
  const fill = document.getElementById('loaderFill');
  const overlay = document.getElementById('loader');
  let pct = 0;
  const iv = setInterval(() => {
    pct += Math.random() * 18;
    if (pct >= 100) { pct = 100; clearInterval(iv); }
    fill.style.width = pct + '%';
    if (pct === 100) {
      setTimeout(() => overlay.classList.add('hidden'), 400);
    }
  }, 120);
}

// ── SVG gradient for score ring ──
function injectSvgDefs() {
  const svg = document.querySelector('.score-svg');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#014D40"/>
      <stop offset="100%" stop-color="#00c896"/>
    </linearGradient>`;
  svg.prepend(defs);
}

// ── Default Month ──
function setDefaultMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  document.getElementById('analysisMonth').value = `${y}-${m}`;
}

// ── Navbar ──
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
    updateActiveLink();
  });

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    });
  });
}

function updateActiveLink() {
  const sections = ['home','analyzer','dashboard','insights','export'];
  let current = 'home';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 120) current = id;
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.section === current);
  });
}

// ── Particles ──
function initParticles() {
  const container = document.getElementById('heroParticles');
  for (let i = 0; i < 25; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      bottom: ${Math.random() * 20}%;
      width: ${2 + Math.random() * 4}px;
      height: ${2 + Math.random() * 4}px;
      animation-duration: ${6 + Math.random() * 10}s;
      animation-delay: ${Math.random() * 8}s;
      opacity: ${0.3 + Math.random() * 0.5};
    `;
    container.appendChild(p);
  }
}

// ── Reveal Observer ──
function initRevealObserver() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal, .reveal-right').forEach(el => observer.observe(el));
}

// ── Animated Counters ──
function initAnimatedCounters() {
  const nums = document.querySelectorAll('.stat-num');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target, parseInt(e.target.dataset.target));
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });
  nums.forEach(n => obs.observe(n));
}

function animateCounter(el, target) {
  let start = 0;
  const duration = 1800;
  const step = timestamp => {
    if (!step.start) step.start = timestamp;
    const progress = Math.min((timestamp - step.start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(ease * target);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ── Handle Resize ──
function handleResize() {
  if (state.barChart) state.barChart.resize();
  if (state.doughnutChart) state.doughnutChart.resize();
}

// ══════════════════════════════════════════════════════════════
// APPLIANCE TABLE BUILDER
// ══════════════════════════════════════════════════════════════
function buildApplianceTable() {
  state.appliances = APPLIANCE_DB.map(a => ({
    ...a,
    qty: a.defaultQty,
    hrs: a.defaultHrs,
  }));
  renderApplianceRows();
}

function renderApplianceRows() {
  const tbody = document.getElementById('applianceBody');
  tbody.innerHTML = '';
  state.appliances.forEach((ap, idx) => {
    const row = document.createElement('tr');
    row.id = `row-${ap.id}`;
    const kwhDay = computeKwhDay(ap.watt, ap.qty, ap.hrs);
    const kwhMonth = +(kwhDay * 30).toFixed(2);
    const cost = +(kwhMonth * state.rate).toFixed(2);
    row.innerHTML = `
      <td>
        <div class="appliance-name">
          <span class="appliance-emoji" title="${ap.tip || ''}">${ap.emoji}</span>
          <span>${ap.name}</span>
        </div>
      </td>
      <td><span class="watt-badge">${ap.watt}W</span></td>
      <td>
        <input type="number" class="num-input" value="${ap.qty}" min="0" max="99"
          oninput="updateAppliance(${idx},'qty',this.value)"
          onmouseover="this.title='Quantity of ${ap.name}'" />
      </td>
      <td>
        <input type="number" class="num-input" value="${ap.hrs}" min="0" max="24" step="0.5"
          oninput="updateAppliance(${idx},'hrs',this.value)"
          onmouseover="this.title='Hours per day for ${ap.name}'" />
      </td>
      <td><span class="calc-val" id="kwhDay-${idx}">${kwhDay} kWh</span></td>
      <td><span class="calc-val" id="kwhMonth-${idx}">${kwhMonth} kWh</span></td>
      <td><span class="calc-val" id="cost-${idx}">₹${formatNum(cost)}</span></td>
      <td>
        <button class="remove-btn" onclick="removeAppliance(${idx})" title="Remove appliance">✕</button>
      </td>
    `;
    tbody.appendChild(row);
  });
  updateTotals();
}

function computeKwhDay(watt, qty, hrs) {
  return +((watt * qty * hrs) / 1000).toFixed(3);
}

function updateAppliance(idx, field, value) {
  const val = parseFloat(value) || 0;
  state.appliances[idx][field] = val;
  const ap = state.appliances[idx];
  const kwhDay = computeKwhDay(ap.watt, ap.qty, ap.hrs);
  const kwhMonth = +(kwhDay * 30).toFixed(2);
  const cost = +(kwhMonth * state.rate).toFixed(2);
  const el = v => document.getElementById(v + '-' + idx);
  if (el('kwhDay')) el('kwhDay').textContent = kwhDay + ' kWh';
  if (el('kwhMonth')) el('kwhMonth').textContent = kwhMonth + ' kWh';
  if (el('cost')) el('cost').textContent = '₹' + formatNum(cost);
  updateTotals();
}

function removeAppliance(idx) {
  if (confirm(`Remove "${state.appliances[idx].name}" from the list?`)) {
    state.appliances.splice(idx, 1);
    renderApplianceRows();
    showToast('Appliance removed.', 'warn', '🗑');
  }
}

function addCustomAppliance() {
  const name = prompt('Enter appliance name:');
  if (!name || !name.trim()) return;
  const watt = parseFloat(prompt('Enter wattage (W):'));
  if (!watt || isNaN(watt) || watt <= 0) { alert('Invalid wattage.'); return; }
  state.appliances.push({
    id: 'custom_' + (++customIdCounter),
    name: name.trim(),
    emoji: '🔌',
    watt: watt,
    qty: 1,
    hrs: 1,
    energyClass: 'C',
    tip: 'Custom appliance. Monitor its usage carefully.',
  });
  renderApplianceRows();
  showToast(`"${name.trim()}" added!`, 'success', '✅');
}

function updateTotals() {
  let totalKwhDay = 0;
  state.appliances.forEach(ap => { totalKwhDay += computeKwhDay(ap.watt, ap.qty, ap.hrs); });
  const totalKwhMonth = +(totalKwhDay * 30).toFixed(2);
  const totalKwhYear = +(totalKwhDay * 365).toFixed(2);
  const totalBill = +(totalKwhMonth * state.rate).toFixed(2);

  document.getElementById('totalDaily').textContent = totalKwhDay.toFixed(2) + ' kWh';
  document.getElementById('totalMonthly').textContent = totalKwhMonth + ' kWh';
  document.getElementById('totalYearly').textContent = totalKwhYear + ' kWh';
  document.getElementById('totalBill').textContent = '₹' + formatNum(totalBill);

  // Update renewable mini stats
  updateRenewableStats(totalKwhMonth);
}

function updateRenewableStats(monthlyKwh) {
  if (!monthlyKwh) return;
  const solarKW = +(monthlyKwh / 120).toFixed(2);
  const windKW = +(monthlyKwh / 150).toFixed(2);
  const solarCost = Math.round(solarKW * state.solarCostPerKW);
  const windCost = Math.round(windKW * state.windCostPerKW);
  const solarGen = Math.round(solarKW * 1400 * 0.875);
  const windGen = Math.round(windKW * 1800 * 0.875);

  setText('solarKW', solarKW + ' kW');
  setText('solarCost', '₹' + formatNum(solarCost));
  setText('solarGen', formatNum(solarGen) + ' kWh');
  setText('windKW', windKW + ' kW');
  setText('windCost', '₹' + formatNum(windCost));
  setText('windGen', formatNum(windGen) + ' kWh');
}

// ══════════════════════════════════════════════════════════════
// RATE / COST CONTROLS
// ══════════════════════════════════════════════════════════════
function updateRateDisplay(val) {
  state.rate = parseFloat(val);
  document.getElementById('rateDisplay').textContent = '₹' + parseFloat(val).toFixed(2) + '/kWh';
  updateTotals();
}

function updateSolarCost(val) {
  state.solarCostPerKW = parseInt(val);
  document.getElementById('solarCostDisplay').textContent = '₹' + formatNum(parseInt(val));
  updateTotals();
}

function updateWindCost(val) {
  state.windCostPerKW = parseInt(val);
  document.getElementById('windCostDisplay').textContent = '₹' + formatNum(parseInt(val));
  updateTotals();
}

// ══════════════════════════════════════════════════════════════
// MAIN ANALYSIS ENGINE
// ══════════════════════════════════════════════════════════════
function runAnalysis() {
  // Gather data
  const householdName = document.getElementById('householdName').value.trim() || 'My Home';
  const rate = state.rate;

  // Compute per-appliance
  const appData = state.appliances.map(ap => {
    const kwhDay = computeKwhDay(ap.watt, ap.qty, ap.hrs);
    const kwhMonth = +(kwhDay * 30).toFixed(3);
    const kwhYear = +(kwhDay * 365).toFixed(3);
    const monthlyCost = +(kwhMonth * rate).toFixed(2);
    return { ...ap, kwhDay, kwhMonth, kwhYear, monthlyCost };
  }).filter(ap => ap.kwhMonth > 0);

  if (appData.length === 0) {
    alert('Please add at least one appliance with hours > 0 to run analysis.');
    return;
  }

  const totalKwhDay = +appData.reduce((s, a) => s + a.kwhDay, 0).toFixed(3);
  const totalKwhMonth = +(totalKwhDay * 30).toFixed(2);
  const totalKwhYear = +(totalKwhDay * 365).toFixed(2);
  const monthlyBill = +(totalKwhMonth * rate).toFixed(2);
  const yearlyBill = +(monthlyBill * 12).toFixed(2);

  // Solar sizing
  const solarKW = +(totalKwhMonth / 120).toFixed(3);
  const solarInstallCost = Math.round(solarKW * state.solarCostPerKW);
  const solarGenYear = Math.round(solarKW * 1400 * 0.875);

  // Wind sizing
  const windKW = +(totalKwhMonth / 150).toFixed(3);
  const windInstallCost = Math.round(windKW * state.windCostPerKW);
  const windGenYear = Math.round(windKW * 1800 * 0.875);

  // Post-solar bill (10% of original)
  const newMonthlyBill = +(monthlyBill * 0.10).toFixed(2);
  const newYearlyBill = +(newMonthlyBill * 12).toFixed(2);
  const monthlySaving = +(monthlyBill - newMonthlyBill).toFixed(2);
  const yearlySaving = +(monthlySaving * 12).toFixed(2);

  // Payback
  const paybackYears = +(solarInstallCost / yearlySaving).toFixed(1);
  const roiPercent = +((yearlySaving / solarInstallCost) * 100).toFixed(1);

  // Profit model
  const saving5yr = +(yearlySaving * 5).toFixed(2);
  const saving10yr = +(yearlySaving * 10).toFixed(2);
  const netProfit5 = +(saving5yr - solarInstallCost).toFixed(2);
  const netProfit10 = +(saving10yr - solarInstallCost).toFixed(2);

  // Efficiency score
  const effScore = computeEfficiencyScore(totalKwhMonth, appData);
  const effCategory = getEffCategory(totalKwhMonth);
  const effTag = getEffTag(totalKwhMonth);

  // Top culprits
  const sorted = [...appData].sort((a, b) => b.kwhMonth - a.kwhMonth);
  const top3 = sorted.slice(0, 3);

  const results = {
    householdName, rate, appData,
    totalKwhDay, totalKwhMonth, totalKwhYear,
    monthlyBill, yearlyBill,
    solarKW, solarInstallCost, solarGenYear,
    windKW, windInstallCost, windGenYear,
    newMonthlyBill, newYearlyBill,
    monthlySaving, yearlySaving,
    paybackYears, roiPercent,
    saving5yr, saving10yr, netProfit5, netProfit10,
    effScore, effCategory, effTag,
    top3,
    analysisDate: new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }),
  };

  state.results = results;

  // Send to backend (fire-and-forget, results already computed locally)
  sendToBackend(results);

  // Update UI
  updateDashboard(results);
  updateInsights(results);
  updateExport(results);

  showToast('Analysis complete!', 'success', '⚡');
  setTimeout(() => {
    document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
  }, 400);
}

// ── Backend call ──
function sendToBackend(results) {
  const payload = {
    household: results.householdName,
    monthly_kwh: results.totalKwhMonth,
    rate: results.rate,
    monthly_bill: results.monthlyBill,
    solar_kw: results.solarKW,
    wind_kw: results.windKW,
    efficiency_score: results.effScore,
  };

  fetch('/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  .then(res => res.json())
  .then(data => console.log('Backend confirmation:', data))
  .catch(() => console.log('Backend offline — running in standalone mode.'));
}

// ══════════════════════════════════════════════════════════════
// EFFICIENCY ENGINE
// ══════════════════════════════════════════════════════════════
function computeEfficiencyScore(monthlyKwh, appData) {
  // 1. Consumption score (lower = better)
  let consumptionScore = 100 - Math.min(100, (monthlyKwh / 600) * 100);

  // 2. Peak load factor
  const totalWatt = appData.reduce((s, a) => s + a.watt * a.qty, 0);
  let peakScore = 100 - Math.min(100, (totalWatt / 8000) * 100);

  // 3. Device diversity (more diverse = better managed)
  const diversityScore = Math.min(100, (appData.length / 12) * 100);

  // 4. Renewable readiness (more high-class devices = more readiness)
  const aCount = appData.filter(a => a.energyClass === 'A').length;
  const renewScore = Math.min(100, (aCount / appData.length) * 100 + 20);

  const overall = Math.round((consumptionScore * 0.4) + (peakScore * 0.25) + (diversityScore * 0.15) + (renewScore * 0.2));
  return Math.max(5, Math.min(100, overall));
}

function getEffCategory(monthlyKwh) {
  if (monthlyKwh < 100) return 'Low Usage';
  if (monthlyKwh < 200) return 'Moderate Usage';
  if (monthlyKwh < 400) return 'High Usage';
  return 'Critical Usage';
}

function getEffTag(monthlyKwh) {
  if (monthlyKwh < 100) return 'Optimized Home 🏅';
  if (monthlyKwh < 200) return 'Balanced Household ✅';
  if (monthlyKwh < 400) return 'Energy-Intensive Household ⚠️';
  return 'High Energy Risk Zone 🔴';
}

// ══════════════════════════════════════════════════════════════
// DASHBOARD UPDATE
// ══════════════════════════════════════════════════════════════
function updateDashboard(r) {
  // KPIs
  setText('kpiMonthly', formatNum(r.totalKwhMonth) + ' kWh');
  setText('kpiMonthlyYr', formatNum(r.totalKwhYear) + ' kWh / year');
  setText('kpiBill', '₹' + formatNum(r.monthlyBill));
  setText('kpiBillYr', '₹' + formatNum(r.yearlyBill) + ' / year');
  setText('kpiNewBill', '₹' + formatNum(r.newMonthlyBill));
  setText('kpiSaving', '₹' + formatNum(r.monthlySaving) + ' saved/month');
  setText('kpiPayback', r.paybackYears + ' yrs');
  setText('kpiROI', r.roiPercent + '% ROI/year');

  // Charts
  buildBarChart(r.appData);
  buildDoughnutChart(r.appData);

  // Comparison
  setText('cmpBefore1', '₹' + formatNum(r.monthlyBill));
  setText('cmpBefore2', '₹' + formatNum(r.yearlyBill));
  setText('cmpBefore3', '₹' + formatNum(+(r.yearlyBill * 5).toFixed(0)));
  setText('cmpBefore4', '₹' + formatNum(+(r.yearlyBill * 10).toFixed(0)));
  setText('cmpAfter1', '₹' + formatNum(r.newMonthlyBill));
  setText('cmpAfter2', '₹' + formatNum(r.newYearlyBill));
  setText('cmpAfter3', '₹' + formatNum(+(r.newYearlyBill * 5).toFixed(0) + r.solarInstallCost));
  setText('cmpAfter4', '₹' + formatNum(+(r.newYearlyBill * 10).toFixed(0) + r.solarInstallCost));

  // Profits
  setText('netProfit5', (r.netProfit5 >= 0 ? '+₹' : '-₹') + formatNum(Math.abs(r.netProfit5)));
  setText('netProfit10', (r.netProfit10 >= 0 ? '+₹' : '-₹') + formatNum(Math.abs(r.netProfit10)));

  // Projections
  setText('proj1m', '₹' + formatNum(r.monthlyBill));
  setText('proj1y', '₹' + formatNum(r.yearlyBill));
  setText('proj5y', '+₹' + formatNum(r.saving5yr));
  setText('proj10y', '+₹' + formatNum(r.saving10yr));
}

function buildBarChart(appData) {
  const ctx = document.getElementById('barChart').getContext('2d');
  if (state.barChart) state.barChart.destroy();

  const labels = appData.map(a => a.emoji + ' ' + a.name);
  const values = appData.map(a => a.kwhMonth);
  const maxVal = Math.max(...values);
  const colors = values.map(v => {
    const ratio = v / maxVal;
    if (ratio > 0.7) return 'rgba(255,77,109,0.8)';
    if (ratio > 0.4) return 'rgba(247,183,49,0.8)';
    return 'rgba(0,200,150,0.8)';
  });

  state.barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'kWh/Month',
        data: values,
        backgroundColor: colors,
        borderColor: colors.map(c => c.replace('0.8', '1')),
        borderWidth: 1,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2.2,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.parsed.y.toFixed(2)} kWh/month`,
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#4a7a5e', font: { size: 10 }, maxRotation: 45 },
          grid: { color: 'rgba(0,200,150,0.06)' }
        },
        y: {
          ticks: { color: '#4a7a5e', font: { size: 10 } },
          grid: { color: 'rgba(0,200,150,0.08)' }
        }
      }
    }
  });
}

function buildDoughnutChart(appData) {
  const ctx = document.getElementById('doughnutChart').getContext('2d');
  if (state.doughnutChart) state.doughnutChart.destroy();

  const sorted = [...appData].sort((a, b) => b.kwhMonth - a.kwhMonth).slice(0, 8);
  const labels = sorted.map(a => a.emoji + ' ' + a.name);
  const values = sorted.map(a => a.kwhMonth);
  const palette = [
    '#00c896','#014D40','#f7b731','#4fc3f7','#ff8fa3',
    '#a8e6cf','#ffd700','#80cbc4'
  ];

  state.doughnutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: palette,
        borderColor: '#010f09',
        borderWidth: 3,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 1.1,
      cutout: '60%',
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: '#8fb59e', font: { size: 10 }, boxWidth: 12, padding: 8 }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed.toFixed(2)} kWh`,
          }
        }
      }
    }
  });
}

// ══════════════════════════════════════════════════════════════
// INSIGHTS UPDATE
// ══════════════════════════════════════════════════════════════
function updateInsights(r) {
  // Efficiency ring
  const circumference = 2 * Math.PI * 52;
  const fill = document.getElementById('scoreFill');
  const offset = circumference - (r.effScore / 100) * circumference;
  fill.style.strokeDasharray = circumference;
  fill.style.strokeDashoffset = offset;
  fill.style.stroke = 'url(#scoreGradient)';

  animateCounter(document.getElementById('effScore'), r.effScore);
  setText('effCategory', r.effCategory);
  setText('effBadge', r.effTag);

  // Bar scores
  const consumptionScore = Math.round(Math.max(0, 100 - (r.totalKwhMonth / 600) * 100));
  const peakScore = Math.round(Math.max(0, 100 - (r.appData.reduce((s,a)=>s+a.watt*a.qty,0)/8000)*100));
  const diversityScore = Math.round(Math.min(100, (r.appData.length/12)*100));
  const aCount = r.appData.filter(a=>a.energyClass==='A').length;
  const renewScore = Math.round(Math.min(100, (aCount/r.appData.length)*100+20));

  setBarPct('barConsumption', consumptionScore);
  setBarPct('barPeak', peakScore);
  setBarPct('barDiversity', diversityScore);
  setBarPct('barRenew', renewScore);

  // Culprit devices
  const grid = document.getElementById('culpritGrid');
  grid.innerHTML = '';
  const total = r.totalKwhMonth;
  r.top3.forEach((ap, i) => {
    const pct = +((ap.kwhMonth / total) * 100).toFixed(1);
    const ranks = ['#1 TOP CULPRIT', '#2 HIGH USAGE', '#3 NOTABLE'];
    const card = document.createElement('div');
    card.className = 'culprit-card';
    card.innerHTML = `
      <div class="culprit-rank">${ranks[i]}</div>
      <div class="culprit-name">${ap.emoji} ${ap.name}</div>
      <div class="culprit-bar-track">
        <div class="culprit-bar-fill" style="width:${pct}%"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
        <span class="culprit-pct">${pct}%</span>
        <span class="culprit-kwh">${ap.kwhMonth.toFixed(1)} kWh/mo</span>
      </div>
      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:8px">₹${formatNum(ap.monthlyCost)}/month</div>
    `;
    grid.appendChild(card);
  });

  // Smart suggestions
  const list = document.getElementById('suggestionsList');
  list.innerHTML = '';
  const suggestions = generateSuggestions(r);
  suggestions.forEach(sug => {
    const item = document.createElement('div');
    item.className = 'suggestion-item';
    item.innerHTML = `
      <div class="sug-icon">${sug.icon}</div>
      <div class="sug-body">
        <h5>${sug.title}</h5>
        <p>${sug.desc}</p>
      </div>
      <div class="sug-save">${sug.save}</div>
    `;
    list.appendChild(item);
  });

  // Alert system
  const alertPanel = document.getElementById('alertPanel');
  if (r.totalKwhMonth > 300) {
    alertPanel.style.display = 'block';
    setText('alertTitle', r.totalKwhMonth > 500 ? '🔴 Critical Energy Consumption Alert' : '⚠️ High Energy Consumption Alert');
    setText('alertMsg', `${r.householdName} is consuming ${formatNum(r.totalKwhMonth)} kWh/month, which is ${getEffCategory(r.totalKwhMonth).toLowerCase()}. Immediate action recommended to reduce bills and carbon footprint.`);
  } else {
    alertPanel.style.display = 'none';
  }
}

function generateSuggestions(r) {
  const suggestions = [];
  const culprit = r.top3[0];

  // Suggestion 1: Reduce top culprit hours
  if (culprit.hrs > 2) {
    const reducedHrs = Math.max(1, culprit.hrs - 2);
    const savedKwh = computeKwhDay(culprit.watt, culprit.qty, 2) * 30;
    const savedRs = +(savedKwh * r.rate).toFixed(0);
    suggestions.push({
      icon: '⏰',
      title: `Reduce ${culprit.name} usage by 2 hours/day`,
      desc: `Currently consuming ${culprit.kwhMonth.toFixed(1)} kWh/month. Reducing to ${reducedHrs}h/day yields immediate bill reduction.`,
      save: `Save ₹${formatNum(savedRs)}/mo`,
    });
  }

  // Suggestion 2: Solar installation
  suggestions.push({
    icon: '☀',
    title: `Install ${r.solarKW} kW Solar System`,
    desc: `Total installation cost ₹${formatNum(r.solarInstallCost)}. Payback period: ${r.paybackYears} years. After payback, pure profit.`,
    save: `Save ₹${formatNum(r.monthlySaving)}/mo`,
  });

  // Suggestion 3: AC optimization (if AC present)
  const ac = r.appData.find(a => a.id === 'ac');
  if (ac) {
    const savedRs = Math.round(ac.kwhMonth * 0.15 * r.rate);
    suggestions.push({
      icon: '❄️',
      title: 'Set AC to 24°C instead of 18–20°C',
      desc: 'Each 1°C increase reduces AC energy consumption by ~6%. Using 24°C vs 20°C saves ~24% on AC bills.',
      save: `Save ₹${formatNum(savedRs)}/mo`,
    });
  }

  // Suggestion 4: Geyser solar
  const geyser = r.appData.find(a => a.id === 'geyser');
  if (geyser) {
    suggestions.push({
      icon: '🚿',
      title: 'Replace Electric Geyser with Solar Water Heater',
      desc: `Water geyser is consuming ₹${formatNum(geyser.monthlyCost)}/month. A solar heater (₹15,000–₹25,000) pays back in 2–3 years.`,
      save: `Save ₹${formatNum(geyser.monthlyCost)}/mo`,
    });
  }

  // Suggestion 5: LED upgrade
  const tube = r.appData.find(a => a.id === 'tube');
  if (tube && tube.qty > 0) {
    const saved = +(computeKwhDay(tube.watt, tube.qty, tube.hrs) * 30 * 0.6 * r.rate).toFixed(0);
    suggestions.push({
      icon: '💡',
      title: `Replace ${tube.qty} Tube Light(s) with LED Strips`,
      desc: 'LED strips produce same lumens at 60% less wattage. One-time cost ₹800–₹1,500 per light.',
      save: `Save ₹${formatNum(saved)}/mo`,
    });
  }

  // Suggestion 6: Off-peak timing
  suggestions.push({
    icon: '🕐',
    title: 'Shift High-Load Appliances to Off-Peak Hours',
    desc: 'Run washing machine, water pump, and iron between 10 PM – 6 AM to reduce peak load and potential ToD tariff savings.',
    save: 'Reduce peak load',
  });

  return suggestions.slice(0, 6);
}

function setBarPct(id, val) {
  const fill = document.getElementById(id);
  const valEl = document.getElementById(id + 'Val');
  if (fill) setTimeout(() => { fill.style.width = val + '%'; }, 200);
  if (valEl) valEl.textContent = val + '%';
}

// ══════════════════════════════════════════════════════════════
// EXPORT
// ══════════════════════════════════════════════════════════════
function updateExport(r) {
  const grid = document.getElementById('snapshotGrid');
  grid.innerHTML = '';
  const items = [
    ['Household', r.householdName],
    ['Analysis Date', r.analysisDate],
    ['Monthly kWh', formatNum(r.totalKwhMonth) + ' kWh'],
    ['Monthly Bill', '₹' + formatNum(r.monthlyBill)],
    ['Solar System', r.solarKW + ' kW'],
    ['Install Cost', '₹' + formatNum(r.solarInstallCost)],
    ['Monthly Saving', '₹' + formatNum(r.monthlySaving)],
    ['Payback Period', r.paybackYears + ' years'],
    ['Efficiency Score', r.effScore + '/100'],
    ['Energy Category', r.effCategory],
    ['10-Year Profit', '₹' + formatNum(r.netProfit10)],
    ['5-Year Profit', '₹' + formatNum(r.netProfit5)],
  ];
  items.forEach(([label, val]) => {
    const div = document.createElement('div');
    div.className = 'snapshot-item';
    div.innerHTML = `<span>${label}</span><strong>${val}</strong>`;
    grid.appendChild(div);
  });
}

function exportExcel() {
  if (!state.results) {
    alert('Please run an analysis first before exporting.');
    return;
  }

  const r = state.results;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Appliance Inventory
  const appRows = [
    ['Appliance', 'Wattage (W)', 'Quantity', 'Hours/Day', 'kWh/Day', 'kWh/Month', 'kWh/Year', 'Monthly Cost (₹)', 'Energy Class']
  ];
  r.appData.forEach(ap => {
    appRows.push([ap.name, ap.watt, ap.qty, ap.hrs, ap.kwhDay, ap.kwhMonth, ap.kwhYear, ap.monthlyCost, ap.energyClass]);
  });
  appRows.push([]);
  appRows.push(['', '', '', '', 'TOTAL:', r.totalKwhDay.toFixed(3), r.totalKwhMonth, r.monthlyBill, '']);
  const ws1 = XLSX.utils.aoa_to_sheet(appRows);
  XLSX.utils.book_append_sheet(wb, ws1, 'Appliance Inventory');

  // Sheet 2: Financial Analysis
  const finRows = [
    ['WattWise — Financial Analysis Report'],
    ['Household:', r.householdName],
    ['Date:', r.analysisDate],
    ['Electricity Rate:', '₹' + r.rate + '/kWh'],
    [],
    ['── CONSUMPTION SUMMARY ──'],
    ['Daily Consumption', r.totalKwhDay + ' kWh'],
    ['Monthly Consumption', r.totalKwhMonth + ' kWh'],
    ['Yearly Consumption', r.totalKwhYear + ' kWh'],
    [],
    ['── BILLING ──'],
    ['Monthly Bill (Current)', '₹' + r.monthlyBill],
    ['Yearly Bill (Current)', '₹' + r.yearlyBill],
    ['Monthly Bill (After Solar)', '₹' + r.newMonthlyBill],
    ['Yearly Bill (After Solar)', '₹' + r.newYearlyBill],
    ['Monthly Savings', '₹' + r.monthlySaving],
    ['Yearly Savings', '₹' + r.yearlySaving],
    [],
    ['── ROI ──'],
    ['Solar System Size', r.solarKW + ' kW'],
    ['Solar Installation Cost', '₹' + r.solarInstallCost],
    ['Solar Generation/Year', r.solarGenYear + ' kWh'],
    ['Payback Period', r.paybackYears + ' years'],
    ['ROI per Year', r.roiPercent + '%'],
    ['5-Year Net Profit', '₹' + r.netProfit5],
    ['10-Year Net Profit', '₹' + r.netProfit10],
    [],
    ['── EFFICIENCY ──'],
    ['Efficiency Score', r.effScore + '/100'],
    ['Usage Category', r.effCategory],
    ['Household Tag', r.effTag],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(finRows);
  XLSX.utils.book_append_sheet(wb, ws2, 'Financial Analysis');

  // Sheet 3: Renewable Report
  const renRows = [
    ['WattWise — Renewable System Report'],
    [],
    ['── SOLAR SYSTEM ──'],
    ['Required Capacity', r.solarKW + ' kW'],
    ['Cost per kW', '₹' + formatNum(state.solarCostPerKW)],
    ['Total Installation Cost', '₹' + formatNum(r.solarInstallCost)],
    ['Annual Generation', r.solarGenYear + ' kWh'],
    ['Efficiency Factor', '87.5%'],
    [],
    ['── WIND SYSTEM ──'],
    ['Required Capacity', r.windKW + ' kW'],
    ['Cost per kW', '₹' + formatNum(state.windCostPerKW)],
    ['Total Installation Cost', '₹' + formatNum(r.windInstallCost)],
    ['Annual Generation', r.windGenYear + ' kWh'],
    ['Efficiency Factor', '87.5%'],
    [],
    ['── COMPARISON ──'],
    ['Metric', 'Solar', 'Wind'],
    ['System Size', r.solarKW + ' kW', r.windKW + ' kW'],
    ['Install Cost', '₹' + formatNum(r.solarInstallCost), '₹' + formatNum(r.windInstallCost)],
    ['Generation/Year', r.solarGenYear + ' kWh', r.windGenYear + ' kWh'],
    ['Recommendation', 'Best for rooftop', 'Best for open areas'],
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(renRows);
  XLSX.utils.book_append_sheet(wb, ws3, 'Renewable Report');

  // Sheet 4: Projections
  const projRows = [
    ['WattWise — Cost Projection Timeline'],
    [],
    ['Period', 'Without Solar (₹)', 'With Solar (₹)', 'Net Savings (₹)', 'Remarks'],
  ];
  [1,2,3,5,7,10].forEach(yr => {
    const withoutSolar = Math.round(r.yearlyBill * yr);
    const withSolar = Math.round(r.newYearlyBill * yr + r.solarInstallCost);
    const net = withoutSolar - withSolar;
    projRows.push([
      yr + (yr===1?' Year':' Years'),
      withoutSolar, withSolar, net,
      yr <= r.paybackYears ? 'Recovering cost' : 'Profit zone ✓'
    ]);
  });
  const ws4 = XLSX.utils.aoa_to_sheet(projRows);
  XLSX.utils.book_append_sheet(wb, ws4, 'Projections');

  // Export
  const fileName = `WattWise_Report_${r.householdName.replace(/\s+/g,'_')}_${new Date().getFullYear()}.xlsx`;
  XLSX.writeFile(wb, fileName);
  showToast('Excel report downloaded! Password: 0101', 'success', '📥');
}

function printSummary() {
  if (!state.results) { alert('Run analysis first.'); return; }
  window.print();
}

function shareReport() {
  const url = window.location.href;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => showToast('Link copied to clipboard!', 'success', '🔗'));
  } else {
    showToast('Copy this URL: ' + url, 'warn', '🔗');
  }
}

// ══════════════════════════════════════════════════════════════
// REFERENCE TABLE
// ══════════════════════════════════════════════════════════════
function buildRefTable() {
  const tbody = document.getElementById('refTableBody');
  APPLIANCE_DB.forEach(ap => {
    const classMap = { A:'class-A', B:'class-B', C:'class-C', D:'class-D' };
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-size:1.3rem;text-align:center">${ap.emoji}</td>
      <td style="font-weight:500;color:var(--text-primary)">${ap.name}</td>
      <td><span class="watt-badge">${ap.watt}W</span></td>
      <td style="font-family:var(--font-mono);font-size:0.85rem;color:var(--accent-blue)">${REF_AVG_HRS[ap.id] || 2}h/day</td>
      <td><span class="energy-class ${classMap[ap.energyClass] || 'class-B'}">${ap.energyClass}</span></td>
      <td style="font-size:0.82rem;color:var(--text-muted)">${ap.tip}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ══════════════════════════════════════════════════════════════
// RESET
// ══════════════════════════════════════════════════════════════
function resetAll() {
  if (!confirm('Reset all appliance data and results?')) return;
  state.results = null;
  if (state.barChart) { state.barChart.destroy(); state.barChart = null; }
  if (state.doughnutChart) { state.doughnutChart.destroy(); state.doughnutChart = null; }

  const placeholder = ids => ids.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = '—'; });
  placeholder(['kpiMonthly','kpiMonthlyYr','kpiBill','kpiBillYr','kpiNewBill','kpiSaving','kpiPayback','kpiROI',
    'cmpBefore1','cmpBefore2','cmpBefore3','cmpBefore4','cmpAfter1','cmpAfter2','cmpAfter3','cmpAfter4',
    'netProfit5','netProfit10','proj1m','proj1y','proj5y','proj10y','effScore','effCategory','effBadge']);

  document.getElementById('culpritGrid').innerHTML = '<p class="placeholder-text">Run analysis to reveal culprit devices.</p>';
  document.getElementById('suggestionsList').innerHTML = '<p class="placeholder-text">Run analysis to generate personalized suggestions.</p>';
  document.getElementById('alertPanel').style.display = 'none';
  document.getElementById('snapshotGrid').innerHTML = '<p class="placeholder-text">Run analysis first to generate report snapshot.</p>';

  buildApplianceTable();
  showToast('All data reset.', 'warn', '🔄');
}

// ══════════════════════════════════════════════════════════════
// UTILITY
// ══════════════════════════════════════════════════════════════
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function formatNum(num) {
  if (num === undefined || num === null || isNaN(num)) return '0';
  return Number(num).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// ── Toast ──
function showToast(msg, type = 'success', icon = '✅') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-msg">${msg}</span>
    <span class="toast-close" onclick="this.parentElement.classList.add('removing');setTimeout(()=>this.parentElement.remove(),300)">✕</span>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// ══════════════════════════════════════════════════════════════
// MATH / DATE UTILITIES (Requirement: Math object, Date object, String ops)
// ══════════════════════════════════════════════════════════════
const MathUtils = {
  round2: n => Math.round(n * 100) / 100,
  clamp: (n, min, max) => Math.max(min, Math.min(max, n)),
  lerp: (a, b, t) => a + (b - a) * t,
  formatCurrency: (n, symbol = '₹') => `${symbol}${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
  formatKwh: n => `${n.toFixed(2)} kWh`,
  percentOf: (part, total) => total === 0 ? 0 : +((part / total) * 100).toFixed(1),
};

const DateUtils = {
  now: () => new Date(),
  formatDate: d => d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }),
  formatTime: d => d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' }),
  getYear: () => new Date().getFullYear(),
  getMonth: () => new Date().toLocaleString('en-IN', { month:'long' }),
};

const StringUtils = {
  capitalize: s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(),
  truncate: (s, n) => s.length > n ? s.slice(0, n) + '…' : s,
  slugify: s => s.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, ''),
  pluralize: (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`,
};

// Console info
console.log('%c⚡ WattWise Energy Intelligence System', 'color:#00c896;font-size:14px;font-weight:bold;');
console.log('%cInitialized at:', 'color:#4a7a5e', DateUtils.formatDate(DateUtils.now()), DateUtils.formatTime(DateUtils.now()));
console.log('%cAppliance database:', 'color:#4a7a5e', APPLIANCE_DB.length, 'appliances loaded.');
