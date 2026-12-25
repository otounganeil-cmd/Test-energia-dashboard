'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileJson, FileSpreadsheet, X } from 'lucide-react';
import { useExport } from '@/context/ExportContext';
import { useFilters } from '@/context/FilterContext';
import { downloadDataUrl, downloadText, slug, toCsv, type Row } from '@/lib/export';

function CsvBlock({ label, rows }: { label: string; rows: Row[] }) {
  const [copied, setCopied] = useState(false);
  const csv = toCsv(rows);
  const preview = csv.split('\n').slice(0, 6).join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard refused: the preview stays selectable */
    }
  };
  return (
    <div className="rounded-lg border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-ink">{label}</div>
          <div className="text-[12px] text-muted">{rows.length.toLocaleString('fr-FR')} lignes · séparateur « ; »</div>
        </div>
        <div className="flex gap-1.5">
          <button className="btn h-8" onClick={copy}>
            {copied ? <Check size={14} className="text-good" /> : <Copy size={14} />} {copied ? 'Copié' : 'Copier'}
          </button>
          <button className="btn-primary h-8" onClick={() => downloadText(csv, `energia-${slug(label)}.csv`)}>
            <Download size={14} /> CSV
          </button>
        </div>
      </div>
      <pre className="scroll-thin max-h-32 overflow-auto px-3 py-2 text-[11.5px] leading-relaxed text-muted select-all">{preview}{rows.length > 5 ? '\n…' : ''}</pre>
    </div>
  );
}

export function ExportModal() {
  const { request, close, datasets } = useExport();
  const { filters } = useFilters();

  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, close]);

  if (!request) return null;
  const title = request.kind === 'image' ? 'Télécharger le graphique' : request.kind === 'csv' ? 'Exporter les données' : 'Exporter la page';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 backdrop-blur-sm sm:items-center sm:p-6 animate-fade" onClick={close} role="dialog" aria-modal="true" aria-labelledby="export-title">
      <div className="card flex max-h-[88vh] w-full max-w-2xl flex-col rounded-b-none sm:rounded-card animate-rise" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h2 id="export-title" className="font-display text-[16px] font-semibold">{title}</h2>
            <p className="text-[12px] text-muted">Données fictives · filtres appliqués : période {filters.period}, région {filters.region === 'all' ? 'toutes' : filters.region}</p>
          </div>
          <button className="btn-icon h-8 w-8" onClick={close} aria-label="Fermer">
            <X size={16} />
          </button>
        </div>
        <div className="scroll-thin space-y-3 overflow-y-auto p-5">
          {request.kind === 'image' && (
            <>
              <img src={request.dataUrl} alt={request.label} className="w-full rounded-lg border border-line" />
              <div className="flex justify-end">
                <button className="btn-primary" onClick={() => downloadDataUrl(request.dataUrl, `energia-${slug(request.label)}.png`)}>
                  <Download size={15} /> Télécharger le PNG
                </button>
              </div>
            </>
          )}
          {request.kind === 'csv' && <CsvBlock label={request.label} rows={request.rows} />}
          {request.kind === 'page' && (
            <>
              {datasets.length === 0 && <p className="text-[13px] text-muted">Aucun tableau exportable sur cette page.</p>}
              {datasets.map((d) => (
                <CsvBlock key={d.id} label={d.label} rows={d.rows} />
              ))}
              {datasets.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2.5">
                  <span className="flex items-center gap-2 text-[13px] text-muted">
                    <FileJson size={15} /> Toutes les données de la page en un seul fichier
                  </span>
                  <button className="btn h-8" onClick={() => downloadText(JSON.stringify({ filters, exportedAt: new Date().toISOString(), datasets: Object.fromEntries(datasets.map((d) => [d.label, d.rows])) }, null, 2), 'energia-export.json', 'application/json')}>
                    <FileSpreadsheet size={14} /> JSON
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
