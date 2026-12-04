const themeButton = document.querySelector('#theme-toggle');
const modeIcons = { light: '☾', dark: '☀' };

function updateTheme(mode) {
  const dark = mode === 'dark';
  document.documentElement.dataset.theme = mode;
  themeButton.textContent = modeIcons[mode];
  const label = dark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему';
  themeButton.title = label;
  themeButton.setAttribute('aria-label', label);
}
let preference = 'light';
try { if (localStorage.getItem('prostir-theme') === 'dark') preference = 'dark'; } catch {}
updateTheme(preference);
themeButton.addEventListener('click', () => {
  preference = preference === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('prostir-theme', preference); } catch {}
  updateTheme(preference);
});
