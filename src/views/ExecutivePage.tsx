'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, BadgePercent, Building2, Cable, Gauge, Zap } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFilters } from '@/context/FilterContext';
import { computeAlerts, energyMix, executive, productionSeries, regionalPerformance, type ProductionMetric } from '@/lib/metrics';
import { gwh, num, pct } from '@/lib/format';
import { TECH_LABEL, TARGETS } from '@/data/reference';
import { KpiCard } from '@/components/ui/KpiCard';
import { ChartCard } from '@/components/ui/ChartCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusBadge, STATUS_TONE } from '@/components/ui/StatusBadge';
import { AlertsPanel } from '@/components/ui/AlertCard';
import { PerformanceIndicator } from '@/components/ui/PerformanceIndicator';
import { Segmented } from '@/components/ui/Segmented';
import { Donut } from '@/components/ui/Donut';
import { PageSkeleton } from '@/components/ui/States';
import { EmptyState } from '@/components/ui/States';
import { seriesColors } from '@/hooks/useChartTheme';

type RegionRow = ReturnType<typeof regionalPerformance>[number];

const METRICS: { value: ProductionMetric; label: string }[] = [
  { value: 'gwh', label: 'GWh' },
  { value: 'mw', label: 'MW moyen' },
  { value: 'avail', label: 'Disponibilité' },
];

export default function ExecutivePage() {
  const theme = useChartTheme();
  const router = useRouter();
  const navigate = (path: string) => router.push(path);
  const { patchFilters } = useFilters();
  const [metric, setMetric] = useState<ProductionMetric>('gwh');
  const { view, loading, data, filters } = useView((d, f) => ({
    exec: executive(d, f),
    mix: energyMix(d, f),
    regions: regionalPerformance(d, f),
    alerts: computeAlerts(d, f),
  }));
  const series = useMemo(() => (data ? productionSeries(data, filters, metric) : null), [data, filters, metric]);

  const regionColumns: Column<RegionRow>[] = useMemo(
    () => [
      { key: 'region', header: 'Région', value: (r) => r.region, render: (r) => <span className="whitespace-nowrap font-medium">{r.region.replace('Région ', '')}</span> },
      { key: 'production', header: 'Production', align: 'right', value: (r) => Math.round(r.production * 10) / 10, render: (r) => gwh(r.production, 1) },
      { key: 'distribution', header: 'Distribution', align: 'right', value: (r) => Math.round(r.distribution * 10) / 10, render: (r) => gwh(r.distribution, 1) },
      { key: 'losses', header: 'Pertes', align: 'right', value: (r) => Math.round(r.losses * 10) / 10, render: (r) => <span className={r.losses > TARGETS.lossRate ? 'font-medium text-warn' : ''}>{pct(r.losses)}</span> },
      { key: 'availability', header: 'Dispo.', align: 'right', value: (r) => Math.round(r.availability * 10) / 10, render: (r) => <span className={r.availability < TARGETS.networkAvailability ? 'font-medium text-warn' : ''}>{pct(r.availability)}</span> },
      { key: 'clients', header: 'Clients', align: 'right', value: (r) => r.clients, render: (r) => num(r.clients) },
      { key: 'recovery', header: 'Recouvr.', align: 'right', value: (r) => Math.round(r.recovery * 10) / 10, render: (r) => <span className={r.recovery < TARGETS.recovery ? 'font-medium text-warn' : ''}>{pct(r.recovery)}</span> },
      { key: 'status', header: 'Statut', value: (r) => r.status, render: (r) => <StatusBadge label={r.status} tone={STATUS_TONE[r.status]} /> },
    ],
    [],
  );

  if (loading || !view || !series) return <PageSkeleton />;
  const { exec, mix, regions, alerts } = view;
  const k = exec.kpis;
  const w = exec.window;
  const colors = seriesColors(theme);
  const techColor: Record<string, string> = { Hydro: colors[0], Gaz: colors[1], Fioul: colors[2], Solaire: colors[3], Biomasse: colors[4] };
  const unit = metric === 'gwh' ? (series.daily ? 'GWh/j' : 'GWh') : metric === 'mw' ? 'MW' : '%';
  const fmtSeries = (v: number) => (metric === 'avail' ? pct(v) : `${num(v, metric === 'gwh' && series.daily ? 2 : metric === 'gwh' ? 1 : 0)} ${unit}`);
  const totalMix = mix.reduce((s, m) => s + m.value, 0);

  // Energy balance: production → transport → distribution
  const balance = [
    { label: 'Énergie produite', value: k.produced.value, tone: 'bg-accent' },
    { label: 'Énergie transportée', value: k.transported.value, tone: 'bg-accent/75' },
    { label: 'Énergie distribuée', value: k.distributed.value, tone: 'bg-accent/50' },
  ];
  const maxBal = Math.max(...balance.map((b) => b.value), 1);

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard index={0} label="Énergie produite" icon={Zap} kpi={k.produced} format={(v) => num(v)} unit="GWh" formatTarget={(v) => gwh(v)} onClick={() => navigate('/production')} hint="Production brute des centrales sélectionnées" />
        <KpiCard index={1} label="Énergie transportée" icon={Cable} kpi={k.transported} format={(v) => num(v)} unit="GWh" formatTarget={(v) => gwh(v)} onClick={() => navigate('/transport')} hint="Énergie livrée par le réseau HTB aux postes de distribution" />
        <KpiCard index={2} label="Énergie distribuée" icon={Building2} kpi={k.distributed} format={(v) => num(v)} unit="GWh" formatTarget={(v) => gwh(v)} onClick={() => navigate('/distribution')} hint="Énergie livrée aux clients finaux" />
        <KpiCard index={3} label="Taux de pertes réseau" icon={Activity} kpi={k.lossRate} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v)} onClick={() => navigate('/distribution')} hint="(Énergie transportée − énergie distribuée) / énergie transportée" />
        <KpiCard index={4} label="Disponibilité du réseau" icon={Gauge} kpi={k.availability} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v)} onClick={() => navigate('/transport')} />
        <KpiCard index={5} label="Taux de recouvrement" icon={BadgePercent} kpi={k.recovery} format={(v) => num(v, 1)} unit="%" deltaMode="points" formatTarget={(v) => pct(v, 0)} onClick={() => navigate('/commercial')} hint="Encaissements / facturation de la période" />
      </div>

      {/* Production + mix */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          index={1}
          className="xl:col-span-2"
          title={`Production d’énergie — ${w.length >= 6 ? w.label.toLowerCase() : series.daily ? `détail journalier, ${w.label.toLowerCase()}` : '12 derniers mois'}`}
          subtitle={metric === 'avail' ? 'Disponibilité pondérée par la puissance installée' : 'Production réelle, objectif et année précédente'}
          actions={<Segmented label="Unité du graphique" value={metric} options={METRICS} onChange={setMetric} />}
          data={series.points.map((p) => ({ Période: p.label, Réel: p.real, Objectif: p.target, 'Année précédente': p.lastYear }))}
          empty={!series.points.length}
        >
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={series.points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="0" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
              <YAxis tickLine={false} axisLine={false} width={48} domain={metric === 'avail' ? [80, 100] : ['auto', 'auto']} tickFormatter={(v) => num(v, metric === 'gwh' && series.daily ? 1 : 0)} />
              <Tooltip content={<ChartTooltip format={fmtSeries} />} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line type="monotone" dataKey="lastYear" name="Année précédente" stroke={theme.prev} strokeWidth={1.6} dot={false} connectNulls animationDuration={700} />
              <Line type="monotone" dataKey="target" name="Objectif" stroke={theme.muted} strokeWidth={1.6} strokeDasharray="5 4" dot={false} animationDuration={700} />
              <Line type="monotone" dataKey="real" name="Production réelle" stroke={theme.accent} strokeWidth={2.6} dot={series.daily ? false : { r: 3, fill: theme.accent, strokeWidth: 0 }} activeDot={{ r: 5 }} animationDuration={900} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard index={2} title="Mix de production énergétique" subtitle={`Part de chaque filière · ${w.label.toLowerCase()}`} data={mix.map((m) => ({ Filière: TECH_LABEL[m.tech], GWh: m.value, 'Part (%)': m.share }))} empty={!mix.length}>
          <Donut items={mix.map((m) => ({ name: TECH_LABEL[m.tech], value: m.value, color: techColor[m.tech] }))} format={(v) => gwh(v)} centerValue={num(totalMix)} centerLabel="GWh produits" />
        </ChartCard>
      </div>

      {/* Regions + alerts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <DataTable
            id="exec-regions"
            index={2}
            title="Performance régionale"
            subtitle="Cliquez sur une région pour filtrer le tableau de bord"
            rows={regions}
            columns={regionColumns}
            rowKey={(r) => r.id}
            searchable={false}
            compact
            pageSize={10}
            onRowClick={(r) => patchFilters({ region: filters.region === r.id ? 'all' : r.id, plant: 'all' })}
            highlight={(r) => filters.region === r.id}
            footer={<span>Statut : combinaison pertes, disponibilité et recouvrement vs objectifs</span>}
          />
        </div>
        <section className="card flex flex-col p-5 animate-rise" style={{ animationDelay: '120ms' }}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-[15px] font-semibold">Alertes opérationnelles</h3>
            <span className="text-[12px] text-muted">{alerts.length} active{alerts.length > 1 ? 's' : ''}</span>
          </div>
          <AlertsPanel alerts={alerts} max={4} />
          {alerts.length > 4 && <p className="mt-3 text-center text-[12px] text-muted">{alerts.length - 4} autre{alerts.length - 4 > 1 ? 's' : ''} alerte{alerts.length - 4 > 1 ? 's' : ''} dans la cloche de l’en-tête</p>}
        </section>
      </div>

      {/* Objectives + energy balance */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2 animate-rise">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[15px] font-semibold">Performance vs objectifs</h3>
            <span className="text-[12px] text-muted">{w.rangeLabel}</span>
          </div>
          <div className="mt-2 hidden grid-cols-[140px_minmax(0,1fr)_88px_88px_80px] gap-x-4 border-b border-line pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted sm:grid">
            <span>KPI</span>
            <span>Progression</span>
            <span className="text-right">Réel</span>
            <span className="text-right">Objectif</span>
            <span className="text-right">Écart</span>
          </div>
          {exec.empty && k.produced.value === 0 ? (
            <EmptyState compact />
          ) : (
            <div className="divide-y divide-line">
              <PerformanceIndicator label="Production" actual={k.produced.value} target={k.produced.target!} format={(v) => gwh(v)} better="up" mode="relative" domain={[0, k.produced.target! * 1.15]} />
              <PerformanceIndicator label="Pertes" actual={k.lossRate.value} target={k.lossRate.target!} format={(v) => pct(v)} better="down" mode="points" domain={[0, 25]} />
              <PerformanceIndicator label="Disponibilité" actual={k.availability.value} target={k.availability.target!} format={(v) => pct(v)} better="up" mode="points" domain={[90, 100]} />
              <PerformanceIndicator label="Recouvrement" actual={k.recovery.value} target={k.recovery.target!} format={(v) => pct(v)} better="up" mode="points" domain={[75, 100]} />
            </div>
          )}
          <p className="mt-3 text-[12px] text-muted">Le trait vertical marque l’objectif. Pour les pertes, un écart négatif est favorable.</p>
        </section>

        <section className="card p-5 animate-rise">
          <h3 className="font-display text-[15px] font-semibold">Bilan énergétique</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">Du parc de production jusqu’au client final</p>
          <div className="mt-4 space-y-3">
            {balance.map((b, i) => (
              <div key={b.label}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-ink">{b.label}</span>
                  <span className="font-semibold tnum">{gwh(b.value)}</span>
                </div>
                <div className="mt-1 h-2.5 rounded-full bg-surface-2">
                  <div className={`h-full rounded-full ${b.tone} transition-[width] duration-700`} style={{ width: `${(b.value / maxBal) * 100}%` }} />
                </div>
                {i < balance.length - 1 && (
                  <div className="mt-1.5 text-right text-[11.5px] text-muted tnum">
                    {i === 0 ? 'Auxiliaires et pertes transport' : 'Pertes distribution'} : −{gwh(Math.max(0, b.value - balance[i + 1].value))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {filters.region !== 'all' || filters.plant !== 'all' || filters.technology !== 'all' ? (
            <p className="mt-3 rounded-md bg-warn/10 px-2.5 py-2 text-[12px] text-warn">Avec un filtre de région ou de centrale, la production locale n’alimente pas uniquement le réseau régional.</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
