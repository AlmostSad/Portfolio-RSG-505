// Shared settings and helpers
const BOX = [[33.68, 72.80], [33.83, 73.20]];
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const ROSE = '#8a2f45', STEEL = '#5b6b7a';
const state = { weather: null, fires: null };
const $ = id => document.getElementById(id);
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const charts = {};

function drawChart(id, labels, data, label, type = 'bar', color = ROSE) {
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart($(id), {
    type,
    data: { labels, datasets: [{ label, data, backgroundColor: color, borderColor: color }] },
    options: { maintainAspectRatio: false }
  });
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
}
