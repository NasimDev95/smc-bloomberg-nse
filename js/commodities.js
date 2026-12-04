// Global Crypto, Precious Metals & Energy Commodities Board
window.renderCommoditiesPage = function() {
  const cat = window.state.commodityCat || 'ALL';
  const list = window.state.commodities.filter(c => cat === 'ALL' || c.category === cat);

  document.getElementById('commoditiesTableBody').innerHTML = list.map(c => {
    const isPos = c.chgPct >= 0;
    return `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td class="px-3.5 py-2.5 font-bold">${c.id} <span class="text-slate-400 font-normal ml-1">${c.name}</span></td>
      <td class="px-3.5 py-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800">${c.category}</span></td>
      <td class="px-3.5 py-2.5 text-right mono font-bold">$${c.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span class="text-[10px] text-slate-500">${c.unit}</span></td>
      <td class="px-3.5 py-2.5 text-right mono font-semibold ${isPos ? 'text-emerald-400' : 'text-rose-400'}">${isPos ? '+' : ''}${c.chgPct.toFixed(2)}%</td>
      <td class="px-3.5 py-2.5 text-right mono text-amber-400">₹${c.inrPrice.toLocaleString('en-IN')} <span class="text-[10px] text-slate-500">${c.inrUnit || 'INR'}</span></td>
      <td class="px-3.5 py-2.5 text-right mono text-slate-400">${c.vol}</td>
      <td class="px-3.5 py-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${c.bias.includes('BULLISH') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">${c.bias}</span></td>
    </tr>`;
  }).join('');

  const gold = window.state.commodities.find(x => x.id === 'XAU');
  const silver = window.state.commodities.find(x => x.id === 'XAG');
  const btc = window.state.commodities.find(x => x.id === 'BTC');
  const wti = window.state.commodities.find(x => x.id === 'WTI');
  const lng = window.state.commodities.find(x => x.id === 'LNG_JKM');
  if (gold && silver) document.getElementById('macroGoldSilverRatio').textContent = (gold.price / silver.price).toFixed(1) + 'x';
  if (btc) document.getElementById('macroBtcKpi').textContent = `$${btc.price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  if (wti) document.getElementById('macroWtiKpi').textContent = `$${wti.price.toFixed(2)}`;
  if (lng) document.getElementById('macroLngKpi').textContent = `$${lng.price.toFixed(2)}`;
};
