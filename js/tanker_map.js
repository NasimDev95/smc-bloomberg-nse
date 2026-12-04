// Global Oil & Gas Tanker Satellite Map (Leaflet + Esri World Imagery Satellite Tiles)
let tankerLeafletMap = null;
let tankerLayerGroup = null;

const CHOKEPOINTS = [
  { name: 'Strait of Hormuz (21M bpd Oil/LNG)', lat: 26.56, lon: 56.25 },
  { name: 'Strait of Malacca (16M bpd Oil)', lat: 2.50, lon: 101.20 },
  { name: 'Suez Canal & Red Sea', lat: 29.96, lon: 32.55 },
  { name: 'Jamnagar Refinery (RELIANCE)', lat: 22.35, lon: 69.85 },
  { name: 'Dahej LNG Terminal (India)', lat: 21.70, lon: 72.55 }
];

window.renderTankerMapPage = function() {
  const container = document.getElementById('tankerMapContainer');
  if (!container) return;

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

  if (typeof L === 'undefined') {
    container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">Leaflet map library loading...</div>`;
    return;
  }

  if (!tankerLeafletMap) {
    tankerLeafletMap = L.map('tankerMapContainer', { center: [22.0, 58.0], zoom: 3, minZoom: 2, worldCopyJump: true });
    // Esri World Imagery Satellite Tiles
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP',
      maxZoom: 18
    }).addTo(tankerLeafletMap);
    // Esri Country Boundaries & Port Labels Overlay
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, opacity: 0.75
    }).addTo(tankerLeafletMap);
    tankerLayerGroup = L.layerGroup().addTo(tankerLeafletMap);
  } else {
    setTimeout(() => tankerLeafletMap.invalidateSize(), 60);
  }

  tankerLayerGroup.clearLayers();

  // Chokepoint Markers
  CHOKEPOINTS.forEach(cp => {
    L.circleMarker([cp.lat, cp.lon], { radius: 5, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.5, weight: 1.5 })
      .bindPopup(`<div class="text-xs font-bold text-slate-900">${cp.name}</div>`)
      .addTo(tankerLayerGroup);
  });

  // Tanker Corridors & Live Vessel Markers
  fleet.forEach(v => {
    const latlngs = v.corridor.map(c => [c[1], c[0]]);
    L.polyline(latlngs, { color: v.type === 'OIL' ? '#f59e0b' : '#06b6d4', weight: 2, dashArray: '5, 5', opacity: 0.8 }).addTo(tankerLayerGroup);

    const marker = L.circleMarker([v.lat, v.lon], {
      radius: 7,
      color: '#ffffff',
      weight: 1.5,
      fillColor: v.type === 'OIL' ? '#f59e0b' : '#06b6d4',
      fillOpacity: 0.95
    }).addTo(tankerLayerGroup);

    const infoHtml = `<div class="text-xs text-slate-900"><strong>${v.name}</strong> (${v.type})<br/>Cargo: ${v.cargo}<br/>${v.origin} &rarr; ${v.dest}<br/>Speed: ${v.speed} | ${v.status}</div>`;
    marker.bindPopup(infoHtml);
    marker.on('click', () => {
      document.getElementById('tankerSelectedBox').innerHTML = `
        <div class="font-bold text-amber-400">${v.name} (${v.type} TANKER)</div>
        <div class="mt-1">Cargo: <span class="text-white">${v.cargo}</span></div>
        <div>Route: <span class="text-cyan-400">${v.origin} &rarr; ${v.dest}</span></div>
        <div class="mono text-[10px] text-slate-400 mt-1">Lat ${v.lat.toFixed(2)}&deg;, Lon ${v.lon.toFixed(2)}&deg; &middot; Speed ${v.speed} &middot; ${v.status}</div>
      `;
    });
  });

  document.querySelectorAll('.tanker-row').forEach(row => {
    row.addEventListener('click', () => {
      const v = window.TANKER_FLEET.find(x => x.id === row.dataset.tanker);
      if (v && tankerLeafletMap) {
        tankerLeafletMap.flyTo([v.lat, v.lon], 5, { duration: 0.8 });
        document.getElementById('tankerSelectedBox').innerHTML = `
          <div class="font-bold text-amber-400">${v.name} (${v.type} TANKER)</div>
          <div class="mt-1">Cargo: <span class="text-white">${v.cargo}</span></div>
          <div>Route: <span class="text-cyan-400">${v.origin} &rarr; ${v.dest}</span></div>
          <div class="mono text-[10px] text-slate-400 mt-1">Lat ${v.lat.toFixed(2)}&deg;, Lon ${v.lon.toFixed(2)}&deg; &middot; Speed ${v.speed} &middot; ${v.status}</div>
        `;
      }
    });
  });
};
