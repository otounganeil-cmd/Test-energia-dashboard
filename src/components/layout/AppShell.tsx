'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { useData } from '@/data/DataProvider';
import { useFilters } from '@/context/FilterContext';
import { computeAlerts } from '@/lib/metrics';
import { applyStoredTheme } from '@/lib/theme';
import { ErrorState } from '@/components/ui/States';
import { ExportModal } from '@/components/ui/ExportModal';
import { FilterBar } from '@/components/ui/FilterBar';
import { Sidebar, CURRENT_USER } from './Sidebar';
import { Header } from './Header';
import { Logo } from './Logo';

/** Persistent application frame: sidebar, header, global filters, export modal. */
export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const { data, error, refresh } = useData();
  const { filters } = useFilters();
  const pathname = usePathname();

  // Browser-only preferences are restored after mount to keep server and client markup identical
  useEffect(() => {
    applyStoredTheme();
    try {
      setCollapsed(localStorage.getItem('energia.sidebar') === '1');
    } catch {
      /* storage unavailable */
    }
  }, []);

  const alerts = useMemo(() => (data ? computeAlerts(data, filters) : []), [data, filters]);
  const alertCounts = useMemo(() => {
    const c: Record<string, number> = {};
    alerts.filter((a) => a.severity !== 'info').forEach((a) => (c[a.route] = (c[a.route] ?? 0) + 1));
    return c;
  }, [alerts]);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('energia.sidebar', c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  if (loggedOut)
    return (
      <div className="grid min-h-full place-items-center bg-navy px-4">
        <div className="w-full max-w-sm rounded-card bg-navy-2 p-8 text-center shadow-lift animate-rise">
          <div className="mb-6 flex justify-center">
            <Logo />
          </div>
          <p className="text-[14px] text-navy-ink">Vous êtes déconnecté. Votre sélection de filtres est conservée.</p>
          <button className="btn-primary mt-6 w-full" onClick={() => setLoggedOut(false)}>
            <LogIn size={15} /> Se reconnecter en tant que {CURRENT_USER.name}
          </button>
        </div>
      </div>
    );

  return (
    <div className="flex min-h-full">
      <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} onLogout={() => setLoggedOut(true)} alertCounts={alertCounts} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setMobileOpen(true)} alerts={alerts} />
        <FilterBar />
        <main className="print-full flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div key={pathname} className="mx-auto max-w-[1680px] animate-fade">
            {error && !data ? <ErrorState message={error} onRetry={refresh} /> : children}
          </div>
        </main>
        <footer className="no-print px-4 pb-5 text-[11.5px] text-muted sm:px-6 lg:px-8">
          ENERGIA · prototype de démonstration — toutes les données affichées sont fictives.
        </footer>
      </div>
      <ExportModal />
    </div>
  );
}
