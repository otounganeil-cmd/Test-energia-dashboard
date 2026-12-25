'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useExport } from '@/context/ExportContext';
import { chartToPng, type Row } from '@/lib/export';
import { useChartTheme } from '@/hooks/useChartTheme';
import { EmptyState } from './States';

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** rows behind the chart, offered as CSV */
  data?: Row[];
  empty?: boolean;
  className?: string;
  bodyClassName?: string;
  index?: number;
}

export function ChartCard({ title, subtitle, actions, children, data, empty, className = '', bodyClassName = '', index = 0 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { open } = useExport();
  const theme = useChartTheme();
  const [busy, setBusy] = useState(false);

  const exportPng = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const dataUrl = await chartToPng(ref.current, title, theme.surface, theme.ink);
      open({ kind: 'image', label: title, dataUrl });
    } catch {
      /* chart not rendered yet */
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`card flex min-w-0 flex-col animate-rise ${className}`} style={{ animationDelay: `${index * 50}ms` }}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>}
        </div>
        <div className="no-print flex flex-wrap items-center gap-1.5">
          {actions}
          {!empty && (
            <>
              {data && (
                <button className="btn-icon h-8 w-8" onClick={() => open({ kind: 'csv', label: title, rows: data })} aria-label={`Exporter les données de « ${title} » en CSV`} title="Exporter les données (CSV)">
                  <FileSpreadsheet size={15} />
                </button>
              )}
              <button className="btn-icon h-8 w-8" onClick={exportPng} aria-label={`Télécharger le graphique « ${title} »`} title="Télécharger le graphique (PNG)">
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              </button>
            </>
          )}
        </div>
      </header>
      <div ref={ref} className={`min-w-0 flex-1 px-3 pb-4 pt-3 sm:px-4 ${bodyClassName}`}>
        {empty ? <EmptyState compact /> : children}
      </div>
    </section>
  );
}
