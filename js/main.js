// Page events and start-up
MONTHS.forEach((m, i) => $('month').add(new Option(m, i + 1)));
$('year').onchange = drawFires;
$('month').onchange = drawFires;
$('dark').onclick = () => document.body.classList.toggle('dark');
$('file').onchange = async e => { const f = e.target.files[0]; if (f) showFires(await f.text()); };

fetch('fires.csv')
  .then(r => r.ok ? r.text() : null)
  .then(t => { if (t) showFires(t); })
  .catch(() => {});

loadWeather().catch(err => {
  console.error(err);
  $('findings').textContent = 'Weather data did not load. Wait a minute and refresh.';
  $('verdict').textContent = 'weather data is unavailable right now.';
});
