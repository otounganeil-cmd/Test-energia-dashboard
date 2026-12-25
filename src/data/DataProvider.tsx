'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Dataset } from '@/types';
import { createRepository, type DataRepository } from './repository';

interface DataState {
  data: Dataset | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  source: string;
  refresh: () => void;
  simulateErrors: boolean;
  setSimulateErrors: (v: boolean) => void;
}

const DataContext = createContext<DataState | null>(null);

// Displayed timestamp on first load, as specified: "Aujourd'hui, 17:25".
const INITIAL_UPDATE = (() => {
  const d = new Date();
  d.setHours(17, 25, 0, 0);
  return d;
})();

export function DataProvider({ children }: { children: ReactNode }) {
  const [simulateErrors, setSimulateErrors] = useState(false);
  const simRef = useRef(simulateErrors);
  simRef.current = simulateErrors;
  const repo: DataRepository = useMemo(() => createRepository(() => simRef.current), []);

  const [data, setData] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const first = useRef(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    repo
      .loadDataset()
      .then((d) => {
        setData(d);
        setLastUpdated(first.current ? INITIAL_UPDATE : new Date());
        first.current = false;
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [repo]);

  useEffect(load, [load]);

  const value = useMemo(
    () => ({ data, loading, error, lastUpdated, source: repo.name, refresh: load, simulateErrors, setSimulateErrors }),
    [data, loading, error, lastUpdated, repo.name, load, simulateErrors],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
