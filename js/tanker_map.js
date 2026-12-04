// Global Oil & Gas Tanker Vector Map (D3 + TopoJSON world-atlas)
let worldGeoCache = null;

window.renderTankerMapPage = async function() {
  const container = document.getElementById('tankerMapContainer');
  if (!container) return;
  const W = container.clientWidth || 800;
  const H = container.clientHeight || 420;

  // Render Fleet Table
  const filter = window.state.tankerFilter || 'ALL';
  const fleet = window.TANKER_FLEET.filter(v => filter === 'ALL' || v.type === filter);
  document.getElementById('tankerFleetList').innerHTML = fleet.map(v => `
    <div data-tanker="${v.id}" class="tanker-row cursor-pointer p-2.5 rounded-lg border border-slate-200 dark:border-[#1a2335] bg-slate-50 dark:bg-[#0d1424] hover:border-amber-500/50 transition">
      <div class="flex items-center justify-between text-xs font-bold">
        <span class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full ${v.type === 'OIL' ? 'bg-amber-400' : 'bg-cyan-400'}"></span>
          ${v.name}
        </span>
        <span class="mono text-[10px] px-1.5 py-0.5 rounded ${v.type === 'OIL' ? 'bg-amber-500/20 text-amber-400' : 'bg-cyan-500/20 text-cyan-400'}">${v.type}</span>
      </div>
      <div class="text-[11px] text-slate-400 mt-1">${v.cargo}</div>
      <div class="flex justify-between text-[10px] mono text-slate-500 mt-1">
        <span>${v.origin} &rarr; ${v.dest}</span>
        <span class="text-emerald-400">${v.speed}</span>
      </div>
    </div>
  `).join('');

  if (typeof d3 === 'undefined') {
    container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">D3 map library loading or offline.</div>`;
    return;
  }

  container.innerHTML = '';
  const svg = d3.select(container).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('class', 'w-full h-full');
  const projection = d3.geoNaturalEarth1().scale(W / 5.4).translate([W / 2, H / 1.9]);
  const path = d3.geoPath(projection);

  // Ocean & Graticule
  svg.append('path').datum(d3.geoGraticule10()).attr('d', path).attr('fill', 'none').attr('stroke', 'rgba(148,163,184,0.12)').attr('stroke-width', 0.6);

  if (!worldGeoCache && typeof topojson !== 'undefined') {
    try {
      const res = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
      if (res.ok) worldGeoCache = await res.json();
    } catch (e) {}
  }

  if (worldGeoCache && typeof topojson !== 'undefined') {
    const countries = topojson.feature(worldGeoCache, worldGeoCache.objects.countries);
    svg.append('g').selectAll('path').data(countries.features).join('path')
      .attr('d', path).attr('fill', '#11192c').attr('stroke', '#22304d').attr('stroke-width', 0.5);
  }

  // Maritime Corridors & Tanker Markers
  fleet.forEach(v => {
    const lineGeo = { type: 'LineString', coordinates: v.corridor };
    svg.append('path').datum(lineGeo).attr('d', path)
      .attr('fill', 'none').attr('stroke', v.type === 'OIL' ? 'rgba(245,158,11,0.45)' : 'rgba(6,182,212,0.45)')
      .attr('stroke-width', 1.6).attr('stroke-dasharray', '4,3');

    const [cx, cy] = projection([v.lon, v.lat]) || [0, 0];
    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`).style('cursor', 'pointer')
      .on('click', () => {
        document.getElementById('tankerSelectedBox').innerHTML = `
          <div class="font-bold text-amber-400">${v.name} (${v.type} TANKER)</div>
          <div class="mt-1">Cargo: <span class="text-white">${v.cargo}</span></div>
          <div>Route: <span class="text-cyan-400">${v.origin} &rarr; ${v.dest}</span></div>
          <div class="mono text-[10px] text-slate-400 mt-1">Lat ${v.lat.toFixed(1)}°, Lon ${v.lon.toFixed(1)}° · Speed ${v.speed} · ${v.status}</div>
        `;
      });
    g.append('circle').attr('r', 8).attr('fill', v.type === 'OIL' ? 'rgba(245,158,11,0.22)' : 'rgba(6,182,212,0.22)');
    g.append('circle').attr('r', 4).attr('fill', v.type === 'OIL' ? '#f59e0b' : '#06b6d4').attr('stroke', '#05080f').attr('stroke-width', 1);
    g.append('text').attr('x', 8).attr('y', 3).attr('fill', '#cbd5e1').attr('font-size', '9px').attr('font-family', 'JetBrains Mono').text(v.name.split(' ').slice(1).join(' '));
  });
};
