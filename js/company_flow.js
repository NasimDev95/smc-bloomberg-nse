let moneyFlowChartInst = null;

window.renderCompanyFlowPage = function(symbol) {
  const sym = symbol || window.state.selectedSymbol || 'RELIANCE';
  window.state.selectedSymbol = sym;
  const st = window.state.stocks.find(x => x.symbol === sym) || window.state.stocks[0];
  if (!st) return;

  const sel = document.getElementById('cfStockSelect');
  if (sel && sel.value !== st.symbol) sel.value = st.symbol;

  const chg = ((st.ltp - st.prevClose) / st.prevClose) * 100;
  document.getElementById('cfHeaderTitle').textContent = `${st.symbol} — ${st.name}`;
  document.getElementById('cfLtp').textContent = `₹${st.ltp.toFixed(2)}`;
  const cEl = document.getElementById('cfChg');
  cEl.textContent = `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`;
  cEl.className = `mono text-sm font-bold ${chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  document.getElementById('cfPcr').textContent = st.pcr.toFixed(2);
  document.getElementById('cfDelivery').textContent = `${st.deliveryPct}%`;
  document.getElementById('cfOiAction').textContent = st.oiAction;
  const step = st.ltp > 3000 ? 50 : st.ltp > 1000 ? 20 : 10;
  const atm = Math.round(st.ltp / step) * step;
  document.getElementById('cfMaxPain').textContent = `₹${atm}`;

  const flows = [
    { who: 'FII / Foreign Funds', val: st.fiiFlowCr },
    { who: 'DII / Domestic Inst', val: st.diiFlowCr },
    { who: 'Mutual Funds (SIP)', val: st.mfFlowCr },
    { who: 'Retail / HNI Clients', val: st.retailFlowCr }
  ];
  document.getElementById('cfFlowBars').innerHTML = flows.map(f => {
    const w = Math.min(100, Math.round((Math.abs(f.val) / 550) * 100));
    const isPos = f.val >= 0;
    return `<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-[#1a2335]">
      <div class="flex justify-between text-xs mb-1"><span class="font-semibold">${f.who}</span><span class="mono font-bold ${isPos ? 'text-emerald-400' : 'text-rose-400'}">${isPos ? '+' : ''}₹${f.val} Cr</span></div>
      <div class="w-full h-2 rounded bg-slate-800 overflow-hidden"><div class="h-full rounded ${isPos ? 'bg-emerald-500' : 'bg-rose-500'}" style="width:${w}%"></div></div>
    </div>`;
  }).join('');

  const mCtx = document.getElementById('cfMoneyFlowChart').getContext('2d');
  if (moneyFlowChartInst) moneyFlowChartInst.destroy();
  moneyFlowChartInst = new Chart(mCtx, {
    type: 'bar',
    data: { labels: flows.map(f => f.who), datasets: [{ label: 'Net Flow (₹ Cr)', data: flows.map(f => f.val), backgroundColor: flows.map(f => f.val >= 0 ? '#10b981' : '#f43f5e'), borderRadius: 5 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#94a3b8', font: { size: 10 } } }, y: { ticks: { color: '#94a3b8' } } } }
  });

  const strikes = Array.from({ length: 9 }, (_, i) => atm + (i - 4) * step);
  const rows = strikes.map((k, idx) => {
    const dist = (k - st.ltp) / st.ltp;
    const callOi = Math.round(120000 + Math.max(0, dist * 900000) + window.seededRandom(idx + k) * 95000);
    const putOi = Math.round(120000 + Math.max(0, -dist * 900000) + window.seededRandom(idx + k + 7) * 95000);
    const callChg = Math.round((window.seededRandom(idx + 3) - 0.35) * 28000);
    const putChg = Math.round((window.seededRandom(idx + 9) - 0.35) * 28000);
    const callLtp = Math.max(1.5, st.ltp - k + 28 + Math.abs(dist) * 120).toFixed(2);
    const putLtp = Math.max(1.5, k - st.ltp + 26 + Math.abs(dist) * 120).toFixed(2);
    return { k, callOi, putOi, callChg, putChg, callLtp, putLtp, isAtm: k === atm };
  });
  const maxOi = Math.max(...rows.map(r => Math.max(r.callOi, r.putOi))) || 1;
  document.getElementById('cfOptionChainBody').innerHTML = rows.map(r => {
    const cw = Math.round((r.callOi / maxOi) * 100);
    const pw = Math.round((r.putOi / maxOi) * 100);
    return `<tr class="${r.isAtm ? 'bg-amber-500/10 font-bold' : 'hover:bg-slate-800/30'}">
      <td class="px-2.5 py-2 mono text-right text-rose-400">
        <div>${(r.callOi / 1000).toFixed(1)}K</div>
        <div class="w-full h-1 bg-slate-800 rounded mt-0.5 flex justify-end"><div class="h-full bg-rose-500/70 rounded" style="width:${cw}%"></div></div>
      </td>
      <td class="px-2.5 py-2 mono text-right ${r.callChg >= 0 ? 'text-rose-300' : 'text-emerald-300'}">${r.callChg >= 0 ? '+' : ''}${(r.callChg / 1000).toFixed(1)}K</td>
      <td class="px-2.5 py-2 mono text-right">₹${r.callLtp}</td>
      <td class="px-3 py-2 mono text-center font-bold ${r.isAtm ? 'text-amber-400' : 'text-white'} bg-slate-900/50">${r.k}</td>
      <td class="px-2.5 py-2 mono text-left">₹${r.putLtp}</td>
      <td class="px-2.5 py-2 mono text-left ${r.putChg >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${r.putChg >= 0 ? '+' : ''}${(r.putChg / 1000).toFixed(1)}K</td>
      <td class="px-2.5 py-2 mono text-left text-emerald-400">
        <div>${(r.putOi / 1000).toFixed(1)}K</div>
        <div class="w-full h-1 bg-slate-800 rounded mt-0.5"><div class="h-full bg-emerald-500/70 rounded" style="width:${pw}%"></div></div>
      </td>
    </tr>`;
  }).join('');
};
