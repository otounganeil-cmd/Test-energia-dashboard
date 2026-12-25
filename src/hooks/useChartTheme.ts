'use client';

import { useEffect, useState } from 'react';

const KEYS = ['accent', 'good', 'warn', 'bad', 'ink', 'muted', 'grid', 'prev', 'surface', 'border', 'c1', 'c2', 'c3', 'c4', 'c5', 'navy'] as const;
export type ChartTheme = Record<(typeof KEYS)[number], string>;

// Light-theme values used during server rendering, replaced on mount by the live CSS tokens.
const FALLBACK: ChartTheme = {
  accent: 'rgb(20,112,245)', good: 'rgb(17,150,90)', warn: 'rgb(226,124,16)', bad: 'rgb(214,48,49)', ink: 'rgb(14,27,46)',
  muted: 'rgb(92,107,130)', grid: 'rgb(228,233,240)', prev: 'rgb(150,163,184)', surface: 'rgb(255,255,255)', border: 'rgb(224,230,238)',
  c1: 'rgb(20,112,245)', c2: 'rgb(16,163,178)', c3: 'rgb(104,88,214)', c4: 'rgb(196,154,26)', c5: 'rgb(128,146,170)', navy: 'rgb(10,26,50)',
};

function read(): ChartTheme {
  if (typeof document === 'undefined') return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(KEYS.map((k) => [k, `rgb(${cs.getPropertyValue(`--${k}`).trim().split(/\s+/).join(',')})`])) as ChartTheme;
}

/** Resolved chart colors that follow the light/dark theme (needed for SVG export too). */
export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState<ChartTheme>(FALLBACK);
  useEffect(() => {
    const update = () => setTheme(read());
    update();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', update);
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq.removeEventListener('change', update);
      obs.disconnect();
    };
  }, []);
  return theme;
}

export const seriesColors = (t: ChartTheme) => [t.c1, t.c2, t.c3, t.c4, t.c5];
