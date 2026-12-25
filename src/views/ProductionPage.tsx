'use client';

import { useMemo } from 'react';
import { Activity, AlertTriangle, BatteryCharging, Factory, Gauge, Percent, Zap } from 'lucide-react';
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme, seriesColors } from '@/hooks/useChartTheme';
import { useFilters } from '@/context/FilterContext';
import { productionPage } from '@/lib/metrics';
import { gwh, mw, num, pct } from '@/lib/format';
import { TARGETS, TECH_LABEL } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge, STATUS_TONE } from '@/components/ui/StatusBadge';
import { EmptyState, PageSkeleton } from '@/components/ui/States';
import { monthLong } from '@/lib/format';

type PlantRow = ReturnType<typeof productionPage>['byPlant'][number];

export default function ProductionPage() {
  const theme = useChartTheme();
  const { patchFilters, filters } = useFilters();
  const { view, loading } = useView(productionPage);

  const columns: Column<PlantRow>[] = useMemo(
    () => [
      { key: 'name', header: 'Centrale', value: (r) => r.fullName, render: (r) => <span className="font-medium">{r.fullName}</span> },
      { key: 'tech', header: 'Technologie', value: (r) => TECH_LABEL[r.tech] },
      { key: 'region', header: 'Région', value: (r) => r.region },
      { key: 'capacity', header: 'Puissance installée', align: 'right', value: (r) => r.capacity, render: (r) => mw(r.capacity) },
      { key: 'energy', header: 'Production', align: 'right', value: (r) => Math.round(r.energy * 10) / 10, render: (r) => gwh(r.energy, 1) },
      { key: 'availability', header: 'Disponibilité', align: 'right', value: (r) => Math.round(r.availability * 10) / 10, render: (r) => <span className={r.availability < TARGETS.plantAvailability ? 'font-medium text-warn' : ''}>{pct(r.availability)}</span> },
      { key: 'efficiency', header: 'Rendement', align: 'right', value: (r) => r.efficiency, render: (r) => pct(r.efficiency) },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} tone={STATUS_TONE[r.status]} /> },
    ],
    [],
  );

  if (loading || !view) return <PageSkeleton kpis={7} />;
  const k = view.kpis;
  const colors = seriesColors(theme);
  const techColor: Record<string, string> = { Hydro: colors[0], Gaz: colors[1], Fioul: colors[2], Solaire: colors[3], Biomasse: colors[4] };
  const lastMonth = view.window.current[view.window.current.length - 1];

  if (view.empty)
    return (
      <div className="card">
        <EmptyState title="Aucune centrale ne correspond aux filtres" hint="Cette combinaison région / technologie ne contient aucune centrale. Réinitialisez les filtres." />
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <KpiCard index={0} label="Puissance installée" icon={Factory} kpi={k.installed} format={(v) => num(v)} unit="MW" showDelta={false} compareLabel={`${view.byPlant.length} centrale${view.byPlant.length > 1 ? 's' : ''}`} />
        <KpiCard index={1} label="Puissance disponible" icon={BatteryCharging} kpi={k.available} format={(v) => num(v)} unit="MW" compareLabel={`fin ${monthLong(lastMonth)}`} />
        <KpiCard index={2} label="Énergie produite" icon={Zap} kpi={k.energy} format={(v) => num(v)} unit="GWh" formatTarget={(v) => gwh(v)} />
        <KpiCard index={3} label="Taux de disponibilité" icon={Gauge} kpi={k.availability} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} />
        <KpiCard index={4} label="Facteur de charge" icon={Activity} kpi={k.loadFactor} format={(v) => num(v, 1)} unit="%" deltaMode="points" />
        <KpiCard index={5} label="Rendement moyen" icon={Percent} kpi={k.efficiency} format={(v) => num(v, 1)} unit="%" deltaMode="points" hint="Rendement nominal pondéré par l’énergie produite" />
        <KpiCard index={6} label="Incidents production" icon={AlertTriangle} kpi={k.incidents} format={(v) => num(v)} deltaMode="absolute" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard index={1} title="Production par centrale" subtitle={`Réel vs objectif · ${view.window.label.toLowerCase()}`} data={view.byPlant.map((p) => ({ Centrale: p.fullName, 'Production (GWh)': p.energy, 'Objectif (GWh)': p.target }))}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={view.byPlant} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-25} textAnchor="end" height={62} />
              <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => num(v)} />
              <Tooltip content={<ChartTooltip format={(v) => gwh(v, 1)} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} payload={[{ value: 'Production (couleur par filière)', type: 'square', id: 'p', color: theme.accent }, { value: 'Objectif', type: 'square', id: 't', color: theme.prev }]} />
              <Bar dataKey="energy" name="Production" radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={700} onClick={(d: { id?: string }) => d.id && patchFilters({ plant: filters.plant === d.id ? 'all' : d.id })} cursor="pointer">
                {view.byPlant.map((p) => (
                  <Cell key={p.id} fill={techColor[p.tech]} />
                ))}
              </Bar>
              <Bar dataKey="target" name="Objectif" fill={theme.grid} stroke={theme.prev} strokeDasharray="3 2" radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={700} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="Disponibilité des centrales" subtitle={`Moyenne de la période · objectif ${TARGETS.plantAvailability} %`} data={view.byPlant.map((p) => ({ Centrale: p.fullName, 'Disponibilité (%)': p.availability }))}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[...view.byPlant].sort((a, b) => a.availability - b.availability)} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 0 }}>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" domain={[75, 100]} ticks={[75, 80, 85, 90, 95, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v} %`} />
              <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={96} />
              <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} />
              <ReferenceLine x={TARGETS.plantAvailability} stroke={theme.ink} strokeDasharray="4 3"  />
              <Bar dataKey="availability" name="Disponibilité" radius={[0, 4, 4, 0]} maxBarSize={20} animationDuration={700} label={{ position: 'right', formatter: (v: number) => `${num(v, 1)} %`, fill: theme.muted, fontSize: 11 }}>
                {[...view.byPlant].sort((a, b) => a.availability - b.availability).map((p) => (
                  <Cell key={p.id} fill={p.availability < 86 ? theme.bad : p.availability < TARGETS.plantAvailability ? theme.warn : theme.good} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        index={3}
        title="Courbe de charge"
        subtitle={`Journée type de ${monthLong(lastMonth)} · demande, production et capacité disponible (MW)`}
        data={view.loadCurve.map((p) => ({ Heure: p.hour, 'Demande (MW)': p.demand, 'Production (MW)': p.production, 'Capacité disponible (MW)': p.capacity }))}
      >
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={view.loadCurve} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="prodFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={theme.accent} stopOpacity={0.28} />
                <stop offset="100%" stopColor={theme.accent} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="hour" tickLine={false} axisLine={false} interval={1} />
            <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => num(v)} />
            <Tooltip content={<ChartTooltip format={(v) => mw(v)} />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="production" name="Production" stroke={theme.accent} strokeWidth={2.4} fill="url(#prodFill)" animationDuration={800} />
            <Line type="monotone" dataKey="demand" name="Demande" stroke={theme.warn} strokeWidth={2} dot={false} animationDuration={800} />
            <Line type="stepAfter" dataKey="capacity" name="Capacité disponible" stroke={theme.good} strokeWidth={1.8} strokeDasharray="6 4" dot={false} animationDuration={800} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable
        id="plants"
        index={4}
        title="État des centrales"
        subtitle={view.window.label}
        rows={view.byPlant}
        columns={columns}
        rowKey={(r) => r.id}
        defaultSort={{ key: 'energy', dir: 'desc' }}
        onRowClick={(r) => patchFilters({ plant: filters.plant === r.id ? 'all' : r.id })}
        highlight={(r) => filters.plant === r.id}
      />
    </div>
  );
}
