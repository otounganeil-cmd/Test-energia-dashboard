export type ThemePref = 'system' | 'light' | 'dark';
const KEY = 'energia.theme';

export function getThemePref(): ThemePref {
  try {
    return (localStorage.getItem(KEY) as ThemePref) || 'system';
  } catch {
    return 'system';
  }
}
export function setThemePref(p: ThemePref) {
  try {
    localStorage.setItem(KEY, p);
  } catch {
    /* ignore */
  }
  applyTheme(p);
}
function applyTheme(p: ThemePref) {
  const root = document.documentElement;
  if (p === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', p);
}
/** Only applies an explicit user choice; otherwise the host/OS theme is kept. */
export function applyStoredTheme() {
  const p = getThemePref();
  if (p !== 'system') applyTheme(p);
}
