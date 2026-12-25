import type { PeriodKey } from '@/types';
import { monthLong } from './format';

export const PERIODS: { key: PeriodKey; label: string; short: string }[] = [
  { key: '1M', label: 'Dernier mois', short: '1 mois' },
  { key: '3M', label: '3 derniers mois', short: '3 mois' },
  { key: '6M', label: '6 derniers mois', short: '6 mois' },
  { key: 'YTD', label: 'Année en cours', short: 'Cumul annuel' },
  { key: '12M', label: '12 derniers mois', short: '12 mois' },
];

export interface PeriodWindow {
  current: string[];
  previous: string[];
  /** Same months one year earlier (may be partially unavailable). */
  lastYear: string[];
  length: number;
  label: string;
  rangeLabel: string;
  daily: boolean;
}

export function periodWindow(months: string[], period: PeriodKey): PeriodWindow {
  const end = months.length;
  const lastYear = months[end - 1].slice(0, 4);
  const len =
    period === '1M' ? 1 : period === '3M' ? 3 : period === '6M' ? 6 : period === 'YTD' ? months.filter((m) => m.startsWith(lastYear)).length : 12;
  const current = months.slice(end - len);
  const previous = months.slice(Math.max(0, end - 2 * len), end - len);
  const ly = current.map((m) => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`);
  const p = PERIODS.find((x) => x.key === period)!;
  return {
    current,
    previous,
    lastYear: ly,
    length: len,
    label: p.label,
    rangeLabel: len === 1 ? monthLong(current[0]) : `${monthLong(current[0])} – ${monthLong(current[len - 1])}`,
    daily: len <= 3,
  };
}

export const hoursIn = (months: string[]) =>
  months.reduce((s, m) => {
    const [y, mm] = m.split('-').map(Number);
    return s + new Date(y, mm, 0).getDate() * 24;
  }, 0);
