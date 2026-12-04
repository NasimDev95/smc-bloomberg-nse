// Company Deep-Dive: Live Call/Put Option Chain + "Paisa Kaun Kahan Se Daal Raha Hai" Flow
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

  // Institutional Money Flow ("Paisa Kaun Kahan Se Daal Raha Hai")
  const flows = [
    { who: 'FII / Foreign Funds', val: st.fiiFlowCr, color: '#06b6d4' },
    { who: 'DII / Domestic Inst', val: st.diiFlowCr, color: '#10b981' },
    { who: 'Mutual Funds (SIP)', val: st.mfFlowCr, color: '#3b82f6' },
    { who: 'Retail / HNI Clients', val: st.retailFlowCr, color: '#f59e0b' }
  ];
  document.getElementById('cfFlowBars').innerHTML = flows.map(f => {
    const absMax = 550;
    const w = Math.min(100, Math.round((Math.abs(f.val) / absMax) * 100));
    const isPos = f.val >= 0;
    return `<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-[#1a2335]">
      <div class="flex justify-between text-xs mb-1">
        <span class="font-semibold">${f.who}</span>
        <span class="mono font-bold ${isPos ? 'text-emerald-400' : 'text-rose-400'}">${isPos ? '+' : ''}₹${f.val} Cr</span>
      </div>
      <div class="w-full h-2 rounded bg-slate-800 overflow-hidden">
        <div class="h-full rounded ${isPos ? 'bg-emerald-500' : 'bg-rose-500'}" style="width:${w}%"></div>
      </div>
    </div>`;
  }).join('');

  const mCtx = document.getElementById('cfMoneyFlowChart').getContext('2d');
  if (moneyFlowChartInst) moneyFlowChartInst.destroy();
  moneyFlowChartInst = new Chart(mCtx, {
    type: 'bar',
    data: {
      labels: flows.map(f => f.who),
      datasets: [{ label: 'Net Flow (₹ Cr)', data: flows.map(f => f.val), backgroundColor: flows.map(f => f.val >= 0 ? '#10b981' : '#f43f5e'), borderRadius: 5 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#94a3b8', font: { size: 10 } } }, y: { ticks: { color: '#94a3b8' } } } }
  });

  // Live Call / Put Option Chain Ladder (9 Strikes around ATM)
  const strikes = Array.from({ length: 9 }, (_, i) => atm + (i - 4) * step);
  document.getElementById('cfOptionChainBody').innerHTML = strikes.map((k, idx) => {
    const dist = (k - st.ltp) / st.ltp;
    const callOi = Math.round(120000 + Math.max(0, dist * 900000) + window.seededRandom(idx + k) * 95000);
    const putOi = Math.round(120000 + Math.max(0, -dist * 900000) + window.seededRandom(idx + k + 7) * 95000);
    const callChg = Math.round((window.seededRandom(idx + 3) - 0.35) * 28000);
    const putChg = Math.round((window.seededRandom(idx + 9) - 0.35) * 28000);
    const callLtp = Math.max(1.5, st.ltp - k + 28 + Math.abs(dist) * 120).toFixed(2);
    const putLtp = Math.max(1.5, k - st.ltp + 26 + Math.abs(dist) * 120).toFixed(2);
    const isAtm = k === atm;
    return `<tr class="${isAtm ? 'bg-amber-500/10 font-bold' : 'hover:bg-slate-800/30'}">
      <td class="px-2.5 py-2 mono text-right text-rose-400">${(callOi / 1000).toFixed(1)}K</td>
      <td class="px-2.5 py-2 mono text-right ${callChg >= 0 ? 'text-rose-300' : 'text-emerald-300'}">${callChg >= 0 ? '+' : ''}${(callChg / 1000).toFixed(1)}K</td>
      <td class="px-2.5 py-2 mono text-right">₹${callLtp}</td>
      <td class="px-3 py-2 mono text-center font-bold ${isAtm ? 'text-amber-400' : 'text-white'} bg-slate-900/50">${k}</td>
      <td class="px-2.5 py-2 mono text-left">₹${putLtp}</td>
      <td class="px-2.5 py-2 mono text-left ${putChg >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${putChg >= 0 ? '+' : ''}${(putChg / 1000).toFixed(1)}K</td>
      <td class="px-2.5 py-2 mono text-left text-emerald-400">${(putOi / 1000).toFixed(1)}K</td>
    </tr>`;
  }).join('');
};
