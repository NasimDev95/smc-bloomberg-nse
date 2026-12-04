window.drawBreadthHistogram = function() {
  const canvas = document.getElementById('breadthCanvas');
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(300, rect.width) * dpr;
  canvas.height = Math.max(80, rect.height) * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const W = rect.width, H = rect.height;
  ctx.clearRect(0, 0, W, H);
  const baseY = H - 16;
  const sorted = [...window.state.stocks].sort((a, b) => ((a.ltp - a.prevClose) / a.prevClose) - ((b.ltp - b.prevClose) / b.prevClose));
  const barW = Math.max(4, (W - 40) / sorted.length - 4);
  const maxAbs = Math.max(1.5, ...sorted.map(s => Math.abs(((s.ltp - s.prevClose) / s.prevClose) * 100)));
  ctx.strokeStyle = 'rgba(148,163,184,0.2)';
  ctx.beginPath(); ctx.moveTo(16, baseY); ctx.lineTo(W - 16, baseY); ctx.stroke();
  sorted.forEach((s, i) => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    const x = 20 + i * ((W - 40) / sorted.length);
    const h = (Math.abs(chg) / maxAbs) * (H - 30);
    const isPos = chg >= 0;
    ctx.fillStyle = isPos ? 'rgba(16, 185, 129, 0.78)' : 'rgba(244, 63, 94, 0.78)';
    ctx.fillRect(x, baseY - h, barW, Math.max(3, h));
    ctx.beginPath(); ctx.arc(x + barW / 2, baseY, 2, 0, Math.PI * 2);
    ctx.fillStyle = isPos ? '#34d399' : '#fb7185'; ctx.fill();
  });
  ctx.fillStyle = '#64748b'; ctx.font = '9px JetBrains Mono, monospace';
  ctx.fillText('-3%', 16, H - 3); ctx.fillText('0%', W / 2 - 6, H - 3); ctx.fillText('+3%', W - 32, H - 3);
};

window.drawFlowFunnel = function() {
  const canvas = document.getElementById('flowFunnelCanvas');
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(300, rect.width) * dpr;
  canvas.height = Math.max(200, rect.height) * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const W = rect.width, H = rect.height;
  ctx.clearRect(0, 0, W, H);
  const startX = 28, endX = W - 75, midY = H / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(startX, midY); ctx.lineTo(endX, midY); ctx.stroke();
  ctx.beginPath(); ctx.arc(startX, midY, 4, 0, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
  const sorted = [...window.state.stocks].sort((a, b) => ((b.ltp - b.prevClose) / b.prevClose) - ((a.ltp - a.prevClose) / a.prevClose));
  sorted.forEach((s, i) => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    const norm = Math.max(-1, Math.min(1, chg / 3.2));
    const targetY = midY - norm * (H * 0.42);
    const wobble = (window.seededRandom(i + 3) - 0.5) * 18;
    ctx.beginPath();
    ctx.moveTo(startX, midY);
    ctx.bezierCurveTo(startX + (endX - startX) * 0.35, midY + wobble, startX + (endX - startX) * 0.7, targetY - wobble * 0.5, endX, targetY);
    ctx.strokeStyle = chg >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1.2; ctx.stroke();
    const barLen = Math.min(55, 8 + s.volSurge * 14);
    ctx.fillStyle = chg >= 0 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(244, 63, 94, 0.7)';
    ctx.fillRect(endX + 4, targetY - 1.5, barLen, 3);
    if (i < 3 || i >= sorted.length - 3) {
      ctx.fillStyle = chg >= 0 ? '#34d399' : '#fb7185'; ctx.font = '9px JetBrains Mono, monospace';
      ctx.fillText(s.symbol, endX + barLen + 8, targetY + 3);
    }
  });
};

window.drawCardSparkline = function(canvas, stock) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(140, rect.width) * dpr;
  canvas.height = Math.max(70, rect.height) * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const W = rect.width, H = rect.height;
  const candles = window.getCandles(stock.symbol, window.state.timeframe).slice(-28);
  let minP = Math.min(...candles.map(c => c.low), stock.obLow);
  let maxP = Math.max(...candles.map(c => c.high), stock.obHigh);
  const pad = (maxP - minP) * 0.1 || 1; minP -= pad; maxP += pad;
  const yOf = p => 6 + ((maxP - p) / (maxP - minP)) * (H - 12);
  const isBull = stock.obType === 'BULLISH';
  ctx.fillStyle = isBull ? 'rgba(16,185,129,0.18)' : 'rgba(244,63,94,0.18)';
  ctx.fillRect(0, yOf(stock.obHigh), W, Math.max(4, yOf(stock.obLow) - yOf(stock.obHigh)));
  ctx.beginPath();
  candles.forEach((c, i) => { const x = (i / (candles.length - 1)) * W, y = yOf(c.close); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.strokeStyle = isBull ? '#34d399' : '#fb7185'; ctx.lineWidth = 1.6; ctx.stroke();
};

window.renderOrderBlockView = function() {
  const bulls = window.state.stocks.filter(s => s.obType === 'BULLISH').sort((a, b) => b.confluence - a.confluence);
  const bears = window.state.stocks.filter(s => s.obType === 'BEARISH').sort((a, b) => b.confluence - a.confluence);
  document.getElementById('mktBullCount').textContent = bulls.length;
  document.getElementById('mktBearCount').textContent = bears.length;

  const topSetups = [...bulls.slice(0, 4), ...bears.slice(0, 4)];
  document.getElementById('setupStrip').innerHTML = topSetups.map(s => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    const isBull = s.obType === 'BULLISH';
    return `<button data-inspect="${s.symbol}" class="inspect-trigger shrink-0 px-3 py-1.5 rounded-lg border text-left transition ${isBull ? 'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20' : 'border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20'}">
      <div class="flex items-center gap-2 text-xs font-bold"><span>${s.symbol}</span><span class="mono ${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span></div>
      <div class="text-[10px] mono text-slate-400">OB ₹${s.obLow} · PCR ${s.pcr}</div>
    </button>`;
  }).join('');

  const secMap = {};
  window.state.stocks.forEach(s => {
    if (!secMap[s.sector]) secMap[s.sector] = { sum: 0, count: 0, bull: 0 };
    secMap[s.sector].sum += ((s.ltp - s.prevClose) / s.prevClose) * 100;
    secMap[s.sector].count++;
    if (s.obType === 'BULLISH') secMap[s.sector].bull++;
  });
  const secArr = Object.entries(secMap).map(([name, v]) => ({ name, avg: v.sum / v.count, bullRatio: v.bull / v.count })).sort((a, b) => b.avg - a.avg);
  if (secArr.length) {
    document.getElementById('leadingSectorLabel').textContent = `${secArr[0].name.toUpperCase()} (${secArr[0].avg >= 0 ? '+' : ''}${secArr[0].avg.toFixed(2)}%)`;
    const last = secArr[secArr.length - 1];
    document.getElementById('laggingSectorLabel').textContent = `${last.name.toUpperCase()} (${last.avg >= 0 ? '+' : ''}${last.avg.toFixed(2)}%)`;
  }
  document.getElementById('sectorsGrid').innerHTML = secArr.map(sec => {
    const isPos = sec.avg >= 0;
    const filled = Math.max(1, Math.round(sec.bullRatio * 10));
    const blocks = Array.from({ length: 10 }, (_, idx) => `<span class="h-1.5 flex-1 rounded-sm ${idx < filled ? (isPos ? 'bg-emerald-400' : 'bg-rose-400') : 'bg-slate-700/60'}"></span>`).join('');
    return `<div class="p-2.5 rounded-lg bg-white dark:bg-[#0a0f1a] border border-slate-200 dark:border-[#1a2335]">
      <div class="flex items-center justify-between text-[11px] font-semibold"><span class="truncate">${sec.name}</span><span class="mono ${isPos ? 'text-emerald-400' : 'text-rose-400'}">${isPos ? '+' : ''}${sec.avg.toFixed(2)}%</span></div>
      <div class="flex gap-0.5 mt-2">${blocks}</div>
    </div>`;
  }).join('');

  const renderContender = (s, i, isBull) => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    return `<div data-inspect="${s.symbol}" class="inspect-trigger cursor-pointer p-2.5 rounded-lg border transition ${isBull ? 'border-emerald-500/25 bg-[#081512] hover:border-emerald-400/60' : 'border-rose-500/25 bg-[#17090e] hover:border-rose-400/60'}">
      <div class="flex items-center justify-between text-xs font-bold"><span>#${i + 1} ${s.symbol}</span><span class="mono ${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span></div>
      <div class="text-[9px] mono font-semibold mt-1 px-1.5 py-0.5 rounded inline-block ${isBull ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}">${s.oiAction}</div>
      <div class="flex justify-between text-[10px] mono text-slate-400 mt-1.5"><span>FII: ${s.fiiFlowCr >= 0 ? '+' : ''}₹${s.fiiFlowCr}Cr</span><span>PCR ${s.pcr}</span></div>
    </div>`;
  };
  document.getElementById('bullishContendersGrid').innerHTML = bulls.slice(0, 5).map((s, i) => renderContender(s, i, true)).join('');
  document.getElementById('bearishContendersGrid').innerHTML = bears.slice(0, 5).map((s, i) => renderContender(s, i, false)).join('');

  const renderSetupCard = (s, isBull) => {
    const chg = ((s.ltp - s.prevClose) / s.prevClose) * 100;
    const dots = '&#9679;'.repeat(s.convDots) + '&#9675;'.repeat(5 - s.convDots);
    return `<div data-inspect="${s.symbol}" class="inspect-trigger cursor-pointer rounded-xl border p-3 transition ${isBull ? 'border-emerald-500/30 bg-gradient-to-br from-[#081613] to-[#0a0f1a] hover:border-emerald-400/70' : 'border-rose-500/30 bg-gradient-to-br from-[#190a10] to-[#0a0f1a] hover:border-rose-400/70'}">
      <div class="flex items-center justify-between gap-2 mb-2">
        <div class="flex items-center gap-2"><span class="font-bold text-sm text-white">${s.symbol}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded ${isBull ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">${isBull ? 'BULLISH' : 'BEARISH'}</span><span class="text-[10px] mono text-slate-400">${s.oiAction}</span></div>
        <div class="text-right mono text-xs"><span class="font-bold text-white">₹${s.ltp.toFixed(2)}</span><span class="ml-1 ${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span><span class="ml-2 text-amber-400">${dots}</span></div>
      </div>
      <div class="relative h-20 w-full rounded bg-black/30 border border-white/5 mb-2"><canvas class="card-spark w-full h-full block" data-spark="${s.symbol}"></canvas></div>
      <div class="grid grid-cols-5 gap-1 text-[10px] mono pt-1 border-t border-white/10">
        <div><span class="text-slate-500 block">ZONE</span><span class="text-slate-200">${s.obLow.toFixed(0)}-${s.obHigh.toFixed(0)}</span></div>
        <div><span class="text-slate-500 block">PCR / DEL</span><span class="text-cyan-400">${s.pcr} / ${s.deliveryPct}%</span></div>
        <div><span class="text-slate-500 block">R1</span><span class="text-emerald-400">${s.r1.toFixed(1)}</span></div>
        <div><span class="text-slate-500 block">R2</span><span class="text-emerald-300">${s.r2.toFixed(1)}</span></div>
        <div><span class="text-slate-500 block">SL / R:R</span><span class="text-amber-400">${s.sl.toFixed(0)} (1:2.2)</span></div>
      </div>
    </div>`;
  };
  document.getElementById('bullishSetupsList').innerHTML = bulls.slice(0, 4).map(s => renderSetupCard(s, true)).join('');
  document.getElementById('bearishSetupsList').innerHTML = bears.slice(0, 4).map(s => renderSetupCard(s, false)).join('');
  document.querySelectorAll('.card-spark').forEach(cv => { const st = window.state.stocks.find(x => x.symbol === cv.dataset.spark); if (st) window.drawCardSparkline(cv, st); });
  window.drawBreadthHistogram();
  window.drawFlowFunnel();
};
