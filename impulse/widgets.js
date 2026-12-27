'use strict';

async function weatherJSON(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error('Weather service returned ' + response.status);
  return response.json();
}

function weatherLabel(code) {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorms';
}

function weatherGlyph(code) {
  if (code === 0) return 'sun';
  if (code <= 3) return 'cloud';
  if (code <= 48) return 'fog';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'rain';
  if (code <= 86) return 'snow';
  return 'storm';
}

function initWeather() {
  let forecastVersion = 0;
  let searchVersion = 0;
  const results = $('weather-results');

  async function refreshWeather() {
    const location = state.weatherLocation;
    const version = ++forecastVersion;
    $('forecast-place').textContent = location?.label || 'Location';
    if (!location || !state.layout.flat().includes('weather')) return;
    const parts = location.label.split(', ');
    $('weather-place').textContent = parts.length > 2 ? [parts[0], parts.at(-1)].join(', ') : location.label;
    $('weather-place').title = location.label;
    $('weather-current').hidden = true;
    $('weather-glyph').dataset.condition = 'pending';
    $('forecast').replaceChildren();
    $('weather-status').textContent = 'Loading weather…';
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      temperature_unit: state.units, latitude: location.latitude, longitude: location.longitude, timezone: 'auto',
      current: 'temperature_2m,apparent_temperature,weather_code',
      daily: 'temperature_2m_max,temperature_2m_min,weather_code', forecast_days: 3
    });
    try {
      const cached = localRead('forecast-cache');
      const fresh = cached?.url === url.href && Date.now() - cached.time < 600000;
      const data = fresh ? cached.data : await weatherJSON(url);
      if (!fresh && version === forecastVersion) {
        try { localStorage.setItem('impulse-forecast-cache', JSON.stringify({url:url.href,time:Date.now(),data})); } catch {}
      }
      const {current, daily, current_units: units} = data;
      if (version !== forecastVersion) return;
      const format = (value) => Math.round(value) + units.temperature_2m;
      $('weather-current').textContent = format(current.temperature_2m);
      $('weather-current').hidden = false;
      $('weather-glyph').dataset.condition = current.weather_code === 3 ? 'overcast' : weatherGlyph(current.weather_code);
      if (!fresh) replayMotion($('weather-current'), 'month-reveal');
      $('weather-status').textContent = weatherLabel(current.weather_code) + ' · Feels like ' + format(current.apparent_temperature);
      daily.time.forEach((date, index) => {
        const day = document.createElement('div');
        const label = document.createElement('span');
        const temperatures = document.createElement('strong');
        label.textContent = new Date(date + 'T12:00:00').toLocaleDateString(undefined, {weekday: 'short'});
        temperatures.textContent = Math.round(daily.temperature_2m_max[index]) + '° / ' + Math.round(daily.temperature_2m_min[index]) + '°';
        day.title = weatherLabel(daily.weather_code[index]);
        const glyph = new Image(17, 17);
        glyph.src = 'assets/tabler/' + weatherGlyph(daily.weather_code[index]) + '.svg';
        glyph.alt = day.title;
        day.append(label, glyph, temperatures);
        $('forecast').append(day);
      });
    } catch {
      if (version === forecastVersion) {
        $('weather-status').textContent = 'Weather is unavailable. Choose Location to try again.';
      }
    }
  }

  $('weather-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = $('weather-query').value.trim();
    if (query.length < 2) return;
    const version = ++searchVersion;
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search = new URLSearchParams({name: query, count: 6, language: navigator.language.split('-')[0]});
    results.textContent = 'Searching…';
    try {
      const data = await weatherJSON(url);
      if (version !== searchVersion) return;
      results.textContent = data.results?.length ? '' : 'No locations found.';
      for (const city of data.results || []) {
        const label = [...new Set([city.name, city.admin1, city.country].filter(Boolean))].join(', ');
        results.append(button(label, () => {
          save('weatherLocation', {label, latitude: city.latitude, longitude: city.longitude});
          if(state.sunMode)applyAppearance();
          $('weather-settings').close();
          refreshWeather();
        }));
      }
    } catch {
      if (version === searchVersion) results.textContent = 'Location search is unavailable. Try again.';
    }
  });

  refreshWeather();
  document.addEventListener('forecast-change', refreshWeather);
  setInterval(refreshWeather, 20 * 60 * 1000);
}

function calendarKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

function initCalendar() {
  let selected = new Date();
  let month = new Date(selected.getFullYear(), selected.getMonth(), 1);

  function renderCalendar() {
    const today = calendarKey(new Date());
    const selectedKey = calendarKey(selected);
    $('calendar-month').textContent = month.toLocaleDateString(undefined, {month: 'long', year: 'numeric'});
    const grid = $('calendar-grid');
    grid.replaceChildren();
    for (let offset = 0; offset < 7; offset += 1) {
      const label = document.createElement('span');
      label.className = 'weekday';
      label.textContent = new Date(2024, 0, 7 + Number(state.firstDay) + offset).toLocaleDateString(undefined, {weekday: 'short'});
      grid.append(label);
    }
    const year = month.getFullYear();
    const index = month.getMonth();
    const days = new Date(year, index + 1, 0).getDate();
    const offset = (month.getDay() + 7 - Number(state.firstDay)) % 7;
    for (let i = offset; i > 0; i -= 1) {
      const filler = document.createElement('span');
      filler.className = 'calendar-filler';
      filler.setAttribute('aria-hidden', 'true');
      filler.textContent = new Date(year, index, 1 - i).getDate();
      grid.append(filler);
    }

    for (let day = 1; day <= days; day += 1) {
      const date = new Date(year, index, day);
      const key = calendarKey(date);
      const entry = button(String(day), () => {
        selected = date;
        renderCalendar();
        grid.querySelector('[aria-pressed="true"]').focus();
      });
      entry.className = 'calendar-day';
      entry.setAttribute('aria-label', date.toLocaleDateString(undefined, {dateStyle: 'full'}));
      entry.setAttribute('aria-pressed', String(selectedKey === key));
      if (key === today) entry.setAttribute('aria-current', 'date');
      if (state.calendarEvents[key]?.length) entry.classList.add('has-events');
      grid.append(entry);
    }
    for (let next = 1; (offset + days + next - 1) % 7 !== 0; next += 1) {
      const filler = document.createElement('span');
      filler.className = 'calendar-filler';
      filler.setAttribute('aria-hidden', 'true');
      filler.textContent = next;
      grid.append(filler);
    }
    renderUpcoming();
    $('agenda-date').textContent = selected.toLocaleDateString(undefined, {weekday:'long', month:'short', day:'numeric'});
    const events = state.calendarEvents[selectedKey] || [];
    $('agenda-empty').hidden = events.length > 0;
    $('agenda-events').replaceChildren();
    for (const name of events) {
      const row = document.createElement('li');
      row.textContent = name;
      $('agenda-events').append(row);
    }
    $('calendar-event').lastChild.textContent = events.length ? 'Manage events' : 'Add event';
  }

  function moveMonth(offset) {
    month = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    selected = month;
    renderCalendar();
    replayMotion($('calendar-grid'), 'month-reveal');
  }

  function renderEvents() {
    const key = calendarKey(selected);
    $('event-heading').textContent = selected.toLocaleDateString(undefined, {dateStyle: 'long'});
    $('event-list').replaceChildren();
    (state.calendarEvents[key] || []).forEach((name, index) => {
      const row = document.createElement('li');
      const title = document.createElement('span');
      title.textContent = name;
      row.append(title, button('Remove', () => {
        const existing = state.calendarEvents[key].filter((_, position) => position !== index);
        save('calendarEvents', {...state.calendarEvents, [key]: existing});
        renderEvents();
        renderCalendar();
        $('event-name').focus();
      }));
      $('event-list').append(row);
    });
  }

  document.addEventListener("calendar-change",()=>{renderCalendar(); if ($("event-settings").open) renderEvents();});
  $('calendar-prev').addEventListener('click', () => moveMonth(-1));
  $('calendar-next').addEventListener('click', () => moveMonth(1));
  $('calendar-today').addEventListener('click', () => {
    selected = new Date();
    month = new Date(selected.getFullYear(), selected.getMonth(), 1);
    renderCalendar();
  });
  $('calendar-event').addEventListener('click', () => {
    renderEvents();
    openDialog('event-settings');
  });
  $('event-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('event-name').value.trim();
    if (!name) return;
    const key = calendarKey(selected);
    save('calendarEvents', {...state.calendarEvents, [key]: [...(state.calendarEvents[key] || []), name]});
    $('event-name').value = '';
    renderEvents();
    renderCalendar();
  });
  renderCalendar();
}

dashboardReady.then(() => {
  initWeather();
  initCalendar();
});
