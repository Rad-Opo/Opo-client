'use strict';

/* ═══════════════════════════════════════════════════════════
   OPO Brokerage — SPA Router + Dashboard Logic
   ═══════════════════════════════════════════════════════════ */

// ── Data ─────────────────────────────────────────────────
const CLIENTS = [
  { id:'OPO-10041', name:'Alexandra Reid',   email:'a.reid@opobrokerage.com',    phone:'+1 (212) 555-0191', equity:284750, deposited:142000, status:'Active',    joined:'2023-03-12', risk:'Low',    kyc:'Approved',      country:'United States' },
  { id:'OPO-10052', name:'Marcus Chen',      email:'m.chen@opobrokerage.com',    phone:'+1 (310) 555-0284', equity:157320, deposited:95000,  status:'Active',    joined:'2023-07-08', risk:'Medium', kyc:'Approved',      country:'United States' },
  { id:'OPO-10063', name:'Fatima Al-Rashid', email:'f.rashid@opobrokerage.com',  phone:'+1 (415) 555-0376', equity:92100,  deposited:60000,  status:'Pending',   joined:'2024-01-19', risk:'Low',    kyc:'Under Review',  country:'UAE'           },
  { id:'OPO-10074', name:'James Okonkwo',    email:'j.okonkwo@opobrokerage.com', phone:'+1 (646) 555-0468', equity:531400, deposited:320000, status:'Active',    joined:'2022-11-05', risk:'High',   kyc:'Approved',      country:'Nigeria'       },
  { id:'OPO-10085', name:'Sophia Müller',    email:'s.muller@opobrokerage.com',  phone:'+49 30 555-0512',   equity:38900,  deposited:25000,  status:'Suspended', joined:'2024-03-27', risk:'High',   kyc:'Under Review',  country:'Germany'       },
];

const TRANSACTIONS = [
  { date:'2026-04-08', client:'Alexandra Reid',   type:'Deposit',    amount:25000,  status:'Completed', ref:'TXN-8821' },
  { date:'2026-04-08', client:'Marcus Chen',      type:'Withdrawal', amount:8500,   status:'Completed', ref:'TXN-8822' },
  { date:'2026-04-07', client:'James Okonkwo',    type:'Deposit',    amount:100000, status:'Completed', ref:'TXN-8815' },
  { date:'2026-04-07', client:'Fatima Al-Rashid', type:'Deposit',    amount:15000,  status:'Pending',   ref:'TXN-8814' },
  { date:'2026-04-06', client:'Sophia Müller',    type:'Withdrawal', amount:5000,   status:'Pending',   ref:'TXN-8801' },
  { date:'2026-04-05', client:'Alexandra Reid',   type:'Trade Buy',  amount:42000,  status:'Completed', ref:'TXN-8790' },
  { date:'2026-04-04', client:'Marcus Chen',      type:'Trade Sell', amount:31200,  status:'Completed', ref:'TXN-8782' },
  { date:'2026-04-03', client:'James Okonkwo',    type:'Deposit',    amount:50000,  status:'Completed', ref:'TXN-8770' },
  { date:'2026-04-02', client:'Fatima Al-Rashid', type:'Deposit',    amount:10000,  status:'Failed',    ref:'TXN-8761' },
  { date:'2026-04-01', client:'Sophia Müller',    type:'Trade Buy',  amount:12000,  status:'Completed', ref:'TXN-8750' },
];

const FUNNEL = [
  { label:'Registered',     count:1248, color:'#9ECAFF' },
  { label:'KYC Submitted',  count:892,  color:'#77D8CA' },
  { label:'KYC Approved',   count:654,  color:'#6EDD8B' },
  { label:'First Deposit',  count:421,  color:'#FFC466' },
  { label:'Active Trading', count:298,  color:'#FF8A80' },
];

const DEPOSIT_CHANNELS = [
  { label:'Bank Wire',  amount:642000, pct:58, color:'#9ECAFF' },
  { label:'Crypto',     amount:312000, pct:28, color:'#77D8CA' },
  { label:'Credit Card',amount:110000, pct:10, color:'#FFC466' },
  { label:'E-Wallet',   amount:44000,  pct:4,  color:'#FF8A80' },
];

// ── Utilities ─────────────────────────────────────────────
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
const initials = s => s.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
const chipClass = s => ({
  Active: 'chip-active', Pending: 'chip-pending', Suspended: 'chip-suspended',
  Approved: 'chip-approved', 'Under Review': 'chip-review',
  Completed: 'chip-completed', Failed: 'chip-failed',
}[s] || 'chip-pending');
const today = () => new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

function animateValue(el, target, isCurrency = true, duration = 900) {
  if (!el) return;
  let start = null;
  const step = ts => {
    if (!start) start = ts;
    const p = Math.min((ts - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(target * ease);
    el.textContent = isCurrency ? fmt(cur) : cur;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ── Router ────────────────────────────────────────────────
const ROUTES = {
  clients:  { title: 'Clients',           subtitle: 'Depositing client overview & funnel',  render: renderClients  },
  history:  { title: 'Transaction History', subtitle: 'All deposits, withdrawals & trades',  render: renderHistory  },
  kyc:      { title: 'KYC Verification',  subtitle: 'Know Your Customer compliance status',  render: renderKYC      },
  settings: { title: 'Settings',          subtitle: 'Account, notifications & security',      render: renderSettings },
};

function getRoute() {
  const hash = location.hash.replace('#', '').trim() || 'clients';
  return ROUTES[hash] ? hash : 'clients';
}

function navigate(routeKey) {
  const route = ROUTES[routeKey];
  if (!route) return;

  // Update nav
  $$('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.route === routeKey);
  });

  // Update topbar
  const pageTitle = $('#page-title');
  const pageSub   = $('#page-subtitle');
  if (pageTitle) pageTitle.textContent = route.title;
  if (pageSub)   pageSub.textContent   = route.subtitle;

  // Render page
  const main = $('#main-content');
  if (main) {
    main.innerHTML = '';
    route.render(main);
  }
}

function initRouter() {
  window.addEventListener('hashchange', () => navigate(getRoute()));
  navigate(getRoute());
}

// ── Page: Clients ─────────────────────────────────────────
function renderClients(container) {
  const totalFunds   = CLIENTS.reduce((s, c) => s + c.equity, 0);
  const totalDep     = CLIENTS.reduce((s, c) => s + c.deposited, 0);
  const activeCount  = CLIENTS.filter(c => c.status === 'Active').length;
  const todayVol     = TRANSACTIONS.filter(t => t.date === '2026-04-08').reduce((s, t) => s + t.amount, 0);

  container.innerHTML = `
    <!-- Widgets -->
    <div class="widgets-grid">
      <div class="widget">
        <div class="widget-icon wi-primary">
          <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Total Managed Funds</span>
          <span class="widget-value" id="wv-funds">$0</span>
          <span class="widget-delta up">↑ 3.2% this month</span>
        </div>
      </div>
      <div class="widget">
        <div class="widget-icon wi-success">
          <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Active Accounts</span>
          <span class="widget-value" id="wv-accounts">0</span>
          <span class="widget-delta up">↑ 2 new today</span>
        </div>
      </div>
      <div class="widget">
        <div class="widget-icon wi-warning">
          <svg viewBox="0 0 24 24"><polyline points="17 11 12 6 7 11"/><line x1="12" y1="6" x2="12" y2="18"/><rect x="3" y="18" width="18" height="3" rx="1"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Total Deposited</span>
          <span class="widget-value" id="wv-deposits">$0</span>
          <span class="widget-delta flat">↔ 3 pending review</span>
        </div>
      </div>
      <div class="widget">
        <div class="widget-icon wi-tertiary">
          <svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Today's Volume</span>
          <span class="widget-value" id="wv-volume">$0</span>
          <span class="widget-delta up">↑ 8.7% vs yesterday</span>
        </div>
      </div>
    </div>

    <!-- Funnel Section -->
    <p class="section-title">Depositing Client Funnel</p>
    <div class="card">
      <div class="card-header">
        <h2>Client Acquisition Funnel</h2>
        <div class="card-header-actions">
          <span style="font-size:12px;color:var(--md-outline)">Apr 2026 · All regions</span>
        </div>
      </div>
      <div style="padding:20px">
        <div class="funnel-wrap">
          <div class="funnel-svg-container" id="funnel-svg-wrap"></div>
          <div>
            <div class="funnel-stage-list" id="funnel-list"></div>
            <div style="margin-top:20px">
              <p style="font-size:12px;font-weight:700;color:var(--md-outline);text-transform:uppercase;letter-spacing:.6px;margin-bottom:10px">Deposit Channels</p>
              <div class="deposit-bar-grid" id="channel-bars"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Clients Table -->
    <div class="card">
      <div class="card-header">
        <h2>Client Accounts</h2>
        <div class="card-header-actions filter-bar">
          <select class="md-select" id="status-filter">
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
          <button class="btn-outlined" id="export-btn">Export CSV</button>
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr>
            <th>Client</th>
            <th>Account ID</th>
            <th>Equity</th>
            <th>Deposited</th>
            <th>Status</th>
            <th>Actions</th>
          </tr></thead>
          <tbody id="clients-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  // Animate widgets
  animateValue($('#wv-funds'), totalFunds, true);
  animateValue($('#wv-accounts'), activeCount, false);
  animateValue($('#wv-deposits'), totalDep, true);
  animateValue($('#wv-volume'), todayVol, true);

  // Draw funnel
  drawFunnel($('#funnel-svg-wrap'), $('#funnel-list'));
  drawChannelBars($('#channel-bars'));

  // Render table
  renderClientRows(CLIENTS);

  // Filter
  $('#status-filter').addEventListener('change', () => {
    const v = $('#status-filter').value;
    renderClientRows(v === 'all' ? CLIENTS : CLIENTS.filter(c => c.status === v));
  });

  // Search (global)
  const si = $('#search-input');
  if (si) {
    si._handler = () => {
      const q = si.value.toLowerCase();
      renderClientRows(CLIENTS.filter(c =>
        c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
      ));
    };
    si.addEventListener('input', si._handler);
  }

  // Export
  $('#export-btn').addEventListener('click', exportCSV);
}

function renderClientRows(data) {
  const tbody = $('#clients-tbody');
  if (!tbody) return;
  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><p>No clients match your filter.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(c => `
    <tr>
      <td>
        <div class="client-cell">
          <div class="cell-avatar">${initials(c.name)}</div>
          <div>
            <div class="cell-name">${c.name}</div>
            <div class="cell-email">${c.email}</div>
          </div>
        </div>
      </td>
      <td><code style="font-size:12px;color:var(--md-outline);font-family:monospace">${c.id}</code></td>
      <td><strong>${fmt(c.equity)}</strong></td>
      <td style="color:var(--md-success)">${fmt(c.deposited)}</td>
      <td><span class="chip ${chipClass(c.status)}">${c.status}</span></td>
      <td>
        <div class="row-actions">
          <button class="act-btn act-view" onclick="openClientModal('${c.id}')">View</button>
          <button class="act-btn act-edit">Edit</button>
          <button class="act-btn ${c.status === 'Suspended' ? 'act-reinstate' : 'act-suspend'}">${c.status === 'Suspended' ? 'Reinstate' : 'Suspend'}</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ── Funnel SVG ────────────────────────────────────────────
function drawFunnel(svgWrap, listWrap) {
  if (!svgWrap || !listWrap) return;

  const W = 320, H = 300;
  const top = FUNNEL[0].count;
  const stageH = H / FUNNEL.length;
  const maxW = W * 0.92;
  const minW = W * 0.22;

  let paths = '';
  FUNNEL.forEach((stage, i) => {
    const ratio = stage.count / top;
    const w = minW + (maxW - minW) * ratio;
    const x1 = (W - w) / 2;
    const x2 = x1 + w;
    const y1 = i * stageH;
    const y2 = y1 + stageH - 2;

    const nextRatio = FUNNEL[i + 1] ? FUNNEL[i + 1].count / top : ratio * 0.7;
    const nw = minW + (maxW - minW) * nextRatio;
    const nx1 = (W - nw) / 2;
    const nx2 = nx1 + nw;

    paths += `<polygon
      points="${x1},${y1} ${x2},${y1} ${nx2},${y2} ${nx1},${y2}"
      fill="${stage.color}"
      fill-opacity=".85"
      rx="4"
    >
      <animate attributeName="fill-opacity" from="0" to=".85" dur="${0.3 + i * 0.12}s" fill="freeze"/>
    </polygon>
    <text x="${W/2}" y="${y1 + stageH/2 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0a1628">${stage.count.toLocaleString()}</text>`;
  });

  svgWrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px">
      <defs>
        <filter id="funnelShadow">
          <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity=".2"/>
        </filter>
      </defs>
      <g filter="url(#funnelShadow)">${paths}</g>
    </svg>`;

  // Stage list
  listWrap.innerHTML = FUNNEL.map((s, i) => {
    const prev = FUNNEL[i - 1];
    const convPct = prev ? ((s.count / prev.count) * 100).toFixed(1) + '%' : '—';
    const totalPct = ((s.count / FUNNEL[0].count) * 100).toFixed(1) + '%';
    return `
      <div class="funnel-stage-item">
        <span class="fsi-dot" style="background:${s.color}"></span>
        <span class="fsi-label">${s.label}</span>
        <span class="fsi-count">${s.count.toLocaleString()}</span>
        <span class="fsi-pct">${totalPct}</span>
        ${i > 0 ? `<span class="fsi-arrow">↓${convPct}</span>` : '<span class="fsi-arrow"></span>'}
      </div>`;
  }).join('');
}

function drawChannelBars(container) {
  if (!container) return;
  container.innerHTML = DEPOSIT_CHANNELS.map(ch => `
    <div class="dbar-row">
      <span class="dbar-label">${ch.label}</span>
      <div class="dbar-track">
        <div class="dbar-fill" style="width:0%;background:${ch.color}" data-pct="${ch.pct}"></div>
      </div>
      <span class="dbar-val" style="color:${ch.color}">${ch.pct}%</span>
    </div>
  `).join('');

  // Animate bars
  setTimeout(() => {
    $$('.dbar-fill', container).forEach(el => {
      el.style.width = el.dataset.pct + '%';
    });
  }, 100);
}

// ── Page: History ─────────────────────────────────────────
function renderHistory(container) {
  const deposits = TRANSACTIONS.filter(t => t.type === 'Deposit');
  const totalDep = deposits.reduce((s, t) => s + t.amount, 0);
  const pendingDep = deposits.filter(t => t.status === 'Pending').length;

  container.innerHTML = `
    <div class="widgets-grid">
      <div class="widget">
        <div class="widget-icon wi-primary">
          <svg viewBox="0 0 24 24"><polyline points="17 11 12 6 7 11"/><line x1="12" y1="6" x2="12" y2="18"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Total Deposits</span>
          <span class="widget-value" id="hv-dep">$0</span>
          <span class="widget-delta up">↑ This period</span>
        </div>
      </div>
      <div class="widget">
        <div class="widget-icon wi-success">
          <svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Transactions</span>
          <span class="widget-value" id="hv-count">0</span>
          <span class="widget-delta flat">↔ Last 10 records</span>
        </div>
      </div>
      <div class="widget">
        <div class="widget-icon wi-warning">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <div class="widget-body">
          <span class="widget-label">Pending Deposits</span>
          <span class="widget-value" id="hv-pending">0</span>
          <span class="widget-delta flat">↔ Awaiting review</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>Transaction History</h2>
        <div class="card-header-actions filter-bar">
          <select class="md-select" id="tx-type-filter">
            <option value="all">All Types</option>
            <option value="Deposit">Deposits</option>
            <option value="Withdrawal">Withdrawals</option>
            <option value="Trade Buy">Trade Buy</option>
            <option value="Trade Sell">Trade Sell</option>
          </select>
          <select class="md-select" id="tx-status-filter">
            <option value="all">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr>
            <th>Ref</th><th>Date</th><th>Client</th><th>Type</th><th>Amount</th><th>Status</th>
          </tr></thead>
          <tbody id="tx-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  animateValue($('#hv-dep'), totalDep, true);
  animateValue($('#hv-count'), TRANSACTIONS.length, false);
  animateValue($('#hv-pending'), pendingDep, false);
  renderTxRows(TRANSACTIONS);

  const applyTxFilter = () => {
    const type = $('#tx-type-filter').value;
    const status = $('#tx-status-filter').value;
    renderTxRows(TRANSACTIONS.filter(t =>
      (type === 'all' || t.type === type) &&
      (status === 'all' || t.status === status)
    ));
  };
  $('#tx-type-filter').addEventListener('change', applyTxFilter);
  $('#tx-status-filter').addEventListener('change', applyTxFilter);
}

function renderTxRows(data) {
  const tbody = $('#tx-tbody');
  if (!tbody) return;
  tbody.innerHTML = data.map(t => `
    <tr>
      <td><code style="font-size:11px;color:var(--md-outline);font-family:monospace">${t.ref}</code></td>
      <td>${t.date}</td>
      <td>${t.client}</td>
      <td><span style="font-weight:600">${t.type}</span></td>
      <td><strong style="color:${t.type === 'Withdrawal' ? 'var(--md-error)' : 'var(--md-success)'}">${t.type === 'Withdrawal' ? '-' : '+'}${fmt(t.amount)}</strong></td>
      <td><span class="chip ${chipClass(t.status)}">${t.status}</span></td>
    </tr>
  `).join('');
}

// ── Page: KYC ─────────────────────────────────────────────
function renderKYC(container) {
  const approved = CLIENTS.filter(c => c.kyc === 'Approved').length;
  const review   = CLIENTS.filter(c => c.kyc === 'Under Review').length;
  const highRisk = CLIENTS.filter(c => c.risk === 'High').length;

  container.innerHTML = `
    <div class="kyc-summary-grid">
      <div class="kyc-stat-card">
        <div class="kyc-stat-label">KYC Approved</div>
        <div class="kyc-stat-value" style="color:var(--md-success)">${approved}</div>
        <div class="kyc-stat-sub">of ${CLIENTS.length} total clients</div>
        <div class="risk-bar">
          <span style="width:${(approved/CLIENTS.length*100).toFixed()}%;background:var(--md-success)"></span>
        </div>
      </div>
      <div class="kyc-stat-card">
        <div class="kyc-stat-label">Under Review</div>
        <div class="kyc-stat-value" style="color:var(--md-warning)">${review}</div>
        <div class="kyc-stat-sub">Awaiting compliance</div>
        <div class="risk-bar">
          <span style="width:${(review/CLIENTS.length*100).toFixed()}%;background:var(--md-warning)"></span>
        </div>
      </div>
      <div class="kyc-stat-card">
        <div class="kyc-stat-label">High Risk Clients</div>
        <div class="kyc-stat-value" style="color:var(--md-error)">${highRisk}</div>
        <div class="kyc-stat-sub">Enhanced due diligence</div>
        <div class="risk-bar">
          <span style="width:${(highRisk/CLIENTS.length*100).toFixed()}%;background:var(--md-error)"></span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>KYC Verification Status</h2>
        <div class="card-header-actions">
          <select class="md-select" id="kyc-filter">
            <option value="all">All KYC Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Under Review">Under Review</option>
          </select>
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr>
            <th>Client</th><th>Country</th><th>Joined</th><th>Documents</th><th>Risk</th><th>KYC Status</th>
          </tr></thead>
          <tbody id="kyc-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  renderKycRows(CLIENTS);
  $('#kyc-filter').addEventListener('change', () => {
    const v = $('#kyc-filter').value;
    renderKycRows(v === 'all' ? CLIENTS : CLIENTS.filter(c => c.kyc === v));
  });
}

function renderKycRows(data) {
  const tbody = $('#kyc-tbody');
  if (!tbody) return;
  tbody.innerHTML = data.map(c => {
    const riskChip = { Low: 'chip-active', Medium: 'chip-pending', High: 'chip-suspended' }[c.risk] || 'chip-pending';
    return `
      <tr>
        <td>
          <div class="client-cell">
            <div class="cell-avatar">${initials(c.name)}</div>
            <div>
              <div class="cell-name">${c.name}</div>
              <div class="cell-email">${c.email}</div>
            </div>
          </div>
        </td>
        <td>${c.country}</td>
        <td>${c.joined}</td>
        <td style="font-size:12px;color:var(--md-on-surface-var)">ID · Proof of Address · Bank Stmt</td>
        <td><span class="chip ${riskChip}">${c.risk}</span></td>
        <td><span class="chip ${chipClass(c.kyc)}">${c.kyc}</span></td>
      </tr>`;
  }).join('');
}

// ── Page: Settings ────────────────────────────────────────
function renderSettings(container) {
  container.innerHTML = `
    <div class="card">
      <div class="card-header"><h2>Account Settings</h2></div>
      <div style="padding:24px">
        <div class="settings-layout">
          <div class="settings-section">
            <h3>Profile</h3>
            <label class="field-label">Full Name
              <input class="md-input" type="text" value="Alex Morgan" />
            </label>
            <label class="field-label">Email
              <input class="md-input" type="email" value="a.morgan@opobrokerage.com" />
            </label>
            <label class="field-label">Phone
              <input class="md-input" type="tel" value="+1 (212) 555-0900" />
            </label>
            <label class="field-label">Role
              <input class="md-input" type="text" value="Senior Broker" readonly />
            </label>
            <button class="btn-filled" style="margin-top:4px;width:fit-content">Save Profile</button>
          </div>

          <div class="settings-section">
            <h3>Notifications</h3>
            ${[
              ['Email Alerts', true],
              ['SMS Alerts', false],
              ['New Deposit Notify', true],
              ['KYC Status Updates', true],
              ['Trade Confirmations', false],
              ['Weekly Summary', true],
            ].map(([label, checked]) => `
              <div class="toggle-row">
                <span>${label}</span>
                <label class="toggle-switch">
                  <input type="checkbox" ${checked ? 'checked' : ''} />
                  <div class="switch-track">
                    <div class="switch-thumb"></div>
                  </div>
                </label>
              </div>
            `).join('')}
          </div>

          <div class="settings-section">
            <h3>Security</h3>
            <label class="field-label">Current Password
              <input class="md-input" type="password" placeholder="••••••••" />
            </label>
            <label class="field-label">New Password
              <input class="md-input" type="password" placeholder="Min 12 characters" />
            </label>
            <label class="field-label">Confirm Password
              <input class="md-input" type="password" placeholder="••••••••" />
            </label>
            <button class="btn-tonal" style="margin-top:4px;width:fit-content">Update Password</button>

            <h3 style="margin-top:12px">Appearance</h3>
            <div class="toggle-row">
              <span>Dark Mode</span>
              <label class="toggle-switch">
                <input type="checkbox" id="settings-dark" ${document.documentElement.dataset.theme === 'dark' ? 'checked' : ''} />
                <div class="switch-track"><div class="switch-thumb"></div></div>
              </label>
            </div>
            <div style="margin-top:8px">
              <button class="btn-outlined" style="color:var(--md-error);border-color:var(--md-error)">Sign Out</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Wire settings dark toggle to global theme
  const darkToggle = $('#settings-dark');
  if (darkToggle) {
    darkToggle.addEventListener('change', () => {
      document.documentElement.dataset.theme = darkToggle.checked ? 'dark' : 'light';
    });
  }

  // Toggle switch click propagation fix
  $$('.switch-track').forEach(track => {
    track.addEventListener('click', () => {
      const input = track.previousElementSibling;
      if (input) input.checked = !input.checked;
      if (input && input.id === 'settings-dark') {
        document.documentElement.dataset.theme = input.checked ? 'dark' : 'light';
      }
    });
  });
}

// ── Modal ─────────────────────────────────────────────────
function openClientModal(id) {
  const c = CLIENTS.find(cl => cl.id === id);
  if (!c) return;
  const scrim = $('#modal-scrim');
  $('#modal-heading').textContent = c.name;
  $('#modal-body').innerHTML = [
    ['Account ID',   `<code style="font-family:monospace;font-size:13px">${c.id}</code>`],
    ['Email',        c.email],
    ['Phone',        c.phone],
    ['Country',      c.country],
    ['Equity',       `<strong>${fmt(c.equity)}</strong>`],
    ['Deposited',    `<strong style="color:var(--md-success)">${fmt(c.deposited)}</strong>`],
    ['Status',       `<span class="chip ${chipClass(c.status)}">${c.status}</span>`],
    ['KYC',          `<span class="chip ${chipClass(c.kyc)}">${c.kyc}</span>`],
    ['Risk Level',   c.risk],
    ['Member Since', c.joined],
  ].map(([k, v]) => `
    <div class="modal-row">
      <span class="modal-key">${k}</span>
      <span class="modal-val">${v}</span>
    </div>
  `).join('');
  scrim.classList.remove('hidden');
}

function closeModal() {
  $('#modal-scrim').classList.add('hidden');
}

// ── Export CSV ────────────────────────────────────────────
function exportCSV() {
  const headers = ['Client Name','Account ID','Email','Country','Equity','Deposited','Status','KYC','Risk','Joined'];
  const rows = CLIENTS.map(c => [c.name, c.id, c.email, c.country, c.equity, c.deposited, c.status, c.kyc, c.risk, c.joined]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: `opo-clients-${new Date().toISOString().slice(0,10)}.csv` });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Theme Toggle ──────────────────────────────────────────
function initTheme() {
  const btn = $('#theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
  });
}

// ── Sidebar (mobile) ──────────────────────────────────────
function initSidebar() {
  const sidebar  = $('#sidebar');
  const overlay  = $('#sidebar-overlay');
  const hamburger = $('#hamburger');
  const closeBtn  = $('#sidebar-close');

  const open  = () => { sidebar.classList.add('open'); overlay.classList.add('show'); };
  const close = () => { sidebar.classList.remove('open'); overlay.classList.remove('show'); };

  hamburger?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  overlay?.addEventListener('click', close);

  // Close on nav click (mobile)
  $$('.nav-link').forEach(a => a.addEventListener('click', () => {
    if (window.innerWidth <= 900) close();
  }));
}

// ── Add Client Modal ──────────────────────────────────────
function initAddClient() {
  const btn = $('#topbar-cta');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const scrim = $('#modal-scrim');
    $('#modal-heading').textContent = 'Add New Client';
    $('#modal-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px">
        <label class="field-label">Full Name<input class="md-input" type="text" placeholder="e.g. John Smith" /></label>
        <label class="field-label">Email<input class="md-input" type="email" placeholder="john@email.com" /></label>
        <label class="field-label">Phone<input class="md-input" type="tel" placeholder="+1 (555) 000-0000" /></label>
        <label class="field-label">Country<input class="md-input" type="text" placeholder="United States" /></label>
        <label class="field-label">Risk Level
          <select class="md-input">
            <option value="">Select risk level</option>
            <option>Low</option><option>Medium</option><option>High</option>
          </select>
        </label>
        <div style="display:flex;gap:10px;margin-top:4px">
          <button class="btn-filled">Submit Client</button>
          <button class="btn-outlined" onclick="closeModal()">Cancel</button>
        </div>
      </div>`;
    scrim.classList.remove('hidden');
  });
}

// ── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Set date
  const sub = $('#page-subtitle');
  if (sub) sub.textContent = today();

  initTheme();
  initSidebar();
  initRouter();
  initAddClient();

  // Modal close
  $('#modal-close')?.addEventListener('click', closeModal);
  $('#modal-scrim')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
});

// Global exposes for inline onclick
window.openClientModal = openClientModal;
window.closeModal = closeModal;
