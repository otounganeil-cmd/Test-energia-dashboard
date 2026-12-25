'use client';

import { useState } from 'react';
import { Factory, Layers, MapPin, RotateCcw, SlidersHorizontal, Users, CalendarDays, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useFilters } from '@/context/FilterContext';
import { useData } from '@/data/DataProvider';
import { PERIODS } from '@/lib/period';
import { REGIONS, SEGMENTS, TECHNOLOGIES, TECH_LABEL } from '@/data/reference';
import type { Filters } from '@/types';

export function FilterSelect({ id, label, icon: Icon, value, options, onChange, className = '' }: { id: string; label: string; icon: LucideIcon; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; className?: string }) {
  const active = value !== 'all' && value !== '12M';
  return (
    <label htmlFor={id} className={`relative flex min-w-0 items-center ${className}`}>
      <span className="sr-only">{label}</span>
      <Icon size={14} className={`pointer-events-none absolute left-2.5 ${active ? 'text-accent' : 'text-muted'}`} />
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`field w-full pl-8 ${active ? 'border-accent/50 text-accent' : ''}`} title={label}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PeriodSelect({ className = '', idSuffix = '' }: { className?: string; idSuffix?: string }) {
  const { filters, setFilter } = useFilters();
  return (
    <FilterSelect id={`f-period${idSuffix}`} label="Période" icon={CalendarDays} value={filters.period} onChange={(v) => setFilter('period', v as Filters['period'])} options={PERIODS.map((p) => ({ value: p.key, label: p.label }))} className={className} />
  );
}
export function RegionSelect({ className = '', idSuffix = '' }: { className?: string; idSuffix?: string }) {
  const { filters, setFilter } = useFilters();
  return (
    <FilterSelect id={`f-region${idSuffix}`} label="Région" icon={MapPin} value={filters.region} onChange={(v) => setFilter('region', v as Filters['region'])} options={[{ value: 'all', label: 'Toutes les régions' }, ...REGIONS.map((r) => ({ value: r.id, label: r.name }))]} className={className} />
  );
}

/** Global filter bar, shared by every page. Period and region also sit in the header on large screens. */
export function FilterBar() {
  const { filters, setFilter, reset, activeCount } = useFilters();
  const { data } = useData();
  const [open, setOpen] = useState(false);
  const plants = (data?.plants ?? []).filter((p) => (filters.region === 'all' || p.region === filters.region) && (filters.technology === 'all' || p.tech === filters.technology));

  const secondary = (
    <>
      <FilterSelect id="f-plant" label="Centrale" icon={Factory} value={filters.plant} onChange={(v) => setFilter('plant', v)} options={[{ value: 'all', label: 'Toutes les centrales' }, ...plants.map((p) => ({ value: p.id, label: p.name }))]} />
      <FilterSelect id="f-tech" label="Technologie" icon={Layers} value={filters.technology} onChange={(v) => setFilter('technology', v as Filters['technology'])} options={[{ value: 'all', label: 'Toutes technologies' }, ...TECHNOLOGIES.map((t) => ({ value: t, label: TECH_LABEL[t] }))]} />
      <FilterSelect id="f-segment" label="Segment client" icon={Users} value={filters.segment} onChange={(v) => setFilter('segment', v as Filters['segment'])} options={[{ value: 'all', label: 'Tous segments' }, ...SEGMENTS.map((s) => ({ value: s, label: s }))]} />
    </>
  );

  return (
    <div className="no-print border-b border-line bg-surface/80 backdrop-blur">
      <div className="flex items-center gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <button className="btn lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="filters-panel">
          <SlidersHorizontal size={15} /> Filtres
          {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">{activeCount}</span>}
        </button>
        <span className="eyebrow mr-1 hidden lg:inline">Filtres</span>
        <div className="hidden flex-1 grid-cols-3 gap-2 lg:grid xl:max-w-3xl">{secondary}</div>
        <div className="ml-auto flex items-center gap-2">
          {activeCount > 0 && (
            <button className="btn h-8 text-muted" onClick={reset}>
              <RotateCcw size={14} /> <span className="hidden sm:inline">Réinitialiser</span>
            </button>
          )}
        </div>
      </div>
      {open && (
        <div id="filters-panel" className="grid grid-cols-1 gap-2 border-t border-line px-4 py-3 sm:grid-cols-2 sm:px-6 lg:hidden animate-fade">
          <PeriodSelect idSuffix="-m" />
          <RegionSelect idSuffix="-m" />
          {secondary}
          <button className="btn sm:col-span-2" onClick={() => setOpen(false)}>
            <X size={14} /> Fermer
          </button>
        </div>
      )}
    </div>
  );
}
