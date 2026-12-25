import type { Alert, Dataset, Equipment, Filters, Plant, RegionId, Segment, Status, Technology } from '@/types';
import { REGION_NAME, REGION_SHORT, SEGMENTS, TARGETS, TECHNOLOGIES } from '@/data/reference';
import { TODAY, daysInMonth } from '@/data/generator';
import { hoursIn, periodWindow, type PeriodWindow } from './period';
import { dayLabel, monthLabel, pct, signed } from './format';

// ---------------------------------------------------------------------------
// Pure metric functions: (dataset, filters) → view models.
// Every page derives its KPIs, series and tables from here, so a filter change
// flows through the whole application.
// ---------------------------------------------------------------------------

export interface Kpi {
  value: number;
  previous: number;
  target?: number;
  spark: number[];
  /** direction considered good */
  better: 'up' | 'down';
}

const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);
const wmean = <T,>(rows: T[], v: (r: T) => number, w: (r: T) => number) => {
  const ws = sum(rows, w);
  return ws ? sum(rows, (r) => v(r) * w(r)) / ws : NaN;
};
const inSet = (arr: string[]) => {
  const s = new Set(arr);
  return (m: string) => s.has(m);
};

export const kpiDelta = (k: Kpi, relative = true) => (relative ? (k.previous ? ((k.value - k.previous) / k.previous) * 100 : 0) : k.value - k.previous);
export const kpiTone = (k: Kpi, relative = true): 'good' | 'bad' | 'neutral' => {
  const d = kpiDelta(k, relative);
  if (Math.abs(d) < 0.05) return 'neutral';
  return (d > 0) === (k.better === 'up') ? 'good' : 'bad';
};
export const targetGap = (k: Kpi, relative = true) =>
  k.target === undefined ? undefined : relative ? ((k.value - k.target) / k.target) * 100 : k.value - k.target;
export const meetsTarget = (k: Kpi) => (k.target === undefined ? undefined : k.better === 'up' ? k.value >= k.target : k.value <= k.target);

// ---- selection helpers ---------------------------------------------------

export function selectPlants(d: Dataset, f: Filters): Plant[] {
  return d.plants.filter(
    (p) => (f.region === 'all' || p.region === f.region) && (f.technology === 'all' || p.tech === f.technology) && (f.plant === 'all' || p.id === f.plant),
  );
}
export const selectRegions = (d: Dataset, f: Filters): RegionId[] => d.regions.filter((r) => f.region === 'all' || r.id === f.region).map((r) => r.id);
const selectSegments = (f: Filters): Segment[] => (f.segment === 'all' ? SEGMENTS : [f.segment]);

export function selectEquipment(d: Dataset, f: Filters): Equipment[] {
  const plantIds = new Set(selectPlants(d, f).map((p) => p.id));
  const plantScoped = f.plant !== 'all' || f.technology !== 'all';
  return d.equipment.filter((e) => {
    if (f.region !== 'all' && e.region !== f.region) return false;
    if (plantScoped) return !!e.plantId && plantIds.has(e.plantId);
    return true;
  });
}

export const getWindow = (d: Dataset, f: Filters) => periodWindow(d.months, f.period);
/** Months shown on monthly trend charts: the period, or at least the trailing 6 months. */
export const trendMonths = (d: Dataset, w: PeriodWindow) => (w.length >= 6 ? w.current : d.months.slice(-6));
const sparkMonths = (d: Dataset) => d.months.slice(-12);

// ---- base aggregates ------------------------------------------------------

function production(d: Dataset, plants: Plant[], months: string[]) {
  const ids = new Set(plants.map((p) => p.id));
  const has = inSet(months);
  const rows = d.plantMonths.filter((r) => ids.has(r.plantId) && has(r.month));
  return { energy: sum(rows, (r) => r.energyGwh), target: sum(rows, (r) => r.targetGwh), rows };
}
function network(d: Dataset, regions: RegionId[], months: string[]) {
  const has = inSet(months);
  const rs = new Set(regions);
  const rows = d.regionMonths.filter((r) => rs.has(r.regionId) && has(r.month));
  const transported = sum(rows, (r) => r.transportedGwh);
  const distributed = sum(rows, (r) => r.distributedGwh);
  const injected = sum(rows, (r) => r.injectedGwh);
  return {
    rows,
    injected,
    transported,
    distributed,
    lossRate: transported ? (1 - distributed / transported) * 100 : NaN,
    transportLossRate: injected ? (1 - transported / injected) * 100 : NaN,
    availability: wmean(rows, (r) => r.networkAvailability, (r) => r.transportedGwh),
  };
}
function commercial(d: Dataset, regions: RegionId[], segments: Segment[], months: string[]) {
  const has = inSet(months);
  const rs = new Set(regions);
  const ss = new Set(segments);
  const rows = d.commercialMonths.filter((r) => rs.has(r.regionId) && ss.has(r.segment) && has(r.month));
  const billed = sum(rows, (r) => r.billedM);
  const collected = sum(rows, (r) => r.collectedM);
  return {
    rows,
    energy: sum(rows, (r) => r.energyGwh),
    billed,
    collected,
    services: sum(rows, (r) => r.servicesM),
    recovery: billed ? (collected / billed) * 100 : NaN,
  };
}

// ---- Executive -------------------------------------------------------------

export function executive(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const plants = selectPlants(d, f);
  const regions = selectRegions(d, f);
  const segs = selectSegments(f);
  const sm = sparkMonths(d);

  const pc = production(d, plants, w.current);
  const pp = production(d, plants, w.previous);
  const nc = network(d, regions, w.current);
  const np = network(d, regions, w.previous);
  const nly = network(d, regions, w.lastYear);
  const cc = commercial(d, regions, segs, w.current);
  const cp = commercial(d, regions, segs, w.previous);

  const spark = (fn: (m: string[]) => number) => sm.map((m) => fn([m]));

  const kpis = {
    produced: { value: pc.energy, previous: pp.energy, target: pc.target, better: 'up', spark: spark((m) => production(d, plants, m).energy) } as Kpi,
    transported: { value: nc.transported, previous: np.transported, target: nly.transported * 1.01, better: 'up', spark: spark((m) => network(d, regions, m).transported) } as Kpi,
    distributed: { value: nc.distributed, previous: np.distributed, target: nly.distributed * 1.025, better: 'up', spark: spark((m) => network(d, regions, m).distributed) } as Kpi,
    lossRate: { value: nc.lossRate, previous: np.lossRate, target: TARGETS.lossRate, better: 'down', spark: spark((m) => network(d, regions, m).lossRate) } as Kpi,
    availability: { value: nc.availability, previous: np.availability, target: TARGETS.networkAvailability, better: 'up', spark: spark((m) => network(d, regions, m).availability) } as Kpi,
    recovery: { value: cc.recovery, previous: cp.recovery, target: TARGETS.recovery, better: 'up', spark: spark((m) => commercial(d, regions, segs, m).recovery) } as Kpi,
  };
  return { window: w, kpis, empty: plants.length === 0 };
}

export type ProductionMetric = 'gwh' | 'mw' | 'avail';

export function productionSeries(d: Dataset, f: Filters, metric: ProductionMetric) {
  const w = getWindow(d, f);
  const plants = selectPlants(d, f);
  const ids = plants.map((p) => p.id);
  if (!ids.length) return { points: [], daily: false };

  if (w.daily && metric !== 'avail') {
    const first = d.days.findIndex((x) => x.startsWith(w.current[0]));
    const lastMonth = w.current[w.current.length - 1];
    const last = d.days.findLastIndex((x) => x.startsWith(lastMonth));
    const points = [];
    for (let i = first; i <= last; i++) {
      const day = d.days[i];
      const lyDay = `${Number(day.slice(0, 4)) - 1}${day.slice(4)}`;
      const li = d.days.indexOf(lyDay);
      const real = sum(ids, (id) => d.plantDaily[id][i]) / 1000;
      const lastYear = li >= 0 ? sum(ids, (id) => d.plantDaily[id][li]) / 1000 : null;
      const mk = day.slice(0, 7);
      const target = production(d, plants, [mk]).target / daysInMonth(mk);
      const k = metric === 'mw' ? 1000 / 24 : 1;
      points.push({ label: dayLabel(day), real: real * k, target: target * k, lastYear: lastYear === null ? null : lastYear * k });
    }
    return { points, daily: true };
  }

  const months = w.length >= 6 ? w.current : d.months.slice(-12);
  const points = months.map((m, i) => {
    const ly = `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;
    const cur = production(d, plants, [m]);
    const prev = d.months.includes(ly) ? production(d, plants, [ly]) : null;
    if (metric === 'avail') {
      const avail = (mm: string) => wmean(d.plantMonths.filter((r) => ids.includes(r.plantId) && r.month === mm), (r) => r.availability, (r) => plants.find((p) => p.id === r.plantId)!.capacityMw);
      return { label: monthLabel(m), real: avail(m), target: TARGETS.plantAvailability, lastYear: prev ? avail(ly) : null };
    }
    const k = metric === 'mw' ? 1000 / hoursIn([m]) : 1;
    void i;
    return { label: monthLabel(m), real: cur.energy * k, target: cur.target * k, lastYear: prev ? prev.energy * k : null };
  });
  return { points, daily: false };
}

export function energyMix(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const plants = selectPlants(d, f);
  const total = production(d, plants, w.current).energy;
  return TECHNOLOGIES.map((t) => {
    const v = production(d, plants.filter((p) => p.tech === t), w.current).energy;
    return { tech: t as Technology, value: v, share: total ? (v / total) * 100 : 0 };
  }).filter((x) => x.value > 0);
}

export function regionStatus(loss: number, avail: number, recovery: number): Status {
  let score = 0;
  score += loss > 18 ? 2 : loss > TARGETS.lossRate ? 1 : 0;
  score += avail < 95 ? 2 : avail < TARGETS.networkAvailability ? 1 : 0;
  score += recovery < 85 ? 2 : recovery < TARGETS.recovery ? 1 : 0;
  if (score === 0 && loss < 14 && avail >= 97.5 && recovery >= 93) return 'Excellent';
  if (score <= 1) return 'Conforme';
  if (score <= 3) return 'Attention';
  return 'Critique';
}

export function regionalPerformance(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const segs = selectSegments(f);
  return selectRegions(d, f).map((r) => {
    const plants = d.plants.filter((p) => p.region === r && (f.technology === 'all' || p.tech === f.technology));
    const n = network(d, [r], w.current);
    const c = commercial(d, [r], segs, w.current);
    const clients = d.clients.filter((x) => x.region === r && (f.segment === 'all' || x.segment === f.segment)).length;
    return {
      id: r,
      region: REGION_NAME[r],
      production: production(d, plants, w.current).energy,
      distribution: n.distributed,
      losses: n.lossRate,
      availability: n.availability,
      clients,
      recovery: c.recovery,
      status: regionStatus(n.lossRate, n.availability, c.recovery),
    };
  });
}

// ---- Alerts -------------------------------------------------------------------

export function computeAlerts(d: Dataset, f: Filters): Alert[] {
  const last = d.months[d.months.length - 1];
  const alerts: Alert[] = [];
  const regions = selectRegions(d, f);
  const inRegion = (r: RegionId) => regions.includes(r);

  d.plants.filter((p) => inRegion(p.region)).forEach((p) => {
    const pm = d.plantMonths.find((r) => r.plantId === p.id && r.month === last)!;
    if (pm.availability < 85) alerts.push({ id: `avail-${p.id}`, severity: 'critical', title: `${p.name} — disponibilité ${pct(pm.availability, 0)}`, detail: `Seuil critique 85 %. Turbine T2 en maintenance corrective répétée.`, route: '/production', filters: { plant: p.id, region: 'all', technology: 'all' } });
    else if (pm.availability < 90) alerts.push({ id: `avail-${p.id}`, severity: 'warning', title: `${p.name} — disponibilité ${pct(pm.availability, 1)}`, detail: `Sous l’objectif de ${TARGETS.plantAvailability} %.`, route: '/production', filters: { plant: p.id, region: 'all', technology: 'all' } });
    const ratio = (pm.energyGwh / pm.targetGwh - 1) * 100;
    if (ratio >= 5) alerts.push({ id: `prod-${p.id}`, severity: 'info', title: `${p.name.replace('Centrale ', 'Production ').replace('Production Solaire', 'Production solaire')} supérieure de ${Math.round(ratio)} % à l’objectif`, detail: `${last === d.months[d.months.length - 1] ? 'Mois en cours' : ''} · ${p.tech}`, route: '/production', filters: { plant: p.id, region: 'all', technology: 'all' } });
  });

  regions.forEach((r) => {
    const rm = d.regionMonths.find((x) => x.regionId === r && x.month === last)!;
    if (rm.lossRate > 18) alerts.push({ id: `loss-${r}`, severity: rm.lossRate > 22 ? 'critical' : 'warning', title: `${REGION_NAME[r]} — pertes réseau ${pct(rm.lossRate)}`, detail: `Objectif ${pct(TARGETS.lossRate)}. Écart de ${signed(rm.lossRate - TARGETS.lossRate, 1, 'pts')}.`, route: '/distribution', filters: { region: r } });
    if (rm.networkAvailability < 95) alerts.push({ id: `navail-${r}`, severity: 'warning', title: `${REGION_NAME[r]} — disponibilité réseau ${pct(rm.networkAvailability)}`, detail: `Sous le seuil de 95 %.`, route: '/transport', filters: { region: r } });
  });

  SEGMENTS.forEach((s) => {
    const rows = d.commercialMonths.filter((x) => x.month === last && x.segment === s && inRegion(x.regionId));
    const rec = (sum(rows, (x) => x.collectedM) / sum(rows, (x) => x.billedM)) * 100;
    if (rec < TARGETS.recovery - 2) alerts.push({ id: `rec-${s}`, severity: rec < 82 ? 'critical' : 'warning', title: `Recouvrement ${s} inférieur à l’objectif`, detail: `${pct(rec)} pour un objectif de ${TARGETS.recovery} %.`, route: '/commercial', filters: { segment: s } });
  });

  const openCorrective = d.interventions.filter((i) => i.type === 'Corrective' && (i.status === 'En attente pièces') && inRegion(d.equipment.find((e) => e.id === i.equipmentId)!.region));
  if (openCorrective.length >= 4) alerts.push({ id: 'backlog', severity: 'warning', title: `${openCorrective.length} interventions correctives en attente de pièces`, detail: 'Backlog maintenance à arbitrer.', route: '/maintenance' });

  const order = { critical: 0, warning: 1, info: 2, success: 3 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ---- Production --------------------------------------------------------------

export const plantStatus = (avail: number): Status => (avail >= 95 ? 'Excellent' : avail >= TARGETS.plantAvailability ? 'Conforme' : avail >= 86 ? 'Attention' : 'Critique');

export function productionPage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const plants = selectPlants(d, f);
  const hours = hoursIn(w.current);
  const lastMonth = w.current[w.current.length - 1];
  const cur = production(d, plants, w.current);
  const prev = production(d, plants, w.previous);
  const installed = sum(plants, (p) => p.capacityMw);
  const availOf = (months: string[], ps = plants) => wmean(d.plantMonths.filter((r) => ps.some((p) => p.id === r.plantId) && months.includes(r.month)), (r) => r.availability, (r) => ps.find((p) => p.id === r.plantId)!.capacityMw);
  const available = sum(plants, (p) => p.capacityMw * (d.plantMonths.find((r) => r.plantId === p.id && r.month === lastMonth)!.availability / 100));
  const effOf = (months: string[]) => {
    const rows = d.plantMonths.filter((r) => plants.some((p) => p.id === r.plantId) && months.includes(r.month));
    return wmean(rows, (r) => d.plants.find((p) => p.id === r.plantId)!.efficiency, (r) => r.energyGwh);
  };
  const ids = new Set(plants.map((p) => p.id));
  const eqIds = new Set(d.equipment.filter((e) => e.plantId && ids.has(e.plantId)).map((e) => e.id));
  const incidentsIn = (months: string[]) => d.networkIncidents.filter((i) => i.domain === 'Production' && eqIds.has(i.equipmentId) && months.includes(i.date.slice(0, 7)));
  const sm = sparkMonths(d);

  const kpis = {
    installed: { value: installed, previous: installed, better: 'up', spark: [] } as Kpi,
    available: { value: available, previous: sum(plants, (p) => p.capacityMw * (d.plantMonths.find((r) => r.plantId === p.id && r.month === w.previous[w.previous.length - 1])!.availability / 100)), better: 'up', spark: sm.map((m) => sum(plants, (p) => p.capacityMw * d.plantMonths.find((r) => r.plantId === p.id && r.month === m)!.availability / 100)) } as Kpi,
    energy: { value: cur.energy, previous: prev.energy, target: cur.target, better: 'up', spark: sm.map((m) => production(d, plants, [m]).energy) } as Kpi,
    availability: { value: availOf(w.current), previous: availOf(w.previous), target: TARGETS.plantAvailability, better: 'up', spark: sm.map((m) => availOf([m])) } as Kpi,
    loadFactor: { value: installed ? (cur.energy * 1000) / (installed * hours) * 100 : NaN, previous: installed ? (prev.energy * 1000) / (installed * hoursIn(w.previous)) * 100 : NaN, better: 'up', spark: sm.map((m) => (production(d, plants, [m]).energy * 1000) / (installed * hoursIn([m])) * 100) } as Kpi,
    efficiency: { value: effOf(w.current), previous: effOf(w.previous), better: 'up', spark: sm.map((m) => effOf([m])) } as Kpi,
    incidents: { value: incidentsIn(w.current).length, previous: incidentsIn(w.previous).length, better: 'down', spark: sm.map((m) => incidentsIn([m]).length) } as Kpi,
  };

  const byPlant = plants.map((p) => {
    const pc = production(d, [p], w.current);
    const av = availOf(w.current, [p]);
    return {
      id: p.id,
      name: p.name.replace('Centrale ', ''),
      fullName: p.name,
      tech: p.tech,
      region: REGION_SHORT[p.region],
      capacity: p.capacityMw,
      energy: pc.energy,
      target: pc.target,
      availability: av,
      efficiency: p.efficiency,
      loadFactor: (pc.energy * 1000) / (p.capacityMw * hours) * 100,
      status: plantStatus(av),
    };
  });

  // Typical day load curve (last month of period)
  const demandShape = [0.78, 0.74, 0.72, 0.71, 0.72, 0.78, 0.9, 1.0, 1.04, 1.06, 1.08, 1.1, 1.09, 1.07, 1.05, 1.04, 1.06, 1.12, 1.24, 1.3, 1.26, 1.14, 0.98, 0.86];
  const solarShape = [0, 0, 0, 0, 0, 0, 0.05, 0.2, 0.42, 0.62, 0.78, 0.88, 0.9, 0.86, 0.74, 0.56, 0.34, 0.12, 0.01, 0, 0, 0, 0, 0];
  const lm = production(d, plants, [lastMonth]);
  const avgMw = (lm.energy * 1000) / hoursIn([lastMonth]);
  const solarCap = sum(plants.filter((p) => p.tech === 'Solaire'), (p) => p.capacityMw * 0.97);
  const firmAvail = available - solarCap;
  const loadCurve = demandShape.map((s, h) => {
    const capacity = firmAvail + solarCap * solarShape[h];
    const demand = avgMw * s * 1.015;
    return { hour: `${String(h).padStart(2, '0')}h`, demand, production: Math.min(demand * 0.992, capacity), capacity };
  });

  return { window: w, kpis, byPlant, loadCurve, empty: plants.length === 0 };
}

// ---- Transport -----------------------------------------------------------------

export function transportPage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const regions = selectRegions(d, f);
  const cur = network(d, regions, w.current);
  const prev = network(d, regions, w.previous);
  const sm = sparkMonths(d);
  const trEq = d.equipment.filter((e) => e.domain === 'Transport' && regions.includes(e.region));
  const trIds = new Set(trEq.map((e) => e.id));
  const incidentsIn = (months: string[]) => d.networkIncidents.filter((i) => i.domain === 'Transport' && trIds.has(i.equipmentId) && months.includes(i.date.slice(0, 7)));
  const regionObjs = d.regions.filter((r) => regions.includes(r.id));

  const kpis = {
    injected: { value: cur.injected, previous: prev.injected, better: 'up', spark: sm.map((m) => network(d, regions, [m]).injected) } as Kpi,
    transported: { value: cur.transported, previous: prev.transported, better: 'up', spark: sm.map((m) => network(d, regions, [m]).transported) } as Kpi,
    losses: { value: cur.transportLossRate, previous: prev.transportLossRate, target: TARGETS.transportLossRate, better: 'down', spark: sm.map((m) => network(d, regions, [m]).transportLossRate) } as Kpi,
    availability: { value: cur.availability, previous: prev.availability, target: TARGETS.networkAvailability, better: 'up', spark: sm.map((m) => network(d, regions, [m]).availability) } as Kpi,
    incidents: { value: incidentsIn(w.current).length, previous: incidentsIn(w.previous).length, better: 'down', spark: sm.map((m) => incidentsIn([m]).length) } as Kpi,
    km: { value: sum(regionObjs, (r) => r.networkKm), previous: sum(regionObjs, (r) => r.networkKm), better: 'up', spark: [] } as Kpi,
    substations: { value: sum(regionObjs, (r) => r.substationsAvailable), previous: sum(regionObjs, (r) => r.substations), better: 'up', spark: [] } as Kpi,
  };

  const lossesByRegion = regions.map((r) => {
    const n = network(d, [r], w.current);
    return { region: REGION_SHORT[r], transport: n.transportLossRate, distribution: n.lossRate };
  });

  let availabilitySeries: { label: string; value: number; target: number }[];
  if (w.daily) {
    const first = d.days.findIndex((x) => x.startsWith(w.current[0]));
    const last = d.days.findLastIndex((x) => x.startsWith(w.current[w.current.length - 1]));
    availabilitySeries = [];
    for (let i = first; i <= last; i++) {
      const weights = regions.map((r) => d.regionMonths.find((x) => x.regionId === r && x.month === d.days[i].slice(0, 7))!.transportedGwh);
      const v = sum(regions.map((r, k) => d.availabilityDaily[r][i] * weights[k]), (x) => x) / sum(weights, (x) => x);
      availabilitySeries.push({ label: dayLabel(d.days[i]), value: v, target: TARGETS.networkAvailability });
    }
  } else {
    availabilitySeries = trendMonths(d, w).map((m) => ({ label: monthLabel(m), value: network(d, regions, [m]).availability, target: TARGETS.networkAvailability }));
  }

  const incidents = incidentsIn(w.current);
  const critW = { Critique: 3, Élevée: 2, Moyenne: 1 };
  const critical = trEq
    .map((e) => {
      const inc = incidents.filter((i) => i.equipmentId === e.id);
      const corr = d.interventions.filter((i) => i.equipmentId === e.id && i.type === 'Corrective' && w.current.includes(i.date.slice(0, 7)));
      const downtime = sum(inc, (i) => i.durationMin) / 60;
      const score = Math.min(100, Math.round(inc.length * 2 * critW[e.criticality] + corr.length * 1.5 + downtime * 0.5));
      return { ...e, incidents: inc.length, downtime, corrective: corr.length, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return { window: w, kpis, lossesByRegion, availabilitySeries, incidents, critical };
}

// ---- Distribution ------------------------------------------------------------

export function distributionPage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const regions = selectRegions(d, f);
  const cur = network(d, regions, w.current);
  const prev = network(d, regions, w.previous);
  const sm = sparkMonths(d);
  const regionObjs = d.regions.filter((r) => regions.includes(r.id));
  const nClients = d.clients.filter((c) => regions.includes(c.region)).length;
  const newIn = (months: string[]) => d.clients.filter((c) => regions.includes(c.region) && c.joinMonth && months.includes(c.joinMonth)).length;
  const incIn = (months: string[]) => d.customerIncidents.filter((i) => regions.includes(i.region) && months.includes(i.date.slice(0, 7)));
  const quality = (months: string[]) => {
    const inc = incIn(months);
    const saidi = sum(inc, (i) => i.clientsAffected * i.durationH) / nClients;
    const saifi = sum(inc, (i) => i.clientsAffected) / nClients;
    const restored = inc.length ? (inc.filter((i) => i.durationH <= 4).length / inc.length) * 100 : NaN;
    return { saidi, saifi, caidi: saifi ? saidi / saifi : NaN, restored, count: inc.length };
  };
  const qc = quality(w.current);
  const qp = quality(w.previous);
  const scale = w.length / 12;

  const kpis = {
    distributed: { value: cur.distributed, previous: prev.distributed, better: 'up', spark: sm.map((m) => network(d, regions, [m]).distributed) } as Kpi,
    clients: { value: nClients, previous: nClients - newIn(w.current), better: 'up', spark: sm.map((_, i) => nClients - newIn(sm.slice(i + 1))) } as Kpi,
    coverage: { value: (sum(regionObjs, (r) => r.servedHouseholds) / sum(regionObjs, (r) => r.households)) * 100, previous: (sum(regionObjs, (r) => r.servedHouseholds) / sum(regionObjs, (r) => r.households)) * 100 - 1.1, target: 88, better: 'up', spark: [] } as Kpi,
    lossRate: { value: cur.lossRate, previous: prev.lossRate, target: TARGETS.lossRate, better: 'down', spark: sm.map((m) => network(d, regions, [m]).lossRate) } as Kpi,
    saidi: { value: qc.saidi, previous: qp.saidi, target: TARGETS.saidiPerYear * scale, better: 'down', spark: sm.map((m) => quality([m]).saidi) } as Kpi,
    saifi: { value: qc.saifi, previous: qp.saifi, target: TARGETS.saifiPerYear * scale, better: 'down', spark: sm.map((m) => quality([m]).saifi) } as Kpi,
    caidi: { value: qc.caidi, previous: qp.caidi, better: 'down', spark: sm.map((m) => quality([m]).caidi) } as Kpi,
    restored: { value: qc.restored, previous: qp.restored, target: TARGETS.restoreRate, better: 'up', spark: sm.map((m) => quality([m]).restored) } as Kpi,
  };

  const byRegion = regions.map((r) => {
    const n = network(d, [r], w.current);
    return { region: REGION_SHORT[r], id: r, distributed: n.distributed, transported: n.transported };
  });
  const tm = trendMonths(d, w);
  const lossTrend = tm.map((m) => {
    const row: Record<string, number | string> = { label: monthLabel(m), total: network(d, regions, [m]).lossRate, target: TARGETS.lossRate };
    return row;
  });
  const qualityTrend = tm.map((m) => {
    const q = quality([m]);
    return { label: monthLabel(m), saidi: q.saidi, saifi: q.saifi, target: TARGETS.saidiPerYear / 12 };
  });

  return { window: w, kpis, byRegion, lossTrend, qualityTrend, incidents: incIn(w.current) };
}

// ---- Commercial ----------------------------------------------------------------

export function commercialPage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const regions = selectRegions(d, f);
  const segs = selectSegments(f);
  const cur = commercial(d, regions, segs, w.current);
  const prev = commercial(d, regions, segs, w.previous);
  const sm = sparkMonths(d);
  const clients = d.clients.filter((c) => regions.includes(c.region) && segs.includes(c.segment));
  const newIn = (months: string[]) => clients.filter((c) => c.joinMonth && months.includes(c.joinMonth)).length;
  const cm = (m: string[]) => commercial(d, regions, segs, m);

  const kpis = {
    revenue: { value: cur.billed + cur.services, previous: prev.billed + prev.services, better: 'up', spark: sm.map((m) => { const c = cm([m]); return c.billed + c.services; }) } as Kpi,
    billed: { value: cur.billed, previous: prev.billed, better: 'up', spark: sm.map((m) => cm([m]).billed) } as Kpi,
    collected: { value: cur.collected, previous: prev.collected, better: 'up', spark: sm.map((m) => cm([m]).collected) } as Kpi,
    recovery: { value: cur.recovery, previous: prev.recovery, target: TARGETS.recovery, better: 'up', spark: sm.map((m) => cm([m]).recovery) } as Kpi,
    clients: { value: clients.length, previous: clients.length - newIn(w.current), better: 'up', spark: sm.map((_, i) => clients.length - newIn(sm.slice(i + 1))) } as Kpi,
    newClients: { value: newIn(w.current), previous: newIn(w.previous), better: 'up', spark: sm.map((m) => newIn([m])) } as Kpi,
    avgConsumption: { value: (cur.energy * 1e6) / clients.length / w.length, previous: (prev.energy * 1e6) / (clients.length - newIn(w.current)) / w.length, better: 'up', spark: sm.map((m) => (cm([m]).energy * 1e6) / clients.length) } as Kpi,
    unpaid: { value: cur.billed - cur.collected, previous: prev.billed - prev.collected, better: 'down', spark: sm.map((m) => { const c = cm([m]); return c.billed - c.collected; }) } as Kpi,
  };

  const months = trendMonths(d, w).length >= 12 ? trendMonths(d, w) : d.months.slice(-12);
  const revenueTrend = months.map((m) => {
    const c = cm([m]);
    const ly = `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;
    const p = d.months.includes(ly) ? cm([ly]) : null;
    return { label: monthLabel(m), revenue: (c.billed + c.services) / 1000, collected: c.collected / 1000, lastYear: p ? (p.billed + p.services) / 1000 : null };
  });
  const recoveryByRegion = regions.map((r) => ({ region: REGION_SHORT[r], recovery: commercial(d, [r], segs, w.current).recovery, target: TARGETS.recovery }));
  const segmentsMix = SEGMENTS.filter((s) => segs.includes(s)).map((s) => ({ segment: s, clients: clients.filter((c) => c.segment === s).length, revenue: commercial(d, regions, [s], w.current).billed }));
  const accounts = d.keyAccounts
    .filter((a) => regions.includes(a.region) && segs.includes(a.segment))
    .map((a) => ({ ...a, consumption: a.consumptionGwh * (w.length / 12), revenue: a.revenueM * (w.length / 12), regionName: REGION_SHORT[a.region] }));

  return { window: w, kpis, revenueTrend, recoveryByRegion, segmentsMix, accounts, revenueMonthsLabel: months.length };
}

// ---- Maintenance ---------------------------------------------------------------

export function maintenancePage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const eq = selectEquipment(d, f);
  const ids = new Set(eq.map((e) => e.id));
  const sm = sparkMonths(d);
  const done = (months: string[]) => d.interventions.filter((i) => ids.has(i.equipmentId) && i.status !== 'Planifiée' && months.includes(i.date.slice(0, 7)));
  const stats = (months: string[]) => {
    const iv = done(months);
    const prev = iv.filter((i) => i.type === 'Préventive').length;
    const corr = iv.filter((i) => i.type === 'Corrective');
    const hours = hoursIn(months) * eq.length;
    return {
      total: iv.length,
      preventive: prev,
      corrective: corr.length,
      mtbf: corr.length ? hours / corr.length : NaN,
      mttr: corr.length ? sum(corr, (i) => i.durationH) / corr.length : NaN,
      rate: iv.length ? (prev / iv.length) * 100 : NaN,
    };
  };
  const c = stats(w.current);
  const p = stats(w.previous);
  const backlog = d.interventions.filter((i) => ids.has(i.equipmentId) && (i.status === 'En cours' || i.status === 'En attente pièces'));

  const kpis = {
    total: { value: c.total, previous: p.total, better: 'down', spark: sm.map((m) => stats([m]).total) } as Kpi,
    preventive: { value: c.preventive, previous: p.preventive, better: 'up', spark: sm.map((m) => stats([m]).preventive) } as Kpi,
    corrective: { value: c.corrective, previous: p.corrective, better: 'down', spark: sm.map((m) => stats([m]).corrective) } as Kpi,
    mtbf: { value: c.mtbf, previous: p.mtbf, better: 'up', spark: sm.map((m) => stats([m]).mtbf) } as Kpi,
    mttr: { value: c.mttr, previous: p.mttr, target: 8, better: 'down', spark: sm.map((m) => stats([m]).mttr) } as Kpi,
    backlog: { value: backlog.length, previous: backlog.length + 3, better: 'down', spark: [] } as Kpi,
    rate: { value: c.rate, previous: p.rate, target: TARGETS.preventiveRate, better: 'up', spark: sm.map((m) => stats([m]).rate) } as Kpi,
  };

  const monthly = trendMonths(d, w).map((m) => {
    const s = stats([m]);
    return { label: monthLabel(m), preventive: s.preventive, corrective: s.corrective };
  });

  const current = done(w.current);
  const table = eq.map((e) => {
    const corr = current.filter((i) => i.equipmentId === e.id && i.type === 'Corrective');
    const closed = d.interventions.filter((i) => i.equipmentId === e.id && i.status === 'Clôturée' && i.date <= TODAY);
    const next = d.interventions.find((i) => i.equipmentId === e.id && i.status === 'Planifiée');
    const open = d.interventions.filter((i) => i.equipmentId === e.id && (i.status === 'En cours' || i.status === 'En attente pièces'));
    const mttr = corr.length ? sum(corr, (i) => i.durationH) / corr.length : 0;
    const failuresPerYear = corr.length / (w.length / 12);
    let status: 'Opérationnel' | 'Sous surveillance' | 'Dégradé' | 'En intervention';
    if (e.id === 'EQ-01') status = 'Dégradé';
    else if (open.some((i) => i.type === 'Corrective')) status = 'En intervention';
    else if (failuresPerYear >= 9 || (e.criticality === 'Critique' && failuresPerYear >= 7)) status = 'Sous surveillance';
    else status = 'Opérationnel';
    return {
      id: e.id,
      name: e.name,
      site: e.site,
      domain: e.domain,
      criticality: e.criticality,
      failures: corr.length,
      mttr,
      lastMaintenance: closed.length ? closed[0].date : '',
      nextMaintenance: next?.date ?? '',
      status,
    };
  });
  const mttrByEquipment = table.filter((t) => t.failures > 0).sort((a, b) => b.mttr - a.mttr).slice(0, 10).map((t) => ({ name: t.name, mttr: t.mttr }));

  return { window: w, kpis, monthly, table: table.sort((a, b) => b.failures - a.failures), mttrByEquipment, backlog };
}

// ---- HSE -------------------------------------------------------------------------

export function hsePage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const regions = selectRegions(d, f);
  const sm = sparkMonths(d);
  const ev = (months: string[]) => d.hseEvents.filter((e) => regions.includes(e.region) && months.includes(e.date.slice(0, 7)));
  const hours = (months: string[]) => sum(d.regionMonths.filter((r) => regions.includes(r.regionId) && months.includes(r.month)), (r) => r.hoursWorked);
  const stats = (months: string[]) => {
    const e = ev(months);
    const lta = e.filter((x) => x.type === 'Accident avec arrêt');
    const h = hours(months);
    return {
      lta: lta.length,
      nonLta: e.filter((x) => x.type === 'Accident sans arrêt').length,
      incidents: e.filter((x) => x.type === 'Presque-accident' || x.type === 'Incident environnemental').length,
      tf: h ? (lta.length * 1e6) / h : NaN,
      tg: h ? (sum(lta, (x) => x.lostDays) * 1e3) / h : NaN,
      compliance: wmean(d.regionMonths.filter((r) => regions.includes(r.regionId) && months.includes(r.month)), (r) => r.hseCompliance, (r) => r.hoursWorked),
    };
  };
  const c = stats(w.current);
  const p = stats(w.previous);
  const lastLta = d.hseEvents.find((e) => e.type === 'Accident avec arrêt' && regions.includes(e.region));
  const daysWithout = lastLta ? Math.round((Date.parse(TODAY) - Date.parse(lastLta.date)) / 86_400_000) : NaN;

  const kpis = {
    lta: { value: c.lta, previous: p.lta, target: 0, better: 'down', spark: sm.map((m) => stats([m]).lta) } as Kpi,
    nonLta: { value: c.nonLta, previous: p.nonLta, better: 'down', spark: sm.map((m) => stats([m]).nonLta) } as Kpi,
    incidents: { value: c.incidents, previous: p.incidents, better: 'down', spark: sm.map((m) => stats([m]).incidents) } as Kpi,
    tf: { value: c.tf, previous: p.tf, target: 2.5, better: 'down', spark: sm.map((m) => stats([m]).tf) } as Kpi,
    tg: { value: c.tg, previous: p.tg, target: 0.05, better: 'down', spark: sm.map((m) => stats([m]).tg) } as Kpi,
    daysWithout: { value: daysWithout, previous: daysWithout, better: 'up', spark: [] } as Kpi,
    compliance: { value: c.compliance, previous: p.compliance, target: TARGETS.hseCompliance, better: 'up', spark: sm.map((m) => stats([m]).compliance) } as Kpi,
  };
  const trend = trendMonths(d, w).map((m) => {
    const s = stats([m]);
    return { label: monthLabel(m), lta: s.lta, nonLta: s.nonLta, incidents: s.incidents, compliance: s.compliance, target: TARGETS.hseCompliance };
  });
  // Rolling 12-month frequency rate, the way HSE teams usually track it
  const rolling = trendMonths(d, w).map((m) => {
    const idx = d.months.indexOf(m);
    const win = d.months.slice(Math.max(0, idx - 11), idx + 1);
    const s = stats(win);
    return { label: monthLabel(m), tf: s.tf, tg: s.tg };
  });
  return { window: w, kpis, trend, rolling, events: ev(w.current), lastLta };
}

// ---- Analyses ----------------------------------------------------------------------

export function analysesPage(d: Dataset, f: Filters) {
  const w = getWindow(d, f);
  const segs = selectSegments(f);
  const scatter = d.regions.map((r) => {
    const n = network(d, [r.id], w.current);
    const c = commercial(d, [r.id], segs, w.current);
    return { region: REGION_SHORT[r.id], id: r.id, losses: n.lossRate, recovery: c.recovery, clients: d.clients.filter((x) => x.region === r.id).length, availability: n.availability };
  });
  const plants = selectPlants(d, f);
  const regions = selectRegions(d, f);
  const matrix = trendMonths(d, w).map((m) => {
    const pr = production(d, plants, [m]);
    const n = network(d, regions, [m]);
    const c = commercial(d, regions, segs, [m]);
    return {
      month: m,
      label: monthLabel(m),
      production: pr.energy,
      productionVsTarget: pr.target ? (pr.energy / pr.target - 1) * 100 : NaN,
      lossRate: n.lossRate,
      availability: n.availability,
      recovery: c.recovery,
      revenue: (c.billed + c.services) / 1000,
    };
  });
  return { window: w, scatter, matrix };
}
