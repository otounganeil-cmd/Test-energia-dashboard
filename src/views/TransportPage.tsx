'use client';

import { useMemo } from 'react';
import { AlertTriangle, ArrowDownToLine, Cable, Gauge, MapPinned, TrendingDown, Waypoints } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { transportPage } from '@/lib/metrics';
import { dateFr, duration, gwh, num, pct } from '@/lib/format';
import { REGION_SHORT, TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageSkeleton } from '@/components/ui/States';
import type { NetworkIncident } from '@/types';

export default function TransportPage() {
  const theme = useChartTheme();
  const { view, loading, data } = useView(transportPage);
  const eqName = useMemo(() => Object.fromEntries((data?.equipment ?? []).map((e) => [e.id, `${e.name} · ${e.site}`])), [data]);

  const columns: Column<NetworkIncident>[] = useMemo(
    () => [
      { key: 'date', header: 'Date', value: (r) => r.date, render: (r) => dateFr(r.date) },
      { key: 'region', header: 'Région', value: (r) => REGION_SHORT[r.region] },
      { key: 'equipment', header: 'Équipement', value: (r) => eqName[r.equipmentId] ?? r.equipmentId, render: (r) => <span className="font-medium">{eqName[r.equipmentId]}</span> },
      { key: 'type', header: 'Type d’incident', value: (r) => r.type },
      { key: 'duration', header: 'Durée', align: 'right', value: (r) => r.durationMin, render: (r) => duration(r.durationMin) },
      { key: 'impact', header: 'Impact MW', align: 'right', value: (r) => r.impactMw, render: (r) => `${num(r.impactMw)} MW` },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} /> },
    ],
    [eqName],
  );

  if (loading || !view) return <PageSkeleton kpis={7} />;
  const k = view.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <KpiCard index={0} label="Énergie injectée" icon={ArrowDownToLine} kpi={k.injected} format={(v) => num(v)} unit="GWh" />
        <KpiCard index={1} label="Énergie transportée" icon={Cable} kpi={k.transported} format={(v) => num(v)} unit="GWh" />
        <KpiCard index={2} label="Pertes transport" icon={TrendingDown} kpi={k.losses} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v)} hint="(Injectée − transportée) / injectée" />
        <KpiCard index={3} label="Disponibilité réseau" icon={Gauge} kpi={k.availability} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v)} />
        <KpiCard index={4} label="Incidents réseau" icon={AlertTriangle} kpi={k.incidents} format={(v) => num(v)} deltaMode="absolute" />
        <KpiCard index={5} label="Lignes HTB" icon={Waypoints} kpi={k.km} format={(v) => num(v)} unit="km" showDelta={false} compareLabel="225 kV et 90 kV" />
        <KpiCard index={6} label="Postes disponibles" icon={MapPinned} kpi={k.substations} format={(v) => num(v)} unit={`/ ${num(k.substations.previous)}`} showDelta={false} compareLabel={k.substations.value < k.substations.previous ? `${k.substations.previous - k.substations.value} poste(s) indisponible(s)` : 'Tous les postes en service'} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <ChartCard index={1} className="xl:col-span-2" title="Pertes par région" subtitle={`Transport et distribution · ${view.window.label.toLowerCase()} · pointillés : objectif distribution ${TARGETS.lossRate} %`} data={view.lossesByRegion.map((r) => ({ Région: r.region, 'Pertes transport (%)': r.transport, 'Pertes distribution (%)': r.distribution }))}>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={view.lossesByRegion} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="region" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v) => `${v} %`} />
              <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={TARGETS.lossRate} stroke={theme.warn} strokeDasharray="4 3" />
              <Bar dataKey="transport" name="Pertes transport" fill={theme.c2} radius={[4, 4, 0, 0]} maxBarSize={26} animationDuration={700} />
              <Bar dataKey="distribution" name="Pertes distribution" fill={theme.accent} radius={[4, 4, 0, 0]} maxBarSize={26} animationDuration={700} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} className="xl:col-span-3" title="Disponibilité du réseau" subtitle={view.window.daily ? `Valeurs journalières · ${view.window.rangeLabel}` : 'Moyenne mensuelle pondérée par l’énergie transportée'} data={view.availabilitySeries.map((p) => ({ Période: p.label, 'Disponibilité (%)': p.value }))}>
          <ResponsiveContainer width="100%" height={290}>
            <AreaChart data={view.availabilitySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="availFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={theme.accent} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={18} />
              <YAxis tickLine={false} axisLine={false} width={44} domain={[(min: number) => Math.floor(Math.min(min, 95) - 0.5), 100]} tickFormatter={(v) => `${v} %`} />
              <Tooltip content={<ChartTooltip format={(v) => pct(v, 2)} />} />
              <ReferenceLine y={TARGETS.networkAvailability} stroke={theme.muted} strokeDasharray="5 4" label={{ value: 'Objectif', position: 'insideBottomRight', fill: theme.muted, fontSize: 11 }} />
              <Area type="monotone" dataKey="value" name="Disponibilité" stroke={theme.accent} strokeWidth={2.2} fill="url(#availFill)" dot={false} animationDuration={800} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-3">
        <div className="min-w-0 2xl:col-span-2">
          <DataTable id="transport-incidents" index={3} title="Incidents réseau" subtitle={view.window.label} rows={view.incidents} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: 'date', dir: 'desc' }} />
        </div>
        <section className="card p-5 animate-rise">
          <h3 className="font-display text-[15px] font-semibold">Top 5 des équipements les plus critiques</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">Score de risque : incidents × criticité, correctifs et durée d’indisponibilité</p>
          <ol className="mt-4 space-y-3">
            {view.critical.map((e, i) => (
              <li key={e.id} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-surface-2 font-display text-[13px] font-semibold text-muted ring-1 ring-line">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-ink">{e.name}</div>
                      <div className="truncate text-[12px] text-muted">
                        {e.site} · {REGION_SHORT[e.region]}
                      </div>
                    </div>
                    <StatusBadge label={e.criticality} dot={false} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-surface-2">
                      <div className={`h-full rounded-full ${e.score >= 60 ? 'bg-bad' : e.score >= 35 ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${e.score}%` }} />
                    </div>
                    <span className="w-8 text-right text-[12px] font-semibold tnum">{e.score}</span>
                  </div>
                  <div className="mt-1 text-[11.5px] text-muted tnum">
                    {e.incidents} incident{e.incidents > 1 ? 's' : ''} · {num(e.downtime, 1)} h d’arrêt · {e.corrective} correctif{e.corrective > 1 ? 's' : ''}
                  </div>
                </div>
              </li>
            ))}
            {!view.critical.length && <li className="text-[13px] text-muted">Aucun équipement de transport dans la sélection.</li>}
          </ol>
          <div className="mt-4 rounded-md bg-surface-2 px-3 py-2 text-[12px] text-muted">
            Énergie transportée sur la période : <span className="font-semibold text-ink">{gwh(k.transported.value)}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
