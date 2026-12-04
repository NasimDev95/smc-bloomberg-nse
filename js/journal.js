let equityChartInst = null, monthlyChartInst = null, winLossChartInst = null;

window.renderJournal = function() {
  const trades = window.state.journal;
  const net = trades.reduce((a, t) => a + t.pnl, 0);
  const wins = trades.filter(t => t.pnl > 0);
  const losses = trades.filter(t => t.pnl <= 0);
  const winRate = trades.length ? ((wins.length / trades.length) * 100).toFixed(1) : '0.0';
  const grossWin = wins.reduce((a, t) => a + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((a, t) => a + t.pnl, 0)) || 1;
  const pf = (grossWin / grossLoss).toFixed(2);
  const best = trades.length ? Math.max(...trades.map(t => t.pnl)) : 0;
  const worst = trades.length ? Math.min(...trades.map(t => t.pnl)) : 0;

  const jEl = document.getElementById('jNetPnl');
  jEl.textContent = `${net >= 0 ? '+' : ''}₹${net.toLocaleString('en-IN')}`;
  jEl.className = `mono text-2xl font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  document.getElementById('journalStatsGrid').innerHTML = [
    ['Win Rate', `${winRate}% (${wins.length}/${trades.length})`],
    ['Profit Factor', pf],
    ['Expectancy', `₹${trades.length ? Math.round(net / trades.length) : 0}`],
    ['Best / Worst', `+₹${best} / ₹${worst}`]
  ].map(([k, v]) => `<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-[#1a2335]"><div class="text-slate-500 text-[10px]">${k}</div><div class="mono font-bold mt-0.5">${v}</div></div>`).join('');

  let cum = 0;
  const ordered = [...trades].reverse();
  const eqCtx = document.getElementById('equityCurveChart').getContext('2d');
  if (equityChartInst) equityChartInst.destroy();
  equityChartInst = new Chart(eqCtx, {
    type: 'line',
    data: { labels: ordered.map(t => t.symbol), datasets: [{ label: 'Cumulative P&L', data: ordered.map(t => (cum += t.pnl)), borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.15)', fill: true, tension: 0.3 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#64748b' } }, y: { ticks: { color: '#64748b' } } } }
  });

  document.getElementById('dailyHeatmapGrid').innerHTML = Array.from({ length: 60 }, (_, i) => {
    const t = trades[i % Math.max(1, trades.length)];
    const v = i < trades.length ? t.pnl : (window.seededRandom(i + 11) - 0.42) * 8000;
    const cls = v > 5000 ? 'bg-emerald-500' : v > 0 ? 'bg-emerald-500/45' : v < -3000 ? 'bg-rose-500' : v < 0 ? 'bg-rose-500/45' : 'bg-slate-800';
    return `<div class="h-4 rounded-sm ${cls}" title="₹${Math.round(v)}"></div>`;
  }).join('');

  const mCtx = document.getElementById('monthlyPnlChart').getContext('2d');
  if (monthlyChartInst) monthlyChartInst.destroy();
  monthlyChartInst = new Chart(mCtx, {
    type: 'bar',
    data: { labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'], datasets: [{ data: [12400, 19800, -4200, 28600, net], backgroundColor: ['#10b981', '#10b981', '#f43f5e', '#10b981', net >= 0 ? '#10b981' : '#f43f5e'], borderRadius: 4 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#64748b' } }, y: { ticks: { color: '#64748b' } } } }
  });

  const wCtx = document.getElementById('winLossChart').getContext('2d');
  if (winLossChartInst) winLossChartInst.destroy();
  winLossChartInst = new Chart(wCtx, {
    type: 'doughnut',
    data: { labels: ['Wins', 'Losses'], datasets: [{ data: [wins.length, losses.length || 0], backgroundColor: ['#10b981', '#f43f5e'], borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }
  });
};
