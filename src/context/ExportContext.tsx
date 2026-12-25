'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Row } from '@/lib/export';

export type ExportRequest =
  | { kind: 'csv'; label: string; rows: Row[] }
  | { kind: 'image'; label: string; dataUrl: string }
  | { kind: 'page' };

interface ExportState {
  datasets: { id: string; label: string; rows: Row[] }[];
  register: (id: string, label: string, rows: Row[]) => void;
  unregister: (id: string) => void;
  request: ExportRequest | null;
  open: (r: ExportRequest) => void;
  close: () => void;
}

const Ctx = createContext<ExportState | null>(null);

export function ExportProvider({ children }: { children: ReactNode }) {
  const [map, setMap] = useState<Record<string, { label: string; rows: Row[] }>>({});
  const [request, setRequest] = useState<ExportRequest | null>(null);
  const register = useCallback((id: string, label: string, rows: Row[]) => setMap((m) => ({ ...m, [id]: { label, rows } })), []);
  const unregister = useCallback((id: string) => setMap((m) => {
    const n = { ...m };
    delete n[id];
    return n;
  }), []);
  const datasets = useMemo(() => Object.entries(map).map(([id, v]) => ({ id, ...v })), [map]);
  const value = useMemo(
    () => ({ datasets, register, unregister, request, open: setRequest, close: () => setRequest(null) }),
    [datasets, register, unregister, request],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useExport() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useExport must be used inside ExportProvider');
  return c;
}

/** Make a table's current (filtered) rows available to the page-level export. */
export function useRegisterExport(id: string, label: string, rows: Row[] | undefined) {
  const { register, unregister } = useExport();
  const idRef = useRef(id);
  useEffect(() => {
    if (rows) register(idRef.current, label, rows);
  }, [rows, label, register]);
  useEffect(() => () => unregister(idRef.current), [unregister]);
}
