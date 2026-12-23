// Weather data, climate charts and the weather-fire comparison
const WEATHER_URL = 'https://archive-api.open-meteo.com/v1/archive?latitude=33.74&longitude=73.05&start_date=1981-01-01&end_date=2025-12-31&daily=temperature_2m_max,relative_humidity_2m_min,wind_speed_10m_max,precipitation_sum&timezone=Asia%2FKarachi';

function slope(x, y) {
  const mx = mean(x), my = mean(y);
  return x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0);
}

async function loadWeather() {
  const res = await fetch(WEATHER_URL);
  if (!res.ok) throw new Error(res.status);
  const d = (await res.json()).daily, Y = {};
  d.time.forEach((t, i) => {
    const y = t.slice(0, 4), m = +t.slice(5, 7);
    const o = Y[y] || (Y[y] = { hot: 0, temp: [], rain: 0 });
    o.rain += d.precipitation_sum[i] || 0;
    if (m < 4 || m > 6) return;
    const T = d.temperature_2m_max[i], H = d.relative_humidity_2m_min[i], W = d.wind_speed_10m_max[i];
    if (T != null) o.temp.push(T);
    if (T >= 35 && H != null && H <= 25 && W >= 10) o.hot++;
  });
  const years = Object.keys(Y).sort();
  const hot = years.map(y => Y[y].hot);
  const temp = years.map(y => +mean(Y[y].temp).toFixed(2));
  const rain = years.map(y => Math.round(Y[y].rain));
  state.weather = { years, hot };
  drawChart('c1', years, hot, 'Days');
  drawChart('c2', years, temp, '°C', 'line');
  drawChart('c3', years, rain, 'mm', 'bar', STEEL);
  summarise(years.map(Number), hot, temp, rain);
  compare();
}

function summarise(n, hot, temp, rain) {
  const late = a => mean(a.slice(-20)), early = a => mean(a.slice(0, 20));
  const diff = a => late(a) - early(a);
  const sign = v => (v > 0 ? '+' : '') + v.toFixed(1);
  const word = v => v > 0 ? 'risen' : v < 0 ? 'fallen' : 'not changed';
  const line = (name, a, unit) => `${name}: ${early(a).toFixed(1)} ${unit} (1981–2000) and ${late(a).toFixed(1)} ${unit} (2006–2025); linear trend ${(slope(n, a) * 10).toFixed(2)} ${unit} per decade.`;
  $('k1').textContent = late(hot).toFixed(1);
  $('k2').textContent = sign(diff(temp)) + ' °C';
  $('k3').textContent = sign(diff(rain)) + ' mm';
  $('verdict').textContent = `Comparing 2006–2025 with 1981–2000, hot, dry, windy days have ${word(diff(hot))}, April–June maximum temperature has ${word(diff(temp))} and yearly rainfall has ${word(diff(rain))}.`;
  $('findings').innerText = [line('Hot, dry, windy days', hot, 'days'), line('April–June maximum temperature', temp, '°C'), line('Yearly rainfall', rain, 'mm')].join('\n\n');
  $('save').disabled = false;
  $('save').onclick = () => download('margalla_yearly.csv', 'year,hot_dry_windy_days,amj_tmax_c,rain_mm\n' + n.map((y, i) => [y, hot[i], temp[i], rain[i]].join()).join('\n'));
}

function compare() {
  const W = state.weather, F = state.fires;
  if (!W || !F || !F.length) return;
  const count = {};
  F.forEach(f => count[f.year] = (count[f.year] || 0) + 1);
  const first = Math.min(...Object.keys(count).map(Number)), x = [], y = [];
  let rows = '<tr><th>Year</th><th>Hot, dry, windy days</th><th>Fire detections</th></tr>';
  W.years.forEach((yr, i) => {
    if (+yr < first) return;
    x.push(W.hot[i]); y.push(count[yr] || 0);
    rows += `<tr><td>${+yr}</td><td>${W.hot[i]}</td><td>${count[yr] || 0}</td></tr>`;
  });
  $('tbl').innerHTML = rows;
  const mx = mean(x), my = mean(y);
  const sum = fn => x.reduce((a, v, i) => a + fn(v - mx, y[i] - my), 0);
  const r = sum((a, b) => a * b) / Math.sqrt(sum(a => a * a) * sum((a, b) => b * b));
  $('corr').textContent = Number.isFinite(r)
    ? `Correlation (r) for ${first}–2025: ${r.toFixed(2)}. Values near 0 mean little linear link and values near 1 a strong one. This does not prove cause.`
    : 'Not enough variation to calculate a correlation.';
}
