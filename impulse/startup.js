// Start extension I/O before styles, widgets and the glass bundle load.
const storage = (globalThis.browser || globalThis.chrome)?.storage?.local;
const startupPrefs = storage?.get(null).catch(() => null);
const root = document.documentElement;
root.classList.add('starting');
try {
  root.style.backgroundColor = localStorage.getItem('impulse-base') || '#101919';
} catch {}
function revealDashboard() {
  root.classList.remove('starting');
  root.style.removeProperty('background-color');
}
setTimeout(revealDashboard, 1800);
