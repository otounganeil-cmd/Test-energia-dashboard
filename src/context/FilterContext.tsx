'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Filters } from '@/types';

export const DEFAULT_FILTERS: Filters = { period: '12M', region: 'all', plant: 'all', technology: 'all', segment: 'all' };
const KEY = 'energia.filters.v1';

interface FilterState {
  filters: Filters;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  patchFilters: (patch: Partial<Filters>) => void;
  reset: () => void;
  activeCount: number;
}

const FilterContext = createContext<FilterState | null>(null);

function readStored(): Filters {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_FILTERS;
}

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [hydrated, setHydrated] = useState(false);

  // Restore saved filters after mount (localStorage is not available during server rendering)
  useEffect(() => {
    setFilters(readStored());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(filters));
    } catch {
      /* ignore */
    }
  }, [filters, hydrated]);

  const setFilter = useCallback(<K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => {
      const next = { ...f, [key]: value };
      // Keep plant consistent with region / technology
      if (key === 'region' || key === 'technology') next.plant = 'all';
      return next;
    });
  }, []);
  const patchFilters = useCallback((patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const reset = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const activeCount = (['region', 'plant', 'technology', 'segment'] as const).filter((k) => filters[k] !== 'all').length + (filters.period !== '12M' ? 1 : 0);

  const value = useMemo(() => ({ filters, setFilter, patchFilters, reset, activeCount }), [filters, setFilter, patchFilters, reset, activeCount]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error('useFilters must be used inside FilterProvider');
  return ctx;
}
