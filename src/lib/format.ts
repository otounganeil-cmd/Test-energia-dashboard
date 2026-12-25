const nf = (d: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const cache = new Map<number, Intl.NumberFormat>();
const f = (d: number) => {
  if (!cache.has(d)) cache.set(d, nf(d));
  return cache.get(d)!;
};

/** French number formatting with narrow no-break spaces as thousands separator. */
export const num = (v: number, digits = 0) => (Number.isFinite(v) ? f(digits).format(v).replace(/ /g, ' ') : '—');
export const pct = (v: number, digits = 1) => `${num(v, digits)} %`;
export const gwh = (v: number, digits = 0) => `${num(v, digits)} GWh`;
export const mw = (v: number, digits = 0) => `${num(v, digits)} MW`;
/** Million FCFA → "12,4 Md FCFA" or "845 M FCFA" */
export const fcfa = (millions: number) =>
  Math.abs(millions) >= 1000 ? `${num(millions / 1000, 1)} Md FCFA` : `${num(millions, 0)} M FCFA`;

export const signed = (v: number, digits = 1, unit = '%') => {
  const s = num(Math.abs(v), digits);
  const sign = v > 0.00001 ? '+' : v < -0.00001 ? '−' : '';
  return `${sign}${s}${unit ? ' ' + unit : ''}`;
};
export const signedPt = (v: number, digits = 1) => {
  const s = num(Math.abs(v), digits);
  const sign = v > 0.00001 ? '+' : v < -0.00001 ? '−' : '';
  return `${sign}${s} ${Math.abs(v) >= 2 ? 'pts' : 'pt'}`;
};

const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export const monthLabel = (key: string) => {
  const [y, m] = key.split('-');
  return `${MONTHS_SHORT[Number(m) - 1]} ${y.slice(2)}`;
};
export const monthLong = (key: string) => {
  const [y, m] = key.split('-');
  return `${MONTHS_LONG[Number(m) - 1]} ${y}`;
};
export const dayLabel = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${Number(d)} ${MONTHS_SHORT[Number(m) - 1]}`;
};
export const dateFr = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};
export const duration = (minutes: number) => {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};
export const timeFr = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
