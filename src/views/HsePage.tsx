'use client';

import { useMemo } from 'react';
import { AlertOctagon, BadgeCheck, CalendarCheck, Eye, HeartPulse, Scale, ShieldAlert } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { hsePage } from '@/lib/metrics';
import { dateFr, num, pct } from '@/lib/format';
import { REGION_SHORT, TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageSkeleton } from '@/components/ui/States';
import type { HseEvent } from '@/types';

export default function HsePage() {
  const theme = useChartTheme();
  const { view, loading } = useView(hsePage);

  const columns: Column<HseEvent>[] = useMemo(
    () => [
      { key: 'date', header: 'Date', value: (r) => r.date, render: (r) => dateFr(r.date) },
      { key: 'site', header: 'Site', value: (r) => r.site, render: (r) => (
        <div>
          <div className="font-medium">{r.site}</div>
          <div className="text-[11.5px] text-muted">{REGION_SHORT[r.region]}</div>
        </div>
      ) },
      { key: 'type', header: 'Type', value: (r) => r.type },
      { key: 'severity', header: 'Gravité', value: (r) => r.severity, render: (r) => <StatusBadge label={r.severity} dot={false} /> },
      { key: 'description', header: 'Description', value: (r) => r.description, render: (r) => <span className="block min-w-[220px] whitespace-normal">{r.description}</span> },
      { key: 'action', header: 'Action corrective', value: (r) => r.action, render: (r) => <span className="block min-w-[220px] whitespace-normal text-muted">{r.action}</span> },
      { key: 'owner', header: 'Responsable', value: (r) => r.owner },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} /> },
    ],
    [],
  );

  if (loading || !view) return <PageSkeleton kpis={7} />;
  const k = view.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <KpiCard index={0} label="Accidents avec arrêt" icon={AlertOctagon} kpi={k.lta} format={(v) => num(v)} deltaMode="absolute" formatTarget={(v) => num(v)} />
        <KpiCard index={1} label="Accidents sans arrêt" icon={HeartPulse} kpi={k.nonLta} format={(v) => num(v)} deltaMode="absolute" />
        <KpiCard index={2} label="Incidents & presque-accidents" icon={Eye} kpi={k.incidents} format={(v) => num(v)} deltaMode="absolute" hint="Presque-accidents et incidents environnementaux déclarés" />
        <KpiCard index={3} label="Taux de fréquence" icon={ShieldAlert} kpi={k.tf} format={(v) => num(v, 2)} formatTarget={(v) => num(v, 1)} hint="Accidents avec arrêt × 1 000 000 / heures travaillées" />
        <KpiCard index={4} label="Taux de gravité" icon={Scale} kpi={k.tg} format={(v) => num(v, 3)} formatTarget={(v) => num(v, 2)} hint="Jours perdus × 1 000 / heures travaillées" />
        <KpiCard index={5} label="Jours sans accident avec arrêt" icon={CalendarCheck} kpi={k.daysWithout} format={(v) => num(v)} unit="jours" showDelta={false} compareLabel={view.lastLta ? `depuis le ${dateFr(view.lastLta.date)}` : ''} />
        <KpiCard index={6} label="Conformité HSE" icon={BadgeCheck} kpi={k.compliance} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} hint="Score moyen des audits et inspections terrain" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard index={1} title="Évolution des événements HSE" subtitle="Nombre d’événements déclarés par mois" data={view.trend.map((t) => ({ Mois: t.label, 'Avec arrêt': t.lta, 'Sans arrêt': t.nonLta, Incidents: t.incidents }))}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={view.trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={30} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="incidents" name="Incidents" stackId="a" fill={theme.c5} maxBarSize={30} />
              <Bar dataKey="nonLta" name="Sans arrêt" stackId="a" fill={theme.warn} maxBarSize={30} />
              <Bar dataKey="lta" name="Avec arrêt" stackId="a" fill={theme.bad} radius={[4, 4, 0, 0]} maxBarSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="Taux de fréquence et de gravité" subtitle="Glissant sur 12 mois" data={view.rolling.map((t) => ({ Mois: t.label, TF: t.tf, TG: t.tg }))}>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={view.rolling} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis yAxisId="tf" tickLine={false} axisLine={false} width={34} tickFormatter={(v) => num(v, 1)} />
              <YAxis yAxisId="tg" orientation="right" tickLine={false} axisLine={false} width={40} tickFormatter={(v) => num(v, 2)} />
              <Tooltip content={<ChartTooltip format={(v, n) => num(v, n === 'TG' ? 3 : 2)} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="tf" type="monotone" dataKey="tf" name="TF" stroke={theme.accent} strokeWidth={2.4} dot={false} animationDuration={800} />
              <Line yAxisId="tg" type="monotone" dataKey="tg" name="TG" stroke={theme.c3} strokeWidth={2} strokeDasharray="5 3" dot={false} animationDuration={800} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={3} title="Conformité HSE" subtitle={`Score d’audit mensuel · objectif ${TARGETS.hseCompliance} %`} data={view.trend.map((t) => ({ Mois: t.label, 'Conformité (%)': t.compliance }))}>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={view.trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={40} domain={[85, 100]} ticks={[85, 90, 95, 100]} tickFormatter={(v) => `${v} %`} />
              <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} />
              <ReferenceLine y={TARGETS.hseCompliance} stroke={theme.muted} strokeDasharray="5 4" label={{ value: 'Objectif', position: 'insideBottomRight', fill: theme.muted, fontSize: 11 }} />
              <Line type="monotone" dataKey="compliance" name="Conformité" stroke={theme.good} strokeWidth={2.4} dot={{ r: 3, strokeWidth: 0, fill: theme.good }} animationDuration={800} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <DataTable id="hse-events" index={4} title="Registre des événements HSE" subtitle={view.window.label} rows={view.events} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: 'date', dir: 'desc' }} />
    </div>
  );
}
