const WIRE_ITEMS = [
  { time: '15:28', tag: 'FLOW', text: 'BEL & TRENT show >2.4x institutional volume surge inside 15m Bullish OB.' },
  { time: '15:19', tag: 'F&O', text: 'NIFTY 25,600 PE adds 14.2L OI; immediate demand zone at 25,520.' },
  { time: '15:05', tag: 'MACRO', text: 'VLCC Desh Vishal carrying 2.0M bbl Arab Light approaching Jamnagar.' },
  { time: '14:48', tag: 'BLOCK', text: 'RELIANCE mitigates ₹1,330 demand block with +₹420 Cr FII inflow.' }
];

const DEFAULT_JOURNAL = [
  { id: 101, symbol: 'BEL', setup: 'Order Block', pnl: 14200, date: '2026-11-28', note: '15m Bullish OB + FVG retest' },
  { id: 102, symbol: 'TRENT', setup: 'Order Block', pnl: 18500, date: '2026-11-26', note: 'BOS continuation' },
  { id: 103, symbol: 'TCS', setup: 'Pullback', pnl: -5400, date: '2026-11-24', note: 'Stopped at sweep' },
  { id: 104, symbol: 'RELIANCE', setup: 'Order Block', pnl: 11200, date: '2026-11-20', note: 'Demand zone bounce' },
  { id: 105, symbol: 'SBIN', setup: 'Breakout', pnl: -3200, date: '2026-11-18', note: 'False breakdown' },
  { id: 106, symbol: 'LT', setup: 'Order Block', pnl: 16400, date: '2026-11-14', note: 'HTF OB + VWAP reclaim' }
];

window.state = {
  activeTab: 'orderblock',
  selectedSymbol: 'RELIANCE',
  timeframe: '15m',
  drawerFilter: 'ALL', universeFilter: 'ALL',
  drawerSearch: '',
  tankerFilter: 'ALL',
  commodityCat: 'ALL',
  liveRunning: true,
  feedMode: 'SIM',
  proxyUrl: '',
  stocks: [],
  commodities: [],
  candlesByKey: {},
  portfolio: [],
  alerts: [],
  journal: [],
  nifty: 25648.50,
  niftyPrev: 25670.00,
  bnf: 53412.20,
  bnfPrev: 53231.00
};

function saveLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function loadLocal(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
window.seededRandom = function(seed) { const x = Math.sin(seed) * 10000; return x - Math.floor(x); };

function buildStockModel(s, idx) {
  const isBull = s.obType === 'BULLISH';
  const distF = 0.003 + window.seededRandom(idx + 17) * 0.014;
  const obMid = isBull ? s.ltp * (1 - distF) : s.ltp * (1 + distF);
  const obH = s.ltp * (0.005 + window.seededRandom(idx + 31) * 0.0045);
  const obLow = +(obMid - obH / 2).toFixed(2);
  const obHigh = +(obMid + obH / 2).toFixed(2);
  const entry = isBull ? obHigh : obLow;
  const sl = isBull ? +(obLow - obH * 0.6).toFixed(2) : +(obHigh + obH * 0.6).toFixed(2);
  const risk = Math.max(0.5, Math.abs(entry - sl));
  const r1 = isBull ? +(entry + risk * 1.8).toFixed(2) : +(entry - risk * 1.8).toFixed(2);
  const r2 = isBull ? +(entry + risk * 3.1).toFixed(2) : +(entry - risk * 3.1).toFixed(2);
  const vwap = +(s.ltp * (0.997 + window.seededRandom(idx + 5) * 0.006)).toFixed(2);
  const distPct = +((Math.abs(s.ltp - obMid) / s.ltp) * 100).toFixed(2);
  let score = Math.min(98, 50 + (s.fvg ? 14 : 0) + (s.bos ? 15 : 0) + (s.sweep ? 10 : 0) + (s.volSurge >= 1.5 ? 7 : 0));
  const convDots = score >= 90 ? 5 : score >= 80 ? 4 : score >= 68 ? 3 : 2;
  return { segment: s.segment || 'EQ', isFnO: s.isFnO !== undefined ? s.isFnO : (s.segment !== 'ETF'), isMtf: s.isMtf !== undefined ? s.isMtf : true, ...s, rank: idx + 1, obLow, obHigh, obMid, entry, sl, r1, r2, vwap, distPct, confluence: score, convDots };
}

window.getCandles = function(symbol, tf) {
  const key = `${symbol}_${tf}`;
  if (window.state.candlesByKey[key]) return window.state.candlesByKey[key];
  const st = window.state.stocks.find(x => x.symbol === symbol);
  const count = 48;
  const stepVol = st.ltp * 0.003 * (tf === '5m' ? 0.6 : tf === '15m' ? 1 : tf === '1H' ? 1.7 : 2.8);
  let p = st.obMid * (st.obType === 'BULLISH' ? 1.005 : 0.995);
  const arr = [];
  for (let i = 0; i < count; i++) {
    const r = window.seededRandom(symbol.charCodeAt(0) * 11 + i * 7 + tf.length);
    const open = p;
    let d = (r - 0.48) * stepVol * 2;
    if (i === 15) d = st.obType === 'BULLISH' ? -stepVol : stepVol;
    else if (i > 15 && i <= 19) d = st.obType === 'BULLISH' ? stepVol * 1.5 : -stepVol * 1.5;
    else if (i > count - 9) d = (st.ltp - p) / (count - i + 1) + (r - 0.5) * stepVol * 0.6;
    const close = +(open + d).toFixed(2);
    const high = +(Math.max(open, close) + window.seededRandom(i + 41) * stepVol * 0.6).toFixed(2);
    const low = +(Math.min(open, close) - window.seededRandom(i + 73) * stepVol * 0.6).toFixed(2);
    arr.push({ open, high, low, close, vol: Math.round(100 + window.seededRandom(i + 9) * 200) });
    p = close;
  }
  arr[arr.length - 1].close = st.ltp;
  window.state.candlesByKey[key] = arr;
  return arr;
};

function showToast(title, msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const cls = type === 'warn' ? 'border-amber-500/40 bg-amber-950/90 text-amber-100' : 'border-emerald-500/40 bg-slate-900/95 text-slate-100';
  const el = document.createElement('div');
  el.className = `p-3 rounded-xl border shadow-lg text-xs ${cls}`;
  el.innerHTML = `<div class="font-bold">${title}</div><div class="opacity-85 mt-0.5">${msg}</div>`;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function playChime() {
  const t = document.getElementById('soundAlertToggle');
  if (t && !t.checked) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.14);
    g.gain.setValueAtTime(0.07, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.31);
  } catch (e) {}
}

function openInspector(symbol) {
  window.state.selectedSymbol = symbol;
  const st = window.state.stocks.find(x => x.symbol === symbol);
  if (!st) return;
  const isBull = st.obType === 'BULLISH';
  document.getElementById('inspSymbol').textContent = st.symbol;
  document.getElementById('inspBadge').textContent = isBull ? '▲ BULLISH' : '▼ BEARISH';
  document.getElementById('inspBadge').className = `text-[10px] font-bold px-2 py-0.5 rounded ${isBull ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`;
  document.getElementById('inspLtp').textContent = `₹${st.ltp.toFixed(2)}`;
  document.getElementById('inspRank').textContent = `#${st.rank}`;
  document.getElementById('inspOi').textContent = st.oiAction;
  document.getElementById('inspVwap').textContent = `₹${st.vwap.toFixed(2)}`;
  document.getElementById('inspSup').textContent = `${st.sl.toFixed(0)} / ${st.obLow.toFixed(0)}`;
  document.getElementById('inspConv').innerHTML = '&#9679;'.repeat(st.convDots) + '&#9675;'.repeat(5 - st.convDots);
  document.getElementById('inspDist').textContent = `${st.distPct}%`;
  document.getElementById('inspOb').textContent = `${st.obLow.toFixed(0)}–${st.obHigh.toFixed(0)}`;
  document.getElementById('inspRes').textContent = `${st.r1.toFixed(0)} / ${st.r2.toFixed(0)}`;
  document.getElementById('inspectorDrawer').classList.remove('-translate-x-full');

  const canvas = document.getElementById('inspectorCanvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(280, rect.width) * dpr;
  canvas.height = Math.max(200, rect.height) * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const W = rect.width, H = rect.height;
  const candles = window.getCandles(st.symbol, window.state.timeframe);
  const pad = { top: 14, right: 56, bottom: 18, left: 8 };
  const plotW = W - pad.left - pad.right, plotH = H - pad.top - pad.bottom;
  let minP = Math.min(...candles.map(c => c.low), st.obLow, st.sl, st.r1);
  let maxP = Math.max(...candles.map(c => c.high), st.obHigh, st.sl, st.r1);
  const rp = (maxP - minP) * 0.08 || 1; minP -= rp; maxP += rp;
  const yOf = p => pad.top + ((maxP - p) / (maxP - minP)) * plotH;
  const stepX = plotW / candles.length, cw = Math.max(3, stepX * 0.6);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = isBull ? 'rgba(16,185,129,0.18)' : 'rgba(244,63,94,0.18)';
  ctx.fillRect(pad.left, yOf(st.obHigh), plotW, Math.max(4, yOf(st.obLow) - yOf(st.obHigh)));
  [{ p: st.r1, c: '#10b981', l: 'R1' }, { p: st.entry, c: '#06b6d4', l: 'OB' }, { p: st.sl, c: '#f43f5e', l: 'SL' }].forEach(x => {
    const y = yOf(x.p); ctx.setLineDash([3, 3]); ctx.strokeStyle = x.c;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = x.c; ctx.font = '9px JetBrains Mono';
    ctx.fillText(`${x.l} ${x.p.toFixed(0)}`, W - pad.right + 4, y + 3);
  });
  const maxV = Math.max(...candles.map(c => c.vol)) || 1;
  candles.forEach((c, i) => {
    const xc = pad.left + i * stepX + stepX / 2;
    const vh = (c.vol / maxV) * (plotH * 0.18);
    ctx.fillStyle = c.close >= c.open ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.22)';
    ctx.fillRect(xc - cw / 2, pad.top + plotH - vh, cw, vh);
    const col = c.close >= c.open ? '#10b981' : '#f43f5e';
    ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(xc, yOf(c.high)); ctx.lineTo(xc, yOf(c.low)); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(xc - cw / 2, Math.min(yOf(c.open), yOf(c.close)), cw, Math.max(1.5, Math.abs(yOf(c.close) - yOf(c.open))));
  });
  // EMA 20 overlay
  let ema = candles[0].close; const kEma = 2 / 21;
  ctx.beginPath();
  candles.forEach((c, i) => {
    ema = c.close * kEma + ema * (1 - kEma);
    const xc = pad.left + i * stepX + stepX / 2, yc = yOf(ema);
    if (i === 0) ctx.moveTo(xc, yc); else ctx.lineTo(xc, yc);
  });
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.4; ctx.stroke();
}

function renderHeaderAndWire() {
  const nChg = ((window.state.nifty - window.state.niftyPrev) / window.state.niftyPrev) * 100;
  document.getElementById('niftyLtp').textContent = window.state.nifty.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nEl = document.getElementById('niftyChg');
  nEl.textContent = `${nChg >= 0 ? '+' : ''}${nChg.toFixed(2)}%`;
  nEl.className = `mono ${nChg >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const bChg = ((window.state.bnf - window.state.bnfPrev) / window.state.bnfPrev) * 100;
  document.getElementById('bnfLtp').textContent = window.state.bnf.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const bEl = document.getElementById('bnfChg');
  bEl.textContent = `${bChg >= 0 ? '+' : ''}${bChg.toFixed(2)}%`;
  bEl.className = `mono ${bChg >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  document.getElementById('miniWireFeed').innerHTML = WIRE_ITEMS.slice(0, 3).map(w => `<div><span class="mono text-amber-400 font-semibold">[${w.time}]</span> ${w.text}</div>`).join('');
  document.getElementById('fullWireList').innerHTML = WIRE_ITEMS.map(w => `<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-[#1a2335]"><span class="mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold">${w.tag} · ${w.time}</span><div class="mt-1 text-slate-300">${w.text}</div></div>`).join('');
}


async function syncFullNseUniverse() {
  const base = (window.state.proxyUrl || '').split('?')[0];
  if (!base || !base.startsWith('https://')) {
    showToast('Proxy Required', 'Paste your Cloudflare Worker URL in Live Feed first to sync 2,250+ NSE symbols.', 'warn');
    return;
  }
  showToast('Syncing Full NSE...', 'Fetching EQUITY_L, ETFs & F&O lots from NSE Archives...');
  try {
    const r = await fetch(`${base}?universe=ALL`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const existing = new Set(window.state.stocks.map(s => s.symbol));
    let added = 0;
    (j.items || []).forEach((item, idx) => {
      if (existing.has(item.symbol)) return;
      existing.add(item.symbol);
      const baseP = item.segment === 'ETF' ? 120 + (idx % 300) : 250 + (idx % 1800);
      const st = buildStockModel({
        symbol: item.symbol, name: item.name || item.symbol, sector: item.segment === 'ETF' ? 'ETF' : 'NSE EQ',
        segment: item.segment, isFnO: item.isFnO, isMtf: item.isMtf,
        ltp: baseP, prevClose: +(baseP * (0.985 + (idx % 30) * 0.001)).toFixed(2),
        volSurge: +(1.0 + (idx % 15) * 0.1).toFixed(2),
        obType: idx % 2 === 0 ? 'BULLISH' : 'BEARISH',
        oiAction: item.isFnO ? (idx % 2 === 0 ? 'LONG BUILD-UP' : 'SHORT BUILD-UP') : (item.segment === 'ETF' ? 'ETF FLOW' : 'CASH DELIVERY'),
        fvg: idx % 3 === 0, bos: idx % 2 === 0, sweep: idx % 4 === 0,
        pcr: item.isFnO ? 1.1 : 1.0, deliveryPct: 55.0, fiiFlowCr: 0, diiFlowCr: 0, mfFlowCr: 0, retailFlowCr: 0
      }, window.state.stocks.length + idx);
      window.state.stocks.push(st);
      added++;
    });
    renderScreenerMatrix();
    renderSearchDrawerList();
    showToast('Full NSE Synced!', `Added ${added} NSE Equities, ETFs & F&O stocks (Total: ${window.state.stocks.length}).`, 'info');
  } catch (e) {
    showToast('Sync Failed', 'Ensure latest cloudflare-worker.js is deployed.', 'warn');
  }
}

function renderScreenerMatrix() {
  const uf = window.state.universeFilter || 'ALL';
  const filtered = window.state.stocks.filter(s => {
    if (uf === 'FNO') return s.isFnO;
    if (uf === 'ETF') return s.segment === 'ETF';
    if (uf === 'MTF') return s.isMtf;
    return true;
  });
  const cntEl = document.getElementById('matrixTotalCount');
  if (cntEl) cntEl.textContent = `${filtered.length} instruments (showing top 100)`;
  document.getElementById('screenerTableBody').innerHTML = filtered.slice(0, 100).map(s => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    return `<tr data-inspect="${s.symbol}" class="inspect-trigger cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td class="px-3 py-2 font-bold">${s.symbol}</td>
      <td class="px-3 py-2 text-slate-400">${s.sector}</td>
      <td class="px-3 py-2 text-right mono">₹${s.ltp.toFixed(2)}</td>
      <td class="px-3 py-2 text-right mono ${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</td>
      <td class="px-3 py-2 text-[10px] mono ${s.obType === 'BULLISH' ? 'text-emerald-400' : 'text-rose-400'}">${s.oiAction}</td>
      <td class="px-3 py-2 mono">₹${s.obLow.toFixed(0)}–${s.obHigh.toFixed(0)}</td>
      <td class="px-3 py-2 text-right mono">${s.pcr}</td>
      <td class="px-3 py-2 text-right mono text-cyan-400">${s.fiiFlowCr >= 0 ? '+' : ''}₹${s.fiiFlowCr}Cr</td>
      <td class="px-3 py-2 text-right mono font-bold text-amber-400">${s.confluence}</td>
    </tr>`;
  }).join('');
}

function renderSearchDrawerList() {
  const list = window.state.stocks.filter(s => {
    if (window.state.drawerFilter === 'BULLISH' && s.obType !== 'BULLISH') return false;
    if (window.state.drawerFilter === 'BEARISH' && s.obType !== 'BEARISH') return false;
    if (window.state.drawerFilter === 'FNO' && !s.isFnO) return false;
    if (window.state.drawerFilter === 'ETF' && s.segment !== 'ETF') return false;
    if (window.state.drawerFilter === 'MTF' && !s.isMtf) return false;
    if (window.state.drawerSearch && !s.symbol.toLowerCase().includes(window.state.drawerSearch.toLowerCase())) return false;
    return true;
  });
  document.getElementById('drawerStockList').innerHTML = list.slice(0, 120).map(s => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    return `<div data-inspect="${s.symbol}" class="inspect-trigger cursor-pointer px-3 py-2 flex items-center justify-between hover:bg-slate-800/40">
      <div><span class="font-bold">${s.symbol}</span> <span class="text-[10px] text-slate-500">${s.sector}</span></div>
      <div class="mono flex items-center gap-2">
        <span class="${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span>
        <span class="text-[9px] px-1.5 py-0.5 rounded font-bold ${s.obType === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">${s.obType}</span>
      </div>
    </div>`;
  }).join('');
}

function renderAlerts() {
  document.getElementById('navAlertCount').textContent = window.state.alerts.length;
  document.getElementById('alertsList').innerHTML = window.state.alerts.length ? window.state.alerts.map(a => `
    <div class="p-2 rounded bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-[#1a2335] flex justify-between items-center">
      <span><strong>${a.symbol}</strong> ${a.condition} <span class="mono">₹${a.price}</span> ${a.triggered ? '<span class="text-amber-400 font-bold ml-1">HIT</span>' : ''}</span>
      <button data-del-alert="${a.id}" class="del-alert-btn text-rose-400 hover:underline">Del</button>
    </div>
  `).join('') : '<div class="text-slate-500 py-4 text-center">No active alerts.</div>';
}

window.switchTab = function(tab) {
  window.state.activeTab = tab;
  ['orderblock', 'companyflow', 'tankermap', 'commodities', 'portfolio', 'journal', 'screener', 'alerts'].forEach(t => {
    const el = document.getElementById(`view-${t}`);
    if (el) el.classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('.nav-tab').forEach(b => {
    const act = b.dataset.tab === tab;
    b.className = `nav-tab w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium ${act ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`;
  });
  if (tab === 'orderblock') window.renderOrderBlockView();
  if (tab === 'companyflow') window.renderCompanyFlowPage(window.state.selectedSymbol);
  if (tab === 'tankermap') window.renderTankerMapPage();
  if (tab === 'commodities') window.renderCommoditiesPage();
  if (tab === 'portfolio') window.renderPortfolio();
  if (tab === 'journal') window.renderJournal();
  if (tab === 'screener') renderScreenerMatrix();
  if (tab === 'alerts') renderAlerts();
  document.getElementById('sidebarNav').classList.add('-translate-x-full');
};


async function fetchLiveCryptoAndProxy() {
  try {
    const cg = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,ripple,solana&vs_currencies=usd,inr&include_24hr_change=true');
    if (cg.ok) {
      const d = await cg.json();
      const map = { BTC: d.bitcoin, ETH: d.ethereum, XRP: d.ripple, SOL: d.solana };
      Object.entries(map).forEach(([id, v]) => {
        const c = window.state.commodities.find(x => x.id === id);
        if (c && v?.usd) { c.price = v.usd; c.inrPrice = v.inr || Math.round(v.usd * 84.5); c.chgPct = +(v.usd_24h_change || 0).toFixed(2); }
      });
    }
  } catch (e) {}
  if (window.state.feedMode === 'PROXY' && window.state.proxyUrl.startsWith('https://')) {
    try {
      const base = window.state.proxyUrl.split('?')[0];
      const batchSyms = window.state.stocks.slice(0, 20).map(s => s.symbol + '.NS').join(',');
      const r = await fetch(`${base}?batch=${encodeURIComponent(batchSyms)}`);
      if (r.ok) {
        const j = await r.json();
        (j.quotes || []).forEach(q => {
          const sym = q.symbol.replace('.NS', '');
          const st = window.state.stocks.find(x => x.symbol === sym);
          if (st && q.price) { st.ltp = +q.price.toFixed(2); if (q.prevClose) st.prevClose = +q.prevClose.toFixed(2); }
        });
      }
    } catch (e) {}
  }
}

async function runTick() {
  if (!window.state.liveRunning) return;
  if (window.state.feedMode === 'PROXY' && window.state.proxyUrl.startsWith('https://')) {
    try {
      const r = await fetch(`${window.state.proxyUrl}${encodeURIComponent(window.state.selectedSymbol + '.NS')}`);
      if (r.ok) {
        const j = await r.json();
        const p = j?.chart?.result?.[0]?.meta?.regularMarketPrice;
        if (p) { const st = window.state.stocks.find(x => x.symbol === window.state.selectedSymbol); if (st) st.ltp = +p.toFixed(2); }
      }
    } catch (e) {}
  }
  window.state.stocks.forEach(s => {
    s.ltp = +Math.max(1, s.ltp + (Math.random() - 0.498) * s.ltp * 0.0014).toFixed(2);
    s.distPct = +((Math.abs(s.ltp - s.obMid) / s.ltp) * 100).toFixed(2);
  });
  window.state.commodities.forEach(c => {
    const delta = (Math.random() - 0.498) * (c.price * 0.0015);
    c.price = +Math.max(0.01, c.price + delta).toFixed(2);
    c.inrPrice = Math.round(c.inrPrice + delta * 84.5);
  });
  window.state.nifty = +(window.state.nifty + (Math.random() - 0.495) * 6).toFixed(2);
  window.state.bnf = +(window.state.bnf + (Math.random() - 0.495) * 14).toFixed(2);

  window.state.alerts.forEach(a => {
    if (a.triggered) return;
    const st = window.state.stocks.find(x => x.symbol === a.symbol);
    if (st && ((a.condition === 'ABOVE' && st.ltp >= a.price) || (a.condition === 'BELOW' && st.ltp <= a.price))) {
      a.triggered = true; playChime();
      showToast(`Alert: ${a.symbol}`, `Price reached ₹${st.ltp.toFixed(2)}`, 'warn');
      saveLocal('nse_ob_alerts', window.state.alerts); renderAlerts();
    }
  });

  renderHeaderAndWire();
  if (window.state.activeTab === 'orderblock') window.renderOrderBlockView();
  if (window.state.activeTab === 'commodities') window.renderCommoditiesPage();
  if (window.state.activeTab === 'portfolio') window.renderPortfolio();
}

function updateClock() {
  document.getElementById('istClock').textContent = `${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false })} IST`;
}

function init() {
  window.state.stocks = window.INITIAL_STOCKS.map((s, i) => buildStockModel(s, i));
  window.state.commodities = window.INITIAL_COMMODITIES.map(c => ({ ...c }));
  window.state.portfolio = loadLocal('nse_ob_portfolio', []);
  window.state.alerts = loadLocal('nse_ob_alerts', []);
  window.state.journal = loadLocal('nse_ob_journal', DEFAULT_JOURNAL);
  const fc = loadLocal('nse_ob_feed', { mode: 'SIM', proxyUrl: '' });
  window.state.feedMode = fc.mode; window.state.proxyUrl = fc.proxyUrl;

  ['posSymbol', 'alertSymbol', 'journalSymbol', 'cfStockSelect'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    window.state.stocks.forEach(s => { const o = document.createElement('option'); o.value = s.symbol; o.textContent = s.symbol; el.appendChild(o); });
  });

  document.querySelectorAll('.nav-tab').forEach(b => b.addEventListener('click', () => window.switchTab(b.dataset.tab)));
  document.getElementById('sideGoPortBtn').addEventListener('click', () => window.switchTab('portfolio'));
  document.getElementById('mobileMenuBtn').addEventListener('click', () => document.getElementById('sidebarNav').classList.toggle('-translate-x-full'));

  document.getElementById('cfStockSelect')?.addEventListener('change', e => window.renderCompanyFlowPage(e.target.value));
  document.querySelectorAll('.tanker-filter-btn').forEach(b => b.addEventListener('click', () => {
    window.state.tankerFilter = b.dataset.tfilter;
    document.querySelectorAll('.tanker-filter-btn').forEach(x => x.className = `tanker-filter-btn px-2.5 py-1 rounded text-xs font-semibold ${x.dataset.tfilter === window.state.tankerFilter ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-slate-800 text-slate-400'}`);
    window.renderTankerMapPage();
  }));
  document.querySelectorAll('.comm-cat-btn').forEach(b => b.addEventListener('click', () => {
    window.state.commodityCat = b.dataset.ccat;
    document.querySelectorAll('.comm-cat-btn').forEach(x => x.className = `comm-cat-btn px-2.5 py-1 rounded text-xs font-semibold ${x.dataset.ccat === window.state.commodityCat ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`);
    window.renderCommoditiesPage();
  }));

  const cmdInput = document.getElementById('cmdInput');
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== cmdInput) { e.preventDefault(); cmdInput.focus(); } });
  cmdInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const val = cmdInput.value.trim().toUpperCase();
    cmdInput.value = '';
    if (val === 'PORT' || val === 'PORTFOLIO') return window.switchTab('portfolio');
    if (val === 'JOURNAL') return window.switchTab('journal');
    if (val === 'MAP' || val === 'TANKER' || val === 'OIL') return window.switchTab('tankermap');
    if (val === 'CRYPTO' || val === 'GOLD' || val === 'COMMODITIES') return window.switchTab('commodities');
    if (val === 'OPTION' || val === 'FLOW' || val === 'OI') return window.switchTab('companyflow');
    if (val === 'SCREENER' || val === 'MATRIX') return window.switchTab('screener');
    const match = window.state.stocks.find(s => s.symbol === val);
    if (match) openInspector(match.symbol);
    else showToast('CMD', `Try RELIANCE, MAP, CRYPTO, OPTION, PORT, JOURNAL`, 'warn');
  });

  document.body.addEventListener('click', e => {
    const tr = e.target.closest('.inspect-trigger');
    if (tr) { document.getElementById('searchDrawer').classList.add('-translate-x-full'); openInspector(tr.dataset.inspect); }
  });

  document.getElementById('inspCloseBtn').addEventListener('click', () => document.getElementById('inspectorDrawer').classList.add('-translate-x-full'));
  document.getElementById('inspPrevBtn').addEventListener('click', () => {
    const i = window.state.stocks.findIndex(s => s.symbol === window.state.selectedSymbol);
    openInspector(window.state.stocks[(i - 1 + window.state.stocks.length) % window.state.stocks.length].symbol);
  });
  document.getElementById('inspNextBtn').addEventListener('click', () => {
    const i = window.state.stocks.findIndex(s => s.symbol === window.state.selectedSymbol);
    openInspector(window.state.stocks[(i + 1) % window.state.stocks.length].symbol);
  });
  document.getElementById('inspDeepDiveBtn')?.addEventListener('click', () => {
    document.getElementById('inspectorDrawer').classList.add('-translate-x-full');
    window.switchTab('companyflow');
  });
  document.getElementById('inspAddPortBtn').addEventListener('click', () => {
    const st = window.state.stocks.find(s => s.symbol === window.state.selectedSymbol);
    document.getElementById('inspectorDrawer').classList.add('-translate-x-full');
    document.getElementById('posSymbol').value = st.symbol;
    document.getElementById('posSide').value = st.obType === 'BULLISH' ? 'LONG' : 'SHORT';
    document.getElementById('posAvg').value = st.ltp.toFixed(2);
    window.switchTab('portfolio');
  });
  document.getElementById('inspAddAlertBtn').addEventListener('click', () => {
    const st = window.state.stocks.find(s => s.symbol === window.state.selectedSymbol);
    window.state.alerts.unshift({ id: Date.now(), symbol: st.symbol, condition: st.obType === 'BULLISH' ? 'BELOW' : 'ABOVE', price: st.entry, triggered: false });
    saveLocal('nse_ob_alerts', window.state.alerts); renderAlerts();
    showToast('Alert Added', `${st.symbol} @ ₹${st.entry}`, 'info');
  });

  document.getElementById('openSearchDrawerBtn').addEventListener('click', () => { renderSearchDrawerList(); document.getElementById('searchDrawer').classList.remove('-translate-x-full'); });
  document.getElementById('closeSearchDrawerBtn').addEventListener('click', () => document.getElementById('searchDrawer').classList.add('-translate-x-full'));
  document.getElementById('drawerSearchInput').addEventListener('input', e => { window.state.drawerSearch = e.target.value; renderSearchDrawerList(); });
  document.querySelectorAll('.dfilter-btn').forEach(b => b.addEventListener('click', () => {
    window.state.drawerFilter = b.dataset.dfilter;
    document.querySelectorAll('.dfilter-btn').forEach(x => x.className = `dfilter-btn px-2 py-0.5 rounded ${x.dataset.dfilter === window.state.drawerFilter ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'}`);
    renderSearchDrawerList();
  }));

  
  document.getElementById('syncFullNseBtn')?.addEventListener('click', syncFullNseUniverse);
  document.querySelectorAll('.ufilter-btn').forEach(b => b.addEventListener('click', () => {
    window.state.universeFilter = b.dataset.ufilter;
    document.querySelectorAll('.ufilter-btn').forEach(x => x.className = `ufilter-btn px-2 py-0.5 rounded text-[10px] font-bold ${x.dataset.ufilter === window.state.universeFilter ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`);
    renderScreenerMatrix();
  }));

  document.querySelectorAll('.tf-btn').forEach(b => b.addEventListener('click', () => {
    window.state.timeframe = b.dataset.tf;
    
  document.getElementById('syncFullNseBtn')?.addEventListener('click', syncFullNseUniverse);
  document.querySelectorAll('.ufilter-btn').forEach(b => b.addEventListener('click', () => {
    window.state.universeFilter = b.dataset.ufilter;
    document.querySelectorAll('.ufilter-btn').forEach(x => x.className = `ufilter-btn px-2 py-0.5 rounded text-[10px] font-bold ${x.dataset.ufilter === window.state.universeFilter ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`);
    renderScreenerMatrix();
  }));

  document.querySelectorAll('.tf-btn').forEach(x => x.className = `tf-btn px-2 py-0.5 rounded text-[11px] mono ${x.dataset.tf === window.state.timeframe ? 'bg-emerald-500 text-black font-bold' : 'bg-slate-200 dark:bg-slate-800'}`);
    window.renderOrderBlockView();
  }));

  document.getElementById('addPositionForm').addEventListener('submit', e => {
    e.preventDefault();
    window.state.portfolio.push({ id: Date.now(), symbol: document.getElementById('posSymbol').value, side: document.getElementById('posSide').value, qty: +document.getElementById('posQty').value, avg: +document.getElementById('posAvg').value });
    saveLocal('nse_ob_portfolio', window.state.portfolio); e.target.reset(); window.renderPortfolio();
  });
  document.getElementById('portfolioTableBody').addEventListener('click', e => {
    const b = e.target.closest('.del-pos-btn'); if (!b) return;
    window.state.portfolio = window.state.portfolio.filter(p => p.id !== +b.dataset.delPos);
    saveLocal('nse_ob_portfolio', window.state.portfolio); window.renderPortfolio();
  });
  document.getElementById('loadSamplePortBtn').addEventListener('click', () => {
    window.state.portfolio = [{ id: 1, symbol: 'RELIANCE', side: 'LONG', qty: 40, avg: 1320 }, { id: 2, symbol: 'BEL', side: 'LONG', qty: 150, avg: 405 }, { id: 3, symbol: 'TCS', side: 'SHORT', qty: 15, avg: 2530 }];
    saveLocal('nse_ob_portfolio', window.state.portfolio); window.renderPortfolio();
  });
  document.getElementById('exportPortBtn').addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(window.state.portfolio, null, 2)], { type: 'application/json' })); a.download = 'nse_portfolio.json'; a.click();
  });
  document.getElementById('importPortInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader(); r.onload = ev => { try { window.state.portfolio = JSON.parse(ev.target.result); saveLocal('nse_ob_portfolio', window.state.portfolio); window.renderPortfolio(); } catch (err) {} }; r.readAsText(f);
  });
  ['calcCap', 'calcRisk', 'calcEntry', 'calcSl'].forEach(id => document.getElementById(id).addEventListener('input', () => {
    const cap = +document.getElementById('calcCap').value || 0, rk = +document.getElementById('calcRisk').value || 0, en = +document.getElementById('calcEntry').value || 0, sl = +document.getElementById('calcSl').value || 0;
    const diff = Math.abs(en - sl);
    document.getElementById('calcQtyOut').textContent = `${diff > 0 ? Math.floor((cap * rk / 100) / diff) : 0} shares`;
  }));

  document.getElementById('journalForm').addEventListener('submit', e => {
    e.preventDefault();
    window.state.journal.unshift({ id: Date.now(), symbol: document.getElementById('journalSymbol').value, setup: document.getElementById('journalSetup').value, pnl: +document.getElementById('journalPnlInput').value, date: document.getElementById('journalDateInput').value || '2026-12-03', note: document.getElementById('journalNote').value });
    saveLocal('nse_ob_journal', window.state.journal); e.target.reset(); window.renderJournal();
  });
  document.getElementById('createAlertForm').addEventListener('submit', e => {
    e.preventDefault();
    window.state.alerts.unshift({ id: Date.now(), symbol: document.getElementById('alertSymbol').value, condition: document.getElementById('alertCondition').value, price: +document.getElementById('alertPrice').value, triggered: false });
    saveLocal('nse_ob_alerts', window.state.alerts); e.target.reset(); renderAlerts();
  });
  document.getElementById('alertsList').addEventListener('click', e => {
    const b = e.target.closest('.del-alert-btn'); if (!b) return;
    window.state.alerts = window.state.alerts.filter(a => a.id !== +b.dataset.delAlert); saveLocal('nse_ob_alerts', window.state.alerts); renderAlerts();
  });

  document.getElementById('toggleLiveBtn').addEventListener('click', () => {
    window.state.liveRunning = !window.state.liveRunning;
    document.getElementById('liveBtnLabel').textContent = window.state.liveRunning ? 'Live' : 'Paused';
    document.getElementById('marketDot').classList.toggle('live-dot', window.state.liveRunning);
  });
  document.getElementById('themeToggleBtn').addEventListener('click', () => { document.documentElement.classList.toggle('dark'); window.renderOrderBlockView(); });
  const modal = document.getElementById('setupModal');
  document.getElementById('openSetupModalBtn').addEventListener('click', () => { modal.classList.remove('hidden'); modal.classList.add('flex'); });
  document.getElementById('closeSetupModalBtn').addEventListener('click', () => { modal.classList.add('hidden'); modal.classList.remove('flex'); });
  document.getElementById('saveFeedConfigBtn').addEventListener('click', () => {
    window.state.feedMode = document.getElementById('feedModeSelect').value;
    window.state.proxyUrl = document.getElementById('proxyUrlInput').value.trim();
    saveLocal('nse_ob_feed', { mode: window.state.feedMode, proxyUrl: window.state.proxyUrl });
    showToast('Saved', `Feed mode: ${window.state.feedMode}`);
  });
  document.getElementById('testFeedBtn').addEventListener('click', async () => {
    const u = document.getElementById('proxyUrlInput').value.trim();
    if (!u.startsWith('https://')) return showToast('Invalid URL', 'Must start with https://', 'warn');
    try { const r = await fetch(`${u}RELIANCE.NS`); showToast(r.ok ? 'Connected' : 'Error', `HTTP ${r.status}`); } catch (e) { showToast('Failed', 'Check CORS headers', 'warn'); }
  });
  document.getElementById('copyWorkerBtn').addEventListener('click', () => {
    const t = document.getElementById('workerCodeBlock').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {});
    else { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    showToast('Copied', 'Worker script copied');
  });

  window.addEventListener('resize', () => {
    if (window.state.activeTab === 'orderblock') window.renderOrderBlockView();
    if (window.state.activeTab === 'tankermap') window.renderTankerMapPage();
  });

  renderHeaderAndWire();
  window.renderOrderBlockView();
  window.renderPortfolio();
  renderAlerts();
  updateClock();
  if (window.lucide) lucide.createIcons();
  setInterval(updateClock, 1000);
  fetchLiveCryptoAndProxy(); setInterval(fetchLiveCryptoAndProxy, 15000); setInterval(runTick, 2500);
}

window.addEventListener('DOMContentLoaded', init);
