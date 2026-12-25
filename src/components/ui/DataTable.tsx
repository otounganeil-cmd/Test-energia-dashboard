'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, FileSpreadsheet, Search } from 'lucide-react';
import { useExport, useRegisterExport } from '@/context/ExportContext';
import type { Row } from '@/lib/export';
import { EmptyState } from './States';

export interface Column<T> {
  key: string;
  header: string;
  /** raw value used for sorting, searching and CSV export */
  value: (row: T) => string | number | null;
  render?: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: string;
  hideOnMobile?: boolean;
}

interface Props<T> {
  id: string;
  title: string;
  subtitle?: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  pageSize?: number;
  searchable?: boolean;
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  actions?: ReactNode;
  highlight?: (row: T) => boolean;
  onRowClick?: (row: T) => void;
  footer?: ReactNode;
  index?: number;
  compact?: boolean;
}

export function DataTable<T>({ id, title, subtitle, rows, columns, rowKey, pageSize = 10, searchable = true, defaultSort, actions, highlight, onRowClick, footer, index = 0, compact = false }: Props<T>) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(defaultSort ?? null);
  const [page, setPage] = useState(0);
  const { open } = useExport();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let r = q ? rows.filter((row) => columns.some((c) => String(c.value(row) ?? '').toLowerCase().includes(q))) : rows;
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        r = [...r].sort((a, b) => {
          const va = col.value(a);
          const vb = col.value(b);
          const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va ?? '').localeCompare(String(vb ?? ''), 'fr');
          return sort.dir === 'asc' ? cmp : -cmp;
        });
      }
    }
    return r;
  }, [rows, columns, query, sort]);

  const csvRows: Row[] = useMemo(
    () => filtered.map((r) => Object.fromEntries(columns.map((c) => [c.header, c.value(r)]))),
    [filtered, columns],
  );
  useRegisterExport(id, title, csvRows);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * pageSize, (current + 1) * pageSize);

  const toggleSort = (key: string) => {
    setPage(0);
    setSort((s) => (s?.key === key ? (s.dir === 'desc' ? { key, dir: 'asc' } : null) : { key, dir: 'desc' }));
  };
  const alignClass = (a?: string) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left');

  return (
    <section className="card min-w-0 animate-rise" style={{ animationDelay: `${index * 50}ms` }}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">
            {subtitle ? `${subtitle} · ` : ''}
            {filtered.length.toLocaleString('fr-FR')} ligne{filtered.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          {actions}
          {searchable && (
            <label className="relative">
              <span className="sr-only">Rechercher dans « {title} »</span>
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id={`search-${id}`}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Rechercher…"
                className="h-8 w-40 rounded-lg border border-line bg-surface pl-8 pr-2 text-[13px] text-ink placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 sm:w-48"
              />
            </label>
          )}
          <button className="btn h-8" onClick={() => open({ kind: 'csv', label: title, rows: csvRows })} disabled={!filtered.length}>
            <FileSpreadsheet size={14} /> CSV
          </button>
        </div>
      </header>

      {filtered.length === 0 ? (
        <EmptyState compact title={query ? 'Aucun résultat pour cette recherche' : undefined} />
      ) : (
        <div className="scroll-thin overflow-x-auto">
          <table className={`w-full border-collapse text-[13px] ${compact ? 'min-w-[640px]' : 'min-w-[720px]'}`}>
            <thead>
              <tr className="border-y border-line bg-surface-2">
                {columns.map((c) => (
                  <th key={c.key} scope="col" style={{ width: c.width }} className={`whitespace-nowrap ${compact ? 'px-3' : 'px-4'} py-2.5 font-semibold ${alignClass(c.align)}`}>
                    <button
                      onClick={() => toggleSort(c.key)}
                      className={`inline-flex items-center gap-1 text-[11.5px] uppercase tracking-[0.06em] text-muted hover:text-ink focus-visible:outline-none focus-visible:text-accent ${c.align === 'right' ? 'flex-row-reverse' : ''}`}
                    >
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr
                  key={rowKey(r)}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={`border-b border-line/70 last:border-0 transition-colors hover:bg-surface-2 ${highlight?.(r) ? 'bg-accent/5' : ''} ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`${compact ? 'px-3 whitespace-nowrap' : 'px-4'} py-2.5 text-ink tnum ${alignClass(c.align)}`}>
                      {c.render ? c.render(r) : c.value(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(pages > 1 || footer) && (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-[12.5px] text-muted">
          <div>{footer}</div>
          {pages > 1 && (
            <div className="no-print flex items-center gap-2">
              <span className="tnum">
                Page {current + 1} / {pages}
              </span>
              <button className="btn-icon h-7 w-7" onClick={() => setPage(Math.max(0, current - 1))} disabled={current === 0} aria-label="Page précédente">
                <ChevronLeft size={14} />
              </button>
              <button className="btn-icon h-7 w-7" onClick={() => setPage(Math.min(pages - 1, current + 1))} disabled={current >= pages - 1} aria-label="Page suivante">
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </footer>
      )}
    </section>
  );
}
