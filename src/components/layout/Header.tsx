'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bell, Download, Menu, Printer, RefreshCw } from 'lucide-react';
import { ROUTES } from '@/routes';
import { useData } from '@/data/DataProvider';
import { useExport } from '@/context/ExportContext';
import { PeriodSelect, RegionSelect } from '@/components/ui/FilterBar';
import { AlertsPanel } from '@/components/ui/AlertCard';
import { timeFr } from '@/lib/format';
import type { Alert } from '@/types';
import { CURRENT_USER } from './Sidebar';

const isToday = (d: Date) => d.toDateString() === new Date().toDateString();

export function Header({ onMenu, alerts }: { onMenu: () => void; alerts: Alert[] }) {
  const pathname = usePathname();
  const route = ROUTES.find((r) => r.path === pathname) ?? ROUTES[0];
  const { refresh, loading, lastUpdated } = useData();
  const { open } = useExport();
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const urgent = alerts.filter((a) => a.severity === 'critical' || a.severity === 'warning').length;

  useEffect(() => {
    if (!bellOpen) return;
    const onDoc = (e: MouseEvent) => !bellRef.current?.contains(e.target as Node) && setBellOpen(false);
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [bellOpen]);

  return (
    <header className="sticky z-30 border-b border-line bg-surface" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button className="btn-icon no-print lg:hidden" onClick={onMenu} aria-label="Ouvrir le menu">
          <Menu size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[19px] font-semibold tracking-[-0.015em] text-ink sm:text-[21px]">{route.title}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted">
            <span className="hidden sm:inline">{route.subtitle}</span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${loading ? 'bg-warn animate-pulse' : 'bg-good'}`} aria-hidden />
              {loading ? 'Actualisation…' : lastUpdated ? `Dernière mise à jour : ${isToday(lastUpdated) ? 'Aujourd’hui' : lastUpdated.toLocaleDateString('fr-FR')}, ${timeFr(lastUpdated)}` : ''}
            </span>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <PeriodSelect className="hidden w-[176px] lg:flex" />
          <RegionSelect className="hidden w-[190px] lg:flex" />
          <button className="btn hidden sm:inline-flex" onClick={refresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> <span className="hidden xl:inline">Actualiser</span>
          </button>
          <button className="btn-icon sm:hidden" onClick={refresh} disabled={loading} aria-label="Actualiser">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button className="btn-icon" onClick={() => open({ kind: 'page' })} aria-label="Exporter les données de la page" title="Exporter les données (CSV / JSON)">
            <Download size={16} />
          </button>
                      <button className="btn-icon hidden md:inline-flex" onClick={() => window.print()} aria-label="Imprimer la page" title="Imprimer">
              <Printer size={16} />
            </button>
          <div className="relative" ref={bellRef}>
            <button className="btn-icon relative" onClick={() => setBellOpen((o) => !o)} aria-expanded={bellOpen} aria-label={`Alertes opérationnelles (${alerts.length})`}>
              <Bell size={16} />
              {urgent > 0 && <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white ring-2 ring-surface">{urgent}</span>}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-11 z-40 w-[min(380px,calc(100vw-32px))] rounded-card border border-line bg-surface p-3 shadow-lift animate-rise">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="font-display text-[14px] font-semibold">Alertes opérationnelles</span>
                  <span className="text-[12px] text-muted">{alerts.length} active{alerts.length > 1 ? 's' : ''}</span>
                </div>
                <div className="scroll-thin max-h-[60vh] overflow-y-auto">
                  <AlertsPanel alerts={alerts} onNavigate={() => setBellOpen(false)} />
                </div>
              </div>
            )}
          </div>
          <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-navy font-display text-[12.5px] font-semibold text-white sm:grid" title={`${CURRENT_USER.name} — ${CURRENT_USER.role}`}>
            {CURRENT_USER.initials}
          </span>
        </div>
      </div>
    </header>
  );
}
