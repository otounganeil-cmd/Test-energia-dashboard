'use client';

import { useMemo } from 'react';
import { Activity, Building2, Clock, Home, RotateCcw, TimerReset, Users, Zap } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFilters } from '@/context/FilterContext';
import { distributionPage } from '@/lib/metrics';
import { dateFr, gwh, num, pct } from '@/lib/format';
import { REGION_SHORT, TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageSkeleton } from '@/components/ui/States';
import type { CustomerIncident } from '@/types';

export default function DistributionPage() {
  const theme = useChartTheme();
  const { patchFilters, filters } = useFilters();
  const { view, loading } = useView(distributionPage);

  const columns: Column<CustomerIncident>[] = useMemo(
    () => [
      { key: 'date', header: 'Date', value: (r) => r.date, render: (r) => dateFr(r.date) },
      { key: 'id', header: 'Référence', value: (r) => r.id, render: (r) => <span className="text-muted">{r.id}</span> },
      { key: 'region', header: 'Région', value: (r) => REGION_SHORT[r.region] },
      { key: 'location', header: 'Secteur', value: (r) => r.location, render: (r) => <span className="font-medium">{r.location}</span> },
      { key: 'cause', header: 'Cause', value: (r) => r.cause },
      { key: 'clients', header: 'Clients coupés', align: 'right', value: (r) => r.clientsAffected, render: (r) => num(r.clientsAffected) },
      { key: 'duration', header: 'Durée', align: 'right', value: (r) => r.durationH, render: (r) => <span className={r.durationH > 4 ? 'font-medium text-warn' : ''}>{num(r.durationH, 1)} h</span> },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} /> },
    ],
    [],
  );

  if (loading || !view) return <PageSkeleton kpis={8} />;
  const k = view.kpis;
  const scaleNote = view.window.length === 12 ? 'annuel' : `sur ${view.window.length} mois`;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard index={0} label="Énergie distribuée" icon={Zap} kpi={k.distributed} format={(v) => num(v)} unit="GWh" />
        <KpiCard index={1} label="Nombre de clients" icon={Users} kpi={k.clients} format={(v) => num(v)} compareLabel="vs début de période" />
        <KpiCard index={2} label="Taux de desserte" icon={Home} kpi={k.coverage} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} compareLabel="sur 12 mois" hint="Ménages raccordés / ménages de la zone" />
        <KpiCard index={3} label="Taux de pertes" icon={Activity} kpi={k.lossRate} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v)} />
        <KpiCard index={4} label={`SAIDI (${scaleNote})`} icon={Clock} kpi={k.saidi} format={(v) => num(v, 1)} unit="h/client" formatTarget={(v) => `${num(v, 1)} h`} hint="Durée moyenne de coupure par client" />
        <KpiCard index={5} label={`SAIFI (${scaleNote})`} icon={Building2} kpi={k.saifi} format={(v) => num(v, 2)} unit="coupures/client" formatTarget={(v) => num(v, 1)} hint="Nombre moyen de coupures par client" />
        <KpiCard index={6} label="Durée moyenne d’interruption" icon={TimerReset} kpi={k.caidi} format={(v) => num(v, 2)} unit="h" hint="CAIDI = SAIDI / SAIFI" />
        <KpiCard index={7} label="Taux de rétablissement < 4 h" icon={RotateCcw} kpi={k.restored} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard index={1} title="Énergie distribuée par région" subtitle={`${view.window.label} · cliquez sur une barre pour filtrer`} data={view.byRegion.map((r) => ({ Région: r.region, 'Distribuée (GWh)': r.distributed, 'Reçue du transport (GWh)': r.transported }))}>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={view.byRegion} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="region" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => num(v)} />
              <Tooltip content={<ChartTooltip format={(v) => gwh(v, 1)} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} payload={[{ value: 'Reçue du transport', type: 'square', id: 'r', color: theme.prev }, { value: 'Distribuée', type: 'square', id: 'd', color: theme.accent }]} />
              <Bar dataKey="transported" name="Reçue du transport" fill={theme.grid} radius={[4, 4, 0, 0]} maxBarSize={30} animationDuration={700} />
              <Bar dataKey="distributed" name="Distribuée" radius={[4, 4, 0, 0]} maxBarSize={30} animationDuration={700} cursor="pointer" onClick={(d: { id?: string }) => d.id && patchFilters({ region: filters.region === d.id ? 'all' : (d.id as typeof filters.region) })}>
                {view.byRegion.map((r) => (
                  <Cell key={r.id} fill={theme.accent} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="Évolution des pertes" subtitle="Taux de pertes distribution mensuel vs objectif" data={view.lossTrend.map((p) => ({ Mois: p.label, 'Pertes (%)': p.total }))}>
          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={view.lossTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={44} domain={['auto', 'auto']} tickFormatter={(v) => `${num(v, 1)} %`} />
              <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} />
              <ReferenceLine y={TARGETS.lossRate} stroke={theme.warn} strokeDasharray="5 4" label={{ value: `Objectif ${TARGETS.lossRate} %`, position: 'insideTopRight', fill: theme.warn, fontSize: 11 }} />
              <Line type="monotone" dataKey="total" name="Taux de pertes" stroke={theme.accent} strokeWidth={2.4} dot={{ r: 3, strokeWidth: 0, fill: theme.accent }} activeDot={{ r: 5 }} animationDuration={800} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard index={3} title="Qualité de service" subtitle="SAIDI mensuel (h/client), SAIFI mensuel (coupures/client) et objectif SAIDI" data={view.qualityTrend.map((p) => ({ Mois: p.label, SAIDI: p.saidi, SAIFI: p.saifi, 'Objectif SAIDI': p.target }))}>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={view.qualityTrend} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis yAxisId="h" tickLine={false} axisLine={false} width={40} tickFormatter={(v) => `${num(v, 1)}`} label={{ value: 'SAIDI (h)', angle: -90, position: 'insideLeft', fill: theme.muted, fontSize: 11, dy: 30 }} />
            <YAxis yAxisId="n" orientation="right" tickLine={false} axisLine={false} width={40} tickFormatter={(v) => num(v, 1)} label={{ value: 'SAIFI', angle: 90, position: 'insideRight', fill: theme.muted, fontSize: 11 }} />
            <Tooltip content={<ChartTooltip format={(v, n) => (n === 'SAIFI' ? num(v, 2) : `${num(v, 2)} h`)} />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="h" dataKey="saidi" name="SAIDI" fill={theme.accent} fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={700} />
            <Line yAxisId="n" type="monotone" dataKey="saifi" name="SAIFI" stroke={theme.c3} strokeWidth={2.2} dot={{ r: 3, strokeWidth: 0, fill: theme.c3 }} animationDuration={800} />
            <Line yAxisId="h" type="monotone" dataKey="target" name="Objectif SAIDI" stroke={theme.warn} strokeWidth={1.6} strokeDasharray="5 4" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable id="customer-incidents" index={4} title="Incidents clients" subtitle={view.window.label} rows={view.incidents} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: 'date', dir: 'desc' }} />
    </div>
  );
}
