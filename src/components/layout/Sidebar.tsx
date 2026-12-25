'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronsLeft, ChevronsRight, LogOut, X } from 'lucide-react';
import { ROUTES } from '@/routes';
import { Logo } from './Logo';

export const CURRENT_USER = { name: 'Alain Mbina', initials: 'AM', role: 'Directeur de la Performance' };

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  alertCounts: Record<string, number>;
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile, onLogout, alertCounts }: Props) {
  const main = ROUTES.filter((r) => r.group !== 'tools');
  const tools = ROUTES.filter((r) => r.group === 'tools');
  const pathname = usePathname();

  const link = (r: (typeof ROUTES)[number]) => {
    const Icon = r.icon;
    const count = alertCounts[r.path] ?? 0;
    const isActive = r.path === '/' ? pathname === '/' : pathname.startsWith(r.path);
    return (
      <Link
        key={r.path}
        href={r.path}
        onClick={onCloseMobile}
        title={collapsed ? r.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative flex h-10 items-center gap-3 rounded-lg px-3 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
          isActive ? 'bg-accent/15 text-white' : 'text-navy-ink hover:bg-white/5 hover:text-white'
        } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
      >
        {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-accent" aria-hidden />}
        <Icon size={18} className={isActive ? 'text-accent' : 'text-navy-ink/80 group-hover:text-white'} />
        <span className={collapsed ? 'lg:sr-only' : ''}>{r.label}</span>
        {count > 0 && (
          <span className={`ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-warn/90 px-1 text-[10.5px] font-bold text-navy ${collapsed ? 'lg:absolute lg:right-1 lg:top-1 lg:ml-0 lg:h-4 lg:min-w-4 lg:text-[9px]' : ''}`}>
            {count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-navy/60 backdrop-blur-sm lg:hidden animate-fade" onClick={onCloseMobile} aria-hidden />}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col bg-navy text-white transition-all duration-300 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[264px] lg:w-[76px]' : 'w-[264px]'}`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        aria-label="Navigation principale"
      >
        <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? 'px-5 lg:justify-center lg:px-0' : 'px-5'}`}>
          <div className={collapsed ? 'lg:hidden' : ''}>
            <Logo />
          </div>
          {collapsed && (
            <div className="hidden lg:block">
              <Logo collapsed />
            </div>
          )}
          <button className="ml-auto rounded-md p-1.5 text-navy-ink hover:bg-white/10 lg:hidden" onClick={onCloseMobile} aria-label="Fermer le menu">
            <X size={18} />
          </button>
        </div>

        <nav className="scroll-thin flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className={`eyebrow mb-2 px-3 !text-navy-ink/60 ${collapsed ? 'lg:hidden' : ''}`}>Pilotage</div>
          {main.map(link)}
          <div className={`eyebrow mb-2 mt-6 px-3 !text-navy-ink/60 ${collapsed ? 'lg:hidden' : ''}`}>Outils</div>
          {collapsed && <div className="mx-3 my-4 hidden h-px bg-white/10 lg:block" />}
          {tools.map(link)}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className={`flex items-center gap-3 rounded-lg bg-white/5 p-2.5 ${collapsed ? 'lg:justify-center lg:bg-transparent lg:p-0' : ''}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/25 font-display text-[13px] font-semibold text-white ring-1 ring-accent/40">{CURRENT_USER.initials}</span>
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <div className="truncate text-[13px] font-semibold">{CURRENT_USER.name}</div>
              <div className="truncate text-[11.5px] text-navy-ink/80">{CURRENT_USER.role}</div>
            </div>
            <button onClick={onLogout} className={`rounded-md p-2 text-navy-ink hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${collapsed ? 'lg:hidden' : ''}`} aria-label="Se déconnecter" title="Se déconnecter">
              <LogOut size={16} />
            </button>
          </div>
          <button onClick={onToggle} className="mt-2 hidden h-9 w-full items-center justify-center gap-2 rounded-lg text-[12.5px] text-navy-ink hover:bg-white/5 hover:text-white lg:flex" aria-label={collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'}>
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Replier</>}
          </button>
        </div>
      </aside>
    </>
  );
}
