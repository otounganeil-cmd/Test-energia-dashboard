'use client';

import { useMemo } from 'react';
import { AlertCircle, BadgePercent, Banknote, FileText, Gauge, TrendingUp, UserPlus, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme, seriesColors } from '@/hooks/useChartTheme';
import { commercialPage } from '@/lib/metrics';
import { fcfa, gwh, num, pct } from '@/lib/format';
import { TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Donut } from '@/components/ui/Donut';
import { PageSkeleton } from '@/components/ui/States';

type Account = ReturnType<typeof commercialPage>['accounts'][number];
const md = (v: number) => num(v / 1000, 1);

export default function CommercialPage() {
  const theme = useChartTheme();
  const { view, loading } = useView(commercialPage);

  const columns: Column<Account>[] = useMemo(
    () => [
      { key: 'name', header: 'Client', value: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
      { key: 'sector', header: 'Secteur', value: (r) => r.sector },
      { key: 'segment', header: 'Segment', value: (r) => r.segment, render: (r) => <span className="text-muted">{r.segment}</span> },
      { key: 'region', header: 'Région', value: (r) => r.regionName },
      { key: 'consumption', header: 'Consommation', align: 'right', value: (r) => Math.round(r.consumption * 100) / 100, render: (r) => gwh(r.consumption, 2) },
      { key: 'revenue', header: 'Chiffre d’affaires', align: 'right', value: (r) => Math.round(r.revenue), render: (r) => fcfa(r.revenue) },
      { key: 'payment', header: 'Statut de paiement', value: (r) => r.paymentStatus, render: (r) => <StatusBadge label={r.paymentStatus} /> },
    ],
    [],
  );

  if (loading || !view) return <PageSkeleton kpis={8} />;
  const k = view.kpis;
  const colors = seriesColors(theme);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard index={0} label="Chiffre d’affaires" icon={TrendingUp} kpi={k.revenue} format={md} unit="Md FCFA" hint="Ventes d’énergie + prestations (raccordements, services)" />
        <KpiCard index={1} label="Facturation" icon={FileText} kpi={k.billed} format={md} unit="Md FCFA" />
        <KpiCard index={2} label="Encaissement" icon={Banknote} kpi={k.collected} format={md} unit="Md FCFA" />
        <KpiCard index={3} label="Taux de recouvrement" icon={BadgePercent} kpi={k.recovery} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} />
        <KpiCard index={4} label="Nombre de clients" icon={Users} kpi={k.clients} format={(v) => num(v)} compareLabel="vs début de période" />
        <KpiCard index={5} label="Nouveaux clients" icon={UserPlus} kpi={k.newClients} format={(v) => num(v)} />
        <KpiCard index={6} label="Consommation moyenne / client" icon={Gauge} kpi={k.avgConsumption} format={(v) => num(v)} unit="kWh/mois" />
        <KpiCard index={7} label="Impayés de la période" icon={AlertCircle} kpi={k.unpaid} format={md} unit="Md FCFA" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard index={1} className="xl:col-span-2" title="Chiffre d’affaires" subtitle="12 derniers mois · Md FCFA, encaissements et année précédente" data={view.revenueTrend.map((p) => ({ Mois: p.label, 'CA (Md FCFA)': p.revenue, 'Encaissé (Md FCFA)': p.collected, 'CA N-1 (Md FCFA)': p.lastYear }))}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={view.revenueTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={44} domain={['auto', 'auto']} tickFormatter={(v) => num(v, 1)} />
              <Tooltip content={<ChartTooltip format={(v) => `${num(v, 2)} Md FCFA`} />} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="lastYear" name="CA année précédente" stroke={theme.prev} strokeWidth={1.6} dot={false} />
              <Line type="monotone" dataKey="collected" name="Encaissements" stroke={theme.good} strokeWidth={2} strokeDasharray="5 4" dot={false} animationDuration={800} />
              <Line type="monotone" dataKey="revenue" name="Chiffre d’affaires" stroke={theme.accent} strokeWidth={2.6} dot={{ r: 3, strokeWidth: 0, fill: theme.accent }} activeDot={{ r: 5 }} animationDuration={900} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="Répartition des clients" subtitle="Nombre de clients par segment" data={view.segmentsMix.map((s) => ({ Segment: s.segment, Clients: s.clients, 'Facturation (M FCFA)': s.revenue }))} empty={!view.segmentsMix.length}>
          <Donut items={view.segmentsMix.map((s, i) => ({ name: s.segment, value: s.clients, color: colors[i % colors.length] }))} format={(v) => num(v)} centerValue={num(k.clients.value)} centerLabel="clients" />
        </ChartCard>
      </div>

      <ChartCard index={3} title="Recouvrement par région" subtitle={`${view.window.label} · objectif ${TARGETS.recovery} %`} data={view.recoveryByRegion.map((r) => ({ Région: r.region, 'Recouvrement (%)': r.recovery }))}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={view.recoveryByRegion} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="region" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} width={44} domain={[70, 100]} ticks={[70, 75, 80, 85, 90, 95, 100]} tickFormatter={(v) => `${v} %`} />
            <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} />
            <ReferenceLine y={TARGETS.recovery} stroke={theme.ink} strokeDasharray="4 3" label={{ value: 'Objectif', position: 'insideTopRight', fill: theme.muted, fontSize: 11 }} />
            <Bar dataKey="recovery" name="Recouvrement" radius={[4, 4, 0, 0]} maxBarSize={56} animationDuration={700} label={{ position: 'top', formatter: (v: number) => `${num(v, 1)} %`, fill: theme.muted, fontSize: 11 }}>
              {view.recoveryByRegion.map((r) => (
                <Cell key={r.region} fill={r.recovery >= TARGETS.recovery ? theme.good : r.recovery >= 85 ? theme.warn : theme.bad} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable id="key-accounts" index={4} title="Top clients par consommation" subtitle={`Grands comptes (noms fictifs) · ${view.window.label.toLowerCase()}`} rows={view.accounts} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: 'consumption', dir: 'desc' }} />
    </div>
  );
}
