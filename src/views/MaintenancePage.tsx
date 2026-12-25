'use client';

import { useMemo } from 'react';
import { ClipboardList, Clock, Hammer, Hourglass, Percent, ShieldCheck, Timer } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { maintenancePage } from '@/lib/metrics';
import { dateFr, num, pct } from '@/lib/format';
import { TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, PageSkeleton } from '@/components/ui/States';

type EqRow = ReturnType<typeof maintenancePage>['table'][number];

export default function MaintenancePage() {
  const theme = useChartTheme();
  const { view, loading } = useView(maintenancePage);

  const columns: Column<EqRow>[] = useMemo(
    () => [
      { key: 'name', header: 'Équipement', value: (r) => r.name, render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-[11.5px] text-muted">{r.domain} · {r.id}</div>
        </div>
      ) },
      { key: 'site', header: 'Site', value: (r) => r.site },
      { key: 'criticality', header: 'Criticité', value: (r) => r.criticality, render: (r) => <StatusBadge label={r.criticality} tone={r.criticality === 'Critique' ? 'bad' : undefined} dot={false} /> },
      { key: 'failures', header: 'Pannes', align: 'right', value: (r) => r.failures },
      { key: 'mttr', header: 'MTTR', align: 'right', value: (r) => Math.round(r.mttr * 10) / 10, render: (r) => (r.failures ? `${num(r.mttr, 1)} h` : '—') },
      { key: 'last', header: 'Dernière maintenance', value: (r) => r.lastMaintenance, render: (r) => (r.lastMaintenance ? dateFr(r.lastMaintenance) : '—') },
      { key: 'next', header: 'Prochaine maintenance', value: (r) => r.nextMaintenance, render: (r) => (r.nextMaintenance ? dateFr(r.nextMaintenance) : '—') },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} /> },
    ],
    [],
  );

  if (loading || !view) return <PageSkeleton kpis={7} />;
  const k = view.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <KpiCard index={0} label="Interventions" icon={ClipboardList} kpi={k.total} format={(v) => num(v)} deltaMode="absolute" />
        <KpiCard index={1} label="Maintenance préventive" icon={ShieldCheck} kpi={k.preventive} format={(v) => num(v)} deltaMode="absolute" />
        <KpiCard index={2} label="Maintenance corrective" icon={Hammer} kpi={k.corrective} format={(v) => num(v)} deltaMode="absolute" />
        <KpiCard index={3} label="MTBF" icon={Timer} kpi={k.mtbf} format={(v) => num(v)} unit="h" hint="Temps moyen entre deux pannes (heures de fonctionnement / pannes)" />
        <KpiCard index={4} label="MTTR" icon={Clock} kpi={k.mttr} format={(v) => num(v, 1)} unit="h" formatTarget={(v) => `${num(v)} h`} hint="Temps moyen de réparation" />
        <KpiCard index={5} label="Backlog" icon={Hourglass} kpi={k.backlog} format={(v) => num(v)} unit="OT" showDelta={false} compareLabel={`${view.backlog.filter((b) => b.status === 'En attente pièces').length} en attente de pièces`} />
        <KpiCard index={6} label="Taux de préventif" icon={Percent} kpi={k.rate} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard index={1} title="Interventions mensuelles" subtitle={`Préventive et corrective · objectif ${TARGETS.preventiveRate} % de préventif`} data={view.monthly.map((m) => ({ Mois: m.label, Préventive: m.preventive, Corrective: m.corrective }))} empty={!view.monthly.some((m) => m.preventive + m.corrective > 0)}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={view.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
              <Tooltip content={<ChartTooltip format={(v) => `${num(v)} OT`} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="preventive" name="Préventive" stackId="a" fill={theme.accent} maxBarSize={36} animationDuration={700} />
              <Bar dataKey="corrective" name="Corrective" stackId="a" fill={theme.warn} radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={700} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="MTTR par équipement" subtitle="10 équipements au temps de réparation le plus long (h)" data={view.mttrByEquipment.map((m) => ({ Équipement: m.name, 'MTTR (h)': m.mttr }))} empty={!view.mttrByEquipment.length}>
          {view.mttrByEquipment.length ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={view.mttrByEquipment} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 0 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v) => `${v} h`} />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={150} />
                <Tooltip content={<ChartTooltip format={(v) => `${num(v, 1)} h`} />} />
                <Bar dataKey="mttr" name="MTTR" radius={[0, 4, 4, 0]} maxBarSize={18} animationDuration={700} label={{ position: 'right', formatter: (v: number) => `${num(v, 1)} h`, fill: theme.muted, fontSize: 11 }}>
                  {view.mttrByEquipment.map((m) => (
                    <Cell key={m.name} fill={m.mttr > 12 ? theme.bad : m.mttr > 8 ? theme.warn : theme.accent} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState compact />
          )}
        </ChartCard>
      </div>

      <DataTable id="equipment" index={3} title="Équipements critiques" subtitle={view.window.label} rows={view.table} columns={columns} rowKey={(r) => r.id} defaultSort={{ key: 'failures', dir: 'desc' }} pageSize={12} />
    </div>
  );
}
