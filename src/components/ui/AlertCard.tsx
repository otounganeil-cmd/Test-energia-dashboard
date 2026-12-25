'use client';

import { useRouter } from 'next/navigation';
import { AlertOctagon, AlertTriangle, ChevronRight, Info, TrendingUp } from 'lucide-react';
import type { Alert } from '@/types';
import { useFilters } from '@/context/FilterContext';

const STYLE = {
  critical: { icon: AlertOctagon, label: 'Critique', cls: 'text-bad bg-bad/10', stripe: 'bg-bad' },
  warning: { icon: AlertTriangle, label: 'Attention', cls: 'text-warn bg-warn/15', stripe: 'bg-warn' },
  info: { icon: TrendingUp, label: 'Information', cls: 'text-good bg-good/10', stripe: 'bg-good' },
  success: { icon: Info, label: 'Information', cls: 'text-good bg-good/10', stripe: 'bg-good' },
} as const;

export function AlertCard({ alert, onNavigate }: { alert: Alert; onNavigate?: () => void }) {
  const router = useRouter();
  const { patchFilters } = useFilters();
  const s = STYLE[alert.severity];
  const Icon = s.icon;
  return (
    <button
      onClick={() => {
        if (alert.filters) patchFilters(alert.filters);
        router.push(alert.route);
        onNavigate?.();
      }}
      className="group relative flex w-full items-start gap-3 overflow-hidden rounded-lg border border-line bg-surface py-3 pl-4 pr-3 text-left transition-all hover:border-accent/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${s.stripe}`} aria-hidden />
      <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${s.cls}`}>
        <Icon size={15} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`text-[10.5px] font-semibold uppercase tracking-[0.08em] ${s.cls.split(' ')[0]}`}>{s.label}</span>
        <span className="block text-[13px] font-medium leading-snug text-ink">{alert.title}</span>
        <span className="mt-0.5 block text-[12px] text-muted">{alert.detail}</span>
      </span>
      <ChevronRight size={16} className="mt-2 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
    </button>
  );
}

export function AlertsPanel({ alerts, max, onNavigate }: { alerts: Alert[]; max?: number; onNavigate?: () => void }) {
  const list = max ? alerts.slice(0, max) : alerts;
  if (!list.length)
    return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">Aucune alerte active pour cette sélection.</p>;
  return (
    <div className="space-y-2">
      {list.map((a) => (
        <AlertCard key={a.id} alert={a} onNavigate={onNavigate} />
      ))}
    </div>
  );
}
