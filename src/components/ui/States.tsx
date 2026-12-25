'use client';

import { AlertTriangle, RefreshCw, SearchX } from 'lucide-react';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function KpiSkeleton() {
  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}

export function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div className="card p-5 space-y-4">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="w-full" />
      <div className="flex items-end gap-2" style={{ height: height - 40 }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <Skeleton key={i} className="flex-1" />
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton({ kpis = 6 }: { kpis?: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Chargement des données">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
        {Array.from({ length: kpis }).map((_, i) => (
          <KpiSkeleton key={i} />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2"><ChartSkeleton /></div>
        <ChartSkeleton />
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Aucune donnée pour cette sélection', hint = 'Élargissez la période ou retirez un filtre.', compact = false }: { title?: string; hint?: string; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-8' : 'py-14'} px-4`}>
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-muted ring-1 ring-line">
        <SearchX size={18} />
      </div>
      <p className="font-medium text-ink">{title}</p>
      <p className="mt-1 text-[13px] text-muted">{hint}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center animate-rise">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-bad/10 text-bad">
        <AlertTriangle size={22} />
      </div>
      <h2 className="font-display text-lg font-semibold">Chargement des données impossible</h2>
      <p className="mt-2 text-[13px] text-muted">{message} Vérifiez la connexion à la source de données puis relancez le chargement.</p>
      <button className="btn-primary mt-5" onClick={onRetry}>
        <RefreshCw size={15} /> Réessayer
      </button>
    </div>
  );
}
