'use client';

import { CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import { useView } from '@/hooks/useView';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFilters } from '@/context/FilterContext';
import { analysesPage, regionStatus } from '@/lib/metrics';
import { gwh, num, pct, signed } from '@/lib/format';
import { TARGETS } from '@/data/reference';
import { ChartCard } from '@/components/ui/ChartCard';
import { useRegisterExport } from '@/context/ExportContext';
import { PageSkeleton } from '@/components/ui/States';
import type { RegionId } from '@/types';

type Heat = 'good' | 'warn' | 'bad' | 'none';
const HEAT: Record<Heat, string> = { good: 'bg-good/10 text-good', warn: 'bg-warn/15 text-warn', bad: 'bg-bad/10 text-bad', none: '' };

export default function AnalysesPage() {
  const theme = useChartTheme();
  const { patchFilters, filters } = useFilters();
  const { view, loading } = useView(analysesPage);
  useRegisterExport(
    'kpi-matrix',
    'Matrice KPI mensuelle',
    view?.matrix.map((m) => ({ Mois: m.label, 'Production (GWh)': m.production, 'Écart objectif (%)': m.productionVsTarget, 'Pertes (%)': m.lossRate, 'Disponibilité (%)': m.availability, 'Recouvrement (%)': m.recovery, 'CA (Md FCFA)': m.revenue })),
  );

  if (loading || !view) return <PageSkeleton kpis={0} />;

  const heat = {
    gap: (v: number): Heat => (v >= 0 ? 'good' : v > -3 ? 'warn' : 'bad'),
    loss: (v: number): Heat => (v <= TARGETS.lossRate ? 'good' : v <= 17 ? 'warn' : 'bad'),
    avail: (v: number): Heat => (v >= TARGETS.networkAvailability ? 'good' : v >= 95.5 ? 'warn' : 'bad'),
    rec: (v: number): Heat => (v >= TARGETS.recovery ? 'good' : v >= 87 ? 'warn' : 'bad'),
  };
  const statusColor = { Excellent: theme.good, Conforme: theme.accent, Attention: theme.warn, Critique: theme.bad };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <ChartCard
          index={0}
          className="xl:col-span-3"
          title="Pertes réseau vs recouvrement par région"
          subtitle="Taille des bulles : nombre de clients · cliquez sur une région pour filtrer"
          data={view.scatter.map((s) => ({ Région: s.region, 'Pertes (%)': s.losses, 'Recouvrement (%)': s.recovery, Clients: s.clients }))}
        >
          <ResponsiveContainer width="100%" height={340}>
            <ScatterChart margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
              <CartesianGrid />
              <XAxis type="number" dataKey="losses" name="Pertes" unit=" %" domain={[10, 22]} tickLine={false} axisLine={false} label={{ value: 'Taux de pertes (%) → moins bon', position: 'insideBottom', offset: -4, fill: theme.muted, fontSize: 11 }} />
              <YAxis type="number" dataKey="recovery" name="Recouvrement" unit=" %" domain={[80, 100]} ticks={[80, 85, 90, 95, 100]} tickLine={false} axisLine={false} width={52} />
              <ZAxis type="number" dataKey="clients" range={[180, 1400]} />
              <ReferenceLine x={TARGETS.lossRate} stroke={theme.muted} strokeDasharray="4 3" />
              <ReferenceLine y={TARGETS.recovery} stroke={theme.muted} strokeDasharray="4 3" />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload as (typeof view.scatter)[number];
                  return (
                    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-lift">
                      <div className="mb-1 font-semibold">Région {p.region}</div>
                      <div className="text-muted">Pertes <b className="text-ink">{pct(p.losses)}</b></div>
                      <div className="text-muted">Recouvrement <b className="text-ink">{pct(p.recovery)}</b></div>
                      <div className="text-muted">Disponibilité <b className="text-ink">{pct(p.availability)}</b></div>
                      <div className="text-muted">Clients <b className="text-ink">{num(p.clients)}</b></div>
                    </div>
                  );
                }}
              />
              <Scatter data={view.scatter} cursor="pointer" isAnimationActive={false} shape={(p: { cx?: number; cy?: number; size?: number; fill?: string; fillOpacity?: number; payload?: { region: string } }) => {
                const r = Math.sqrt((p.size ?? 200) / Math.PI);
                return (
                  <g>
                    <circle cx={p.cx} cy={p.cy} r={r} fill={p.fill} fillOpacity={p.fillOpacity} />
                    <text x={(p.cx ?? 0) + r + 6} y={(p.cy ?? 0) + 4} fill={theme.ink} fontSize={12} fontWeight={600}>{p.payload?.region}</text>
                  </g>
                );
              }} onClick={(d: { id?: string }) => d.id && patchFilters({ region: filters.region === d.id ? 'all' : (d.id as RegionId) })}>
                {view.scatter.map((s) => (
                  <Cell key={s.id} fill={statusColor[regionStatus(s.losses, s.availability, s.recovery)]} fillOpacity={filters.region === 'all' || filters.region === s.id ? 0.8 : 0.25} />
                ))}
                              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        <section className="card p-5 xl:col-span-2 animate-rise">
          <h3 className="font-display text-[15px] font-semibold">Lecture</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">Quadrants délimités par les objectifs ({TARGETS.lossRate} % de pertes, {TARGETS.recovery} % de recouvrement)</p>
          <ul className="mt-4 space-y-3 text-[13px]">
            {[...view.scatter].sort((a, b) => b.losses - a.losses).map((s) => {
              const st = regionStatus(s.losses, s.availability, s.recovery);
              return (
                <li key={s.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: statusColor[st] }} />
                  <span className="text-ink">
                    <b>{s.region}</b> — pertes {pct(s.losses)} ({signed(s.losses - TARGETS.lossRate, 1, 'pt')} vs objectif), recouvrement {pct(s.recovery)}. <span className="text-muted">{st}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="card min-w-0 animate-rise">
        <header className="px-5 pb-3 pt-4">
          <h3 className="font-display text-[15px] font-semibold">Matrice KPI mensuelle</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">Chaque cellule est colorée selon l’écart à l’objectif · export via le bouton de téléchargement de l’en-tête</p>
        </header>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px] tnum">
            <thead>
              <tr className="border-y border-line bg-surface-2 text-[11.5px] uppercase tracking-[0.06em] text-muted">
                {['Mois', 'Production', 'Écart objectif', 'Pertes', 'Disponibilité', 'Recouvrement', 'CA'].map((h, i) => (
                  <th key={h} className={`px-4 py-2.5 font-semibold ${i ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.matrix.map((m) => (
                <tr key={m.month} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-2 font-medium">{m.label}</td>
                  <td className="px-4 py-2 text-right">{gwh(m.production, 1)}</td>
                  <td className="px-2 py-1.5 text-right"><span className={`inline-block min-w-[70px] rounded-md px-2 py-1 font-medium ${HEAT[Number.isFinite(m.productionVsTarget) ? heat.gap(m.productionVsTarget) : 'none']}`}>{Number.isFinite(m.productionVsTarget) ? signed(m.productionVsTarget) : '—'}</span></td>
                  <td className="px-2 py-1.5 text-right"><span className={`inline-block min-w-[70px] rounded-md px-2 py-1 font-medium ${HEAT[heat.loss(m.lossRate)]}`}>{pct(m.lossRate)}</span></td>
                  <td className="px-2 py-1.5 text-right"><span className={`inline-block min-w-[70px] rounded-md px-2 py-1 font-medium ${HEAT[heat.avail(m.availability)]}`}>{pct(m.availability)}</span></td>
                  <td className="px-2 py-1.5 text-right"><span className={`inline-block min-w-[70px] rounded-md px-2 py-1 font-medium ${HEAT[heat.rec(m.recovery)]}`}>{pct(m.recovery)}</span></td>
                  <td className="px-4 py-2 text-right">{num(m.revenue, 2)} Md</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
