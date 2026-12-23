// Leaflet map, base layers, fire points and GIS tools
const map = L.map('map', { scrollWheelZoom: false }).fitBounds(BOX);
const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Imagery © Esri and contributors' }).addTo(map);
const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' });
const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)' });
const studyBox = L.rectangle(BOX, { color: '#ffffff', fill: false, interactive: false }).addTo(map);
const dots = L.layerGroup().addTo(map);
const ruler = L.layerGroup().addTo(map);
L.control.layers({ Satellite: satellite, Street: street, Terrain: topo }, { 'Fire detections': dots, 'Study area': studyBox }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);

let measuring = false, points = [];
const showCoords = e => $('coords').textContent = `Latitude ${e.latlng.lat.toFixed(5)}, Longitude ${e.latlng.lng.toFixed(5)} (WGS 84)`;
map.on('mousemove', showCoords);
map.on('click', e => {
  showCoords(e);
  if (!measuring) return;
  points.push(e.latlng);
  ruler.clearLayers();
  L.polyline(points, { color: '#ff5c7a', weight: 3 }).addTo(ruler);
  points.forEach(p => L.circleMarker(p, { radius: 4, color: '#fff' }).addTo(ruler));
  const metres = points.slice(1).reduce((s, p, i) => s + map.distance(points[i], p), 0);
  $('coords').textContent = `Distance: ${(metres / 1000).toFixed(2)} km (tap to add points)`;
});

$('measure').onclick = () => {
  measuring = !measuring;
  points = [];
  ruler.clearLayers();
  $('measure').classList.toggle('on', measuring);
  $('coords').textContent = measuring ? 'Tap the map to start measuring.' : 'Measuring stopped.';
};
$('locate').onclick = () => map.locate({ setView: true, maxZoom: 13 });
map.on('locationfound', e => L.circleMarker(e.latlng, { radius: 8, color: '#2b7bd1' }).addTo(map).bindPopup('You are here').openPopup());
map.on('locationerror', () => $('coords').textContent = 'Location is not available or was not allowed.');
$('zoom').onclick = () => map.fitBounds(BOX);

function drawFires() {
  const year = $('year').value, month = $('month').value;
  dots.clearLayers();
  const shown = (state.fires || []).filter(f => (!year || f.year === year) && (!month || f.month === +month));
  shown.forEach(f => L.circleMarker([f.lat, f.lon], { radius: 4, color: '#ff5c7a' }).bindPopup(`Detected ${f.date}<br>${f.lat}, ${f.lon}`).addTo(dots));
  if (state.fires) $('fires').textContent = `${shown.length} of ${state.fires.length} detections shown. One fire can produce several detections.`;
}

function showFires(text) {
  const rows = text.trim().split(/\r?\n/).map(r => r.split(','));
  const head = rows.shift();
  const la = head.indexOf('latitude'), lo = head.indexOf('longitude'), dt = head.indexOf('acq_date');
  if (la < 0 || lo < 0 || dt < 0) { $('fires').textContent = 'This file is not a FIRMS CSV.'; return; }
  const bounds = L.latLngBounds(BOX), kept = [head.join()];
  state.fires = [];
  rows.forEach(r => {
    const lat = +r[la], lon = +r[lo];
    if (!r[dt] || !bounds.contains([lat, lon])) return;
    kept.push(r.join());
    state.fires.push({ lat, lon, date: r[dt], year: r[dt].slice(0, 4), month: +r[dt].slice(5, 7) });
  });
  const count = {}, byMonth = Array(12).fill(0);
  state.fires.forEach(f => { count[f.year] = (count[f.year] || 0) + 1; byMonth[f.month - 1]++; });
  const years = Object.keys(count).sort();
  $('k4').textContent = state.fires.length;
  $('year').innerHTML = '<option value="">All years</option>' + years.map(y => `<option>${+y}</option>`).join('');
  drawChart('c4', years, years.map(y => count[y]), 'Detections per year');
  drawChart('c5', MONTHS, byMonth, 'Detections');
  $('keep').hidden = false;
  $('keep').onclick = () => download('fires.csv', kept.join('\n'));
  $('geojson').disabled = false;
  drawFires();
  compare();
}

$('geojson').onclick = () => download('margalla_fires.geojson', JSON.stringify({
  type: 'FeatureCollection',
  features: state.fires.map(f => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [f.lon, f.lat] }, properties: { date: f.date } }))
}));
