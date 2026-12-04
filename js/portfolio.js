let portfolioChartInst = null;

window.renderPortfolio = function() {
  let inv = 0, cur = 0;
  const secTotals = {};
  const tbody = document.getElementById('portfolioTableBody');
  if (!window.state.portfolio.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-center text-slate-500">No holdings yet. Add a position or click Load Demo.</td></tr>`;
  } else {
    tbody.innerHTML = window.state.portfolio.map(p => {
      const live = window.state.stocks.find(s => s.symbol === p.symbol) || { ltp: p.avg, obType: 'BULLISH', sector: 'Other' };
      const iv = p.qty * p.avg, cv = p.qty * live.ltp;
      const pnl = p.side === 'LONG' ? cv - iv : iv - cv;
      const pct = iv > 0 ? (pnl / iv) * 100 : 0;
      inv += iv; cur += p.side === 'LONG' ? cv : iv + pnl;
      secTotals[live.sector] = (secTotals[live.sector] || 0) + cv;
      const aligned = (p.side === 'LONG' && live.obType === 'BULLISH') || (p.side === 'SHORT' && live.obType === 'BEARISH');
      return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30">
        <td class="px-3 py-2 font-bold">${p.symbol}</td>
        <td class="px-3 py-2"><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${p.side === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">${p.side}</span></td>
        <td class="px-3 py-2 text-right mono">${p.qty}</td>
        <td class="px-3 py-2 text-right mono">₹${p.avg.toFixed(1)}</td>
        <td class="px-3 py-2 text-right mono font-bold">₹${live.ltp.toFixed(1)}</td>
        <td class="px-3 py-2 text-right mono font-bold ${pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${pnl >= 0 ? '+' : ''}₹${pnl.toFixed(0)} (${pct.toFixed(1)}%)</td>
        <td class="px-3 py-2">${aligned ? '<span class="text-emerald-400">OB Aligned</span>' : '<span class="text-amber-400">Counter OB</span>'}</td>
        <td class="px-3 py-2 text-right"><button data-del-pos="${p.id}" class="del-pos-btn text-rose-400 hover:underline">Del</button></td>
      </tr>`;
    }).join('');
  }
  const tot = cur - inv, totPct = inv > 0 ? (tot / inv) * 100 : 0;
  document.getElementById('portInvested').textContent = `₹${inv.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  document.getElementById('portCurrent').textContent = `₹${cur.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  const pEl = document.getElementById('portTotalPnl');
  pEl.textContent = `${tot >= 0 ? '+' : ''}₹${tot.toFixed(0)} (${totPct.toFixed(2)}%)`;
  pEl.className = `mono text-xl font-bold mt-1 ${tot >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
  document.getElementById('navPortCount').textContent = window.state.portfolio.length;
  document.getElementById('sidePortPnl').textContent = `${tot >= 0 ? '+' : ''}₹${tot.toFixed(0)}`;
  document.getElementById('sidePortPct').textContent = `${totPct.toFixed(2)}%`;

  const ctx = document.getElementById('portfolioChart').getContext('2d');
  if (portfolioChartInst) portfolioChartInst.destroy();
  const lbls = Object.keys(secTotals);
  portfolioChartInst = new Chart(ctx, {
    type: 'doughnut',
    data: { labels: lbls.length ? lbls : ['Empty'], datasets: [{ data: lbls.length ? Object.values(secTotals) : [1], backgroundColor: lbls.length ? ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6', '#f43f5e'] : ['#1e293b'], borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#94a3b8', font: { size: 11 } } } } }
  });
};
