import type {
  Client, CommercialMonth, CustomerIncident, Dataset, HseEvent, Intervention, KeyAccount,
  NetworkIncident, PlantMonth, RegionId, RegionMonth, Segment,
} from '@/types';
import { createRng } from './rng';
import {
  CALIBRATION, EQUIPMENT, HSE_OWNERS, LOCATIONS, PLANTS, REGIONS, SEGMENTS, TARIFF,
} from './reference';

// ---------------------------------------------------------------------------
// Fictional dataset generator.
// 24 months of history (Oct 2024 → Sep 2026) so every 12-month view has a
// comparable previous period. The default view is calibrated on CALIBRATION.
// ---------------------------------------------------------------------------

export const TODAY = '2026-09-24';
const HISTORY_MONTHS = 24;
const START = { y: 2024, m: 9 }; // October 2024 (0-based month)

const pad = (n: number) => String(n).padStart(2, '0');
export const monthKey = (y: number, m0: number) => `${y}-${pad(m0 + 1)}`;
export const daysInMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

const REGION_IDS: RegionId[] = REGIONS.map((r) => r.id);

// Seasonality by calendar month (Jan..Dec)
const HYDRO_SEASON = [1.02, 0.96, 1.08, 1.16, 1.12, 0.9, 0.76, 0.72, 0.84, 1.1, 1.18, 1.1];
const THERMAL_SEASON = [0.98, 1.0, 0.95, 0.9, 0.92, 1.04, 1.12, 1.15, 1.08, 0.94, 0.92, 0.97];
const SOLAR_SEASON = [0.94, 0.98, 1.0, 0.97, 0.95, 0.92, 0.94, 1.0, 1.04, 1.06, 1.02, 0.97];
const DEMAND_SEASON = [0.99, 0.95, 1.02, 1.03, 1.02, 0.97, 0.96, 0.97, 0.99, 1.02, 1.03, 1.05];

const BASE_CF: Record<string, number> = {
  'hydro-alpha': 0.45, 'hydro-beta': 0.36, 'hydro-gamma': 0.42, 'gaz-1': 0.5, 'gaz-2': 0.46,
  'fioul-nord': 0.5, solaire: 0.22, 'biomasse-est': 0.55,
};
const BASE_AVAIL: Record<string, number> = {
  'hydro-alpha': 96.8, 'hydro-beta': 91, 'hydro-gamma': 95.4, 'gaz-1': 94.2, 'gaz-2': 92.8,
  'fioul-nord': 89.5, solaire: 98.6, 'biomasse-est': 93.1,
};

const REGION_DEMAND_SHARE: Record<RegionId, number> = { littorale: 0.34, centre: 0.3, sud: 0.14, est: 0.12, nord: 0.1 };
const REGION_LOSS: Record<RegionId, number> = { littorale: 13.2, centre: 13.0, sud: 16.4, est: 17.4, nord: 19.0 };
const REGION_TRANSPORT_LOSS: Record<RegionId, number> = { littorale: 5.4, centre: 6.2, sud: 7.6, est: 8.4, nord: 9.8 };
const REGION_AVAIL: Record<RegionId, number> = { littorale: 98.3, centre: 97.2, sud: 96.9, est: 96.2, nord: 94.6 };
const REGION_RECOVERY: Record<RegionId, number> = { littorale: 94.5, centre: 92.1, sud: 89.6, est: 88.2, nord: 84.1 };
const REGION_STAFF: Record<RegionId, number> = { centre: 520, littorale: 610, nord: 260, sud: 250, est: 210 };
const REGION_CLIENT_SHARE: Record<RegionId, number> = { littorale: 0.35, centre: 0.3, sud: 0.13, est: 0.12, nord: 0.1 };

const SEGMENT_SHARE: Record<Segment, number> = {
  'Résidentiel': 0.38, PME: 0.16, 'Grandes entreprises': 0.18, Administrations: 0.1, 'Industriels': 0.18,
};
const SEGMENT_RECOVERY_OFFSET: Record<Segment, number> = {
  'Résidentiel': 0, PME: -6.5, 'Grandes entreprises': 3, Administrations: -3.5, 'Industriels': 4,
};
const SEGMENT_CLIENTS: Record<Segment, number> = {
  'Résidentiel': 45_800, PME: 4_900, 'Grandes entreprises': 380, Administrations: 1_050, 'Industriels': 270,
};

/** Shift values so their weighted mean over the selection hits `target`. */
function calibrateMean<T>(rows: T[], get: (r: T) => number, set: (r: T, v: number) => void, weight: (r: T) => number, target: number, max = 99.8) {
  const wSum = rows.reduce((s, r) => s + weight(r), 0);
  const mean = rows.reduce((s, r) => s + get(r) * weight(r), 0) / wSum;
  const delta = target - mean;
  rows.forEach((r) => set(r, Math.min(max, get(r) + delta)));
}
/** Scale values so their sum over the selection hits `target`. */
function calibrateSum<T>(rows: T[], get: (r: T) => number, set: (r: T, v: number) => void, target: number) {
  const sum = rows.reduce((s, r) => s + get(r), 0);
  const k = target / sum;
  rows.forEach((r) => set(r, get(r) * k));
}

export function generateDataset(seed = 20260924): Dataset {
  const rng = createRng(seed);

  // ---- Calendar ---------------------------------------------------------
  const months: string[] = [];
  for (let i = 0; i < HISTORY_MONTHS; i++) {
    const d = new Date(START.y, START.m + i, 1);
    months.push(monthKey(d.getFullYear(), d.getMonth()));
  }
  const prevWindow = new Set(months.slice(0, 12));
  const currWindow = new Set(months.slice(12));
  const calMonth = (key: string) => Number(key.slice(5, 7)) - 1;
  const monthIndex = (key: string) => months.indexOf(key);

  const days: string[] = [];
  months.forEach((mk) => {
    for (let d = 1; d <= daysInMonth(mk); d++) days.push(`${mk}-${pad(d)}`);
  });
  const dateIn = (mk: string, maxDay?: number) => {
    const last = mk === TODAY.slice(0, 7) ? Number(TODAY.slice(8)) : daysInMonth(mk);
    return `${mk}-${pad(rng.int(1, Math.min(last, maxDay ?? last)))}`;
  };

  // ---- Production -------------------------------------------------------
  const plantMonths: PlantMonth[] = [];
  PLANTS.forEach((p) => {
    months.forEach((mk, i) => {
      const c = calMonth(mk);
      const season = p.tech === 'Hydro' ? HYDRO_SEASON[c] : p.tech === 'Solaire' ? SOLAR_SEASON[c] : THERMAL_SEASON[c];
      let availability = rng.jitter(BASE_AVAIL[p.id], 0.012);
      if (p.id === 'hydro-beta') {
        // Degradation on turbine T2 in recent months
        const recent = [90.6, 87.4, 85.1, 82.0];
        if (i >= HISTORY_MONTHS - 4) availability = recent[i - (HISTORY_MONTHS - 4)];
      }
      availability = Math.min(99.6, availability);
      const hours = daysInMonth(mk) * 24;
      const energy = p.capacityMw * hours * BASE_CF[p.id] * season * (availability / BASE_AVAIL[p.id]) * rng.jitter(1, 0.035) / 1000;
      plantMonths.push({ plantId: p.id, month: mk, energyGwh: energy, targetGwh: 0, availability });
    });
  });

  // Calibrate energy per technology share and per window
  (['previous', 'current'] as const).forEach((w) => {
    const win = w === 'current' ? currWindow : prevWindow;
    const total = CALIBRATION.productionGwh[w];
    (Object.keys(CALIBRATION.techShare) as (keyof typeof CALIBRATION.techShare)[]).forEach((tech) => {
      const drift = w === 'previous' ? (tech === 'Solaire' ? -0.006 : tech === 'Fioul' ? 0.008 : tech === 'Hydro' ? -0.002 : 0) : 0;
      const rows = plantMonths.filter((r) => win.has(r.month) && PLANTS.find((p) => p.id === r.plantId)!.tech === tech);
      calibrateSum(rows, (r) => r.energyGwh, (r, v) => (r.energyGwh = v), total * (CALIBRATION.techShare[tech] + drift));
    });
  });

  // Targets: each plant beats its target by ~2.7% on average; solar beats last month's by 8%
  const lastMonth = months[months.length - 1];
  const plantBias: Record<string, number> = {
    'hydro-alpha': 0.045, 'hydro-beta': -0.07, 'hydro-gamma': 0.03, 'gaz-1': 0.05, 'gaz-2': 0.04,
    'fioul-nord': 0.035, solaire: 0.06, 'biomasse-est': 0.01,
  };
  plantMonths.forEach((r) => {
    r.targetGwh = r.energyGwh / (1 + plantBias[r.plantId] + rng.normal() * 0.02);
  });
  const solarLast = plantMonths.find((r) => r.plantId === 'solaire' && r.month === lastMonth)!;
  solarLast.targetGwh = solarLast.energyGwh / 1.08;
  (['previous', 'current'] as const).forEach((w) => {
    const win = w === 'current' ? currWindow : prevWindow;
    const rows = plantMonths.filter((r) => win.has(r.month) && r !== solarLast);
    const fixed = w === 'current' ? solarLast.targetGwh : 0;
    calibrateSum(rows, (r) => r.targetGwh, (r, v) => (r.targetGwh = v), CALIBRATION.productionTargetGwh[w] - fixed);
  });

  // Daily production (MWh), consistent with monthly totals
  const plantDaily: Record<string, number[]> = {};
  PLANTS.forEach((p) => {
    const series: number[] = [];
    months.forEach((mk) => {
      const pm = plantMonths.find((r) => r.plantId === p.id && r.month === mk)!;
      const n = daysInMonth(mk);
      const noise = p.tech === 'Solaire' ? 0.16 : p.tech === 'Hydro' ? 0.06 : 0.1;
      const w = Array.from({ length: n }, (_, d) => Math.max(0.2, 1 + rng.normal() * noise + (p.tech === 'Hydro' ? (d / n - 0.5) * 0.08 : 0)));
      const sw = w.reduce((a, b) => a + b, 0);
      w.forEach((x) => series.push((x / sw) * pm.energyGwh * 1000));
    });
    plantDaily[p.id] = series;
  });

  // ---- Network (transport + distribution) --------------------------------
  const producedByMonth = months.map((mk) => plantMonths.filter((r) => r.month === mk).reduce((s, r) => s + r.energyGwh, 0));
  const transportedTotal = months.map((_, i) => producedByMonth[i] * rng.jitter(i < 12 ? 0.9415 : 0.9011, 0.006));
  (['previous', 'current'] as const).forEach((w) => {
    const idx = months.map((m, i) => ((w === 'current' ? currWindow : prevWindow).has(m) ? i : -1)).filter((i) => i >= 0);
    const sum = idx.reduce((s, i) => s + transportedTotal[i], 0);
    idx.forEach((i) => (transportedTotal[i] *= CALIBRATION.transportedGwh[w] / sum));
  });

  const regionMonths: RegionMonth[] = [];
  months.forEach((mk, i) => {
    const raw = REGION_IDS.map((r) => REGION_DEMAND_SHARE[r] * rng.jitter(1, 0.025) * DEMAND_SEASON[calMonth(mk)]);
    const sr = raw.reduce((a, b) => a + b, 0);
    const progress = i / (HISTORY_MONTHS - 1); // 0 → 1 over history
    REGION_IDS.forEach((r, k) => {
      const transported = (raw[k] / sr) * transportedTotal[i];
      const tl = rng.jitter(REGION_TRANSPORT_LOSS[r] * (i < 12 ? 0.78 : 1), 0.05);
      let loss = REGION_LOSS[r] + 1.3 - progress * 1.6 + rng.normal() * 0.35;
      if (r === 'nord' && i >= HISTORY_MONTHS - 3) loss += 0.6 + (i - (HISTORY_MONTHS - 3)) * 0.2;
      const avail = REGION_AVAIL[r] - (i < 12 ? 0.8 : 0) + rng.normal() * 0.3;
      regionMonths.push({
        regionId: r,
        month: mk,
        transportedGwh: transported,
        injectedGwh: transported / (1 - tl / 100),
        distributedGwh: 0,
        lossRate: loss,
        networkAvailability: avail,
        hseCompliance: Math.min(99, rng.jitter(r === 'nord' ? 89.5 : r === 'est' ? 91 : 94.2, 0.012) + progress * 1.5),
        hoursWorked: REGION_STAFF[r] * rng.jitter(150, 0.02),
      });
    });
  });
  (['previous', 'current'] as const).forEach((w) => {
    const rows = regionMonths.filter((r) => (w === 'current' ? currWindow : prevWindow).has(r.month));
    calibrateMean(rows, (r) => r.lossRate, (r, v) => (r.lossRate = v), (r) => r.transportedGwh, CALIBRATION.lossRate[w], 40);
    calibrateMean(rows, (r) => r.networkAvailability, (r, v) => (r.networkAvailability = v), (r) => r.transportedGwh, CALIBRATION.networkAvailability[w]);
  });
  regionMonths.forEach((r) => (r.distributedGwh = r.transportedGwh * (1 - r.lossRate / 100)));

  // Daily network availability around the monthly value
  const availabilityDaily = {} as Record<RegionId, number[]>;
  REGION_IDS.forEach((r) => {
    const series: number[] = [];
    months.forEach((mk) => {
      const rm = regionMonths.find((x) => x.regionId === r && x.month === mk)!;
      const n = daysInMonth(mk);
      const deficit = 100 - rm.networkAvailability;
      const w = Array.from({ length: n }, () => Math.max(0.05, rng.exp(1)));
      const sw = w.reduce((a, b) => a + b, 0);
      w.forEach((x) => series.push(Math.max(80, 100 - (deficit * x * n) / sw)));
    });
    availabilityDaily[r] = series;
  });

  // ---- Commercial --------------------------------------------------------
  const commercialMonths: CommercialMonth[] = [];
  regionMonths.forEach((rm) => {
    const i = monthIndex(rm.month);
    const tweak: Partial<Record<Segment, number>> =
      rm.regionId === 'nord' ? { 'Résidentiel': 1.25, 'Industriels': 0.6 } :
      rm.regionId === 'littorale' ? { 'Industriels': 1.3, 'Résidentiel': 0.88 } : {};
    const shares = SEGMENTS.map((s) => SEGMENT_SHARE[s] * (tweak[s] ?? 1) * rng.jitter(1, 0.02));
    const ss = shares.reduce((a, b) => a + b, 0);
    SEGMENTS.forEach((s, k) => {
      const energy = (shares[k] / ss) * rm.distributedGwh;
      const billed = energy * TARIFF[s];
      const rate = REGION_RECOVERY[rm.regionId] + SEGMENT_RECOVERY_OFFSET[s] - (i < 12 ? 2.4 : 0) + (i / 23) * 0.8 + rng.normal() * 0.8;
      commercialMonths.push({
        regionId: rm.regionId, segment: s, month: rm.month, energyGwh: energy, billedM: billed,
        collectedM: rate, // temporarily the rate, converted below
        servicesM: billed * rng.jitter(0.018, 0.1),
      });
    });
  });
  (['previous', 'current'] as const).forEach((w) => {
    const rows = commercialMonths.filter((r) => (w === 'current' ? currWindow : prevWindow).has(r.month));
    calibrateMean(rows, (r) => r.collectedM, (r, v) => (r.collectedM = v), (r) => r.billedM, CALIBRATION.recovery[w], 99.5);
  });
  commercialMonths.forEach((r) => (r.collectedM = (r.billedM * r.collectedM) / 100));

  // ---- Clients (≈52 400 simulated records) --------------------------------
  const clients: Client[] = [];
  let cid = 100000;
  const currMonths = months.slice(12);
  SEGMENTS.forEach((s) => {
    REGION_IDS.forEach((r) => {
      const count = Math.round(SEGMENT_CLIENTS[s] * REGION_CLIENT_SHARE[r] * (s === 'Industriels' && r === 'littorale' ? 1.25 : 1));
      const energy12 = commercialMonths
        .filter((c) => c.regionId === r && c.segment === s && currWindow.has(c.month))
        .reduce((a, c) => a + c.energyGwh, 0);
      const weights = Array.from({ length: count }, () => rng.logNormal(0, s === 'Résidentiel' ? 0.6 : 0.9));
      const sw = weights.reduce((a, b) => a + b, 0);
      weights.forEach((w) => {
        const isNew = rng.next() < 0.052;
        clients.push({
          id: cid++,
          region: r,
          segment: s,
          joinMonth: isNew ? months[Math.min(23, Math.floor(rng.next() ** 0.85 * 24))] : null,
          consumptionMwh: ((w / sw) * energy12 * 1000),
        });
      });
    });
  });
  void currMonths;

  // ---- Key accounts ------------------------------------------------------
  const accounts: [string, string, Segment, RegionId][] = [
    ['Orélia Ciment', 'Cimenterie', 'Industriels', 'littorale'],
    ['Kalawa Brasseries', 'Agroalimentaire', 'Industriels', 'centre'],
    ['Mavéla Mines', 'Mines', 'Industriels', 'est'],
    ['Nzeli Agro-Industries', 'Agro-industrie', 'Industriels', 'sud'],
    ['Port Autonome du Littoral', 'Logistique portuaire', 'Grandes entreprises', 'littorale'],
    ['Boréal Data Center', 'Numérique', 'Grandes entreprises', 'centre'],
    ['Tsanga Textiles', 'Textile', 'Industriels', 'littorale'],
    ['Ivéra Télécom', 'Télécommunications', 'Grandes entreprises', 'centre'],
    ['Mayombé Bois', 'Transformation du bois', 'Industriels', 'sud'],
    ['Sakéla Plastiques', 'Plasturgie', 'Industriels', 'littorale'],
    ['Coralis Hôtels', 'Hôtellerie', 'Grandes entreprises', 'littorale'],
    ['Centre Hospitalier Régional Nord', 'Santé', 'Administrations', 'nord'],
    ['Université Centrale', 'Enseignement', 'Administrations', 'centre'],
    ['Aciéries de la Savane', 'Métallurgie', 'Industriels', 'nord'],
    ['Minoterie Vashéa', 'Agroalimentaire', 'Industriels', 'littorale'],
    ['Régie des Eaux Urbaines', 'Eau & assainissement', 'Administrations', 'centre'],
    ['Lumina Retail', 'Grande distribution', 'Grandes entreprises', 'littorale'],
    ['Okandé Logistique', 'Transport', 'Grandes entreprises', 'sud'],
    ['Sucrerie des Collines', 'Agroalimentaire', 'Industriels', 'est'],
    ['Aéroport de la Capitale', 'Aéroportuaire', 'Grandes entreprises', 'centre'],
    ['Pharmalis Afrique', 'Pharmaceutique', 'Grandes entreprises', 'littorale'],
    ['Hôtel de Région Est', 'Collectivité', 'Administrations', 'est'],
    ['Nova Emballages', 'Emballage', 'Industriels', 'centre'],
    ['Société des Huiles Palmera', 'Agro-industrie', 'Industriels', 'sud'],
  ];
  const statuses: KeyAccount['paymentStatus'][] = ['À jour', 'À jour', 'À jour', 'Retard < 30 j', 'À jour', 'Retard > 60 j', 'À jour', 'Contentieux'];
  const keyAccounts: KeyAccount[] = accounts.map(([name, sector, segment, region], k) => {
    const consumption = rng.range(4, 26) * (segment === 'Industriels' ? 1.35 : segment === 'Administrations' ? 0.6 : 1);
    return {
      id: `KA-${pad(k + 1)}`, name, sector, segment, region,
      consumptionGwh: consumption,
      revenueM: consumption * TARIFF[segment] * rng.jitter(1, 0.03),
      paymentStatus: segment === 'Administrations' && rng.next() < 0.6 ? 'Retard > 60 j' : rng.pick(statuses),
    };
  }).sort((a, b) => b.consumptionGwh - a.consumptionGwh);

  // ---- Network incidents (production + transport) -------------------------
  const networkIncidents: NetworkIncident[] = [];
  const prodTypes = ['Déclenchement groupe', 'Vibration excessive', 'Défaut excitation', 'Perte auxiliaires', 'Défaut refroidissement', 'Défaut régulation'];
  const trTypes = ['Déclenchement ligne', 'Défaut d’isolement', 'Surcharge', 'Foudre', 'Défaillance protection', 'Chute de conducteur', 'Échauffement connexion'];
  let nid = 1;
  months.forEach((mk, i) => {
    EQUIPMENT.filter((e) => e.domain !== 'Distribution').forEach((e) => {
      let lambda = e.domain === 'Production' ? 0.42 : 0.3;
      if (e.criticality === 'Critique') lambda *= 1.3;
      if (e.region === 'nord') lambda *= 1.5;
      if (e.id === 'EQ-01' && i >= HISTORY_MONTHS - 5) lambda = 2.2;
      if (i >= 12) lambda *= 0.92;
      const n = rng.poisson(lambda);
      for (let k = 0; k < n; k++) {
        const date = dateIn(mk);
        const ageDays = (Date.parse(TODAY) - Date.parse(date)) / 86_400_000;
        const cap = e.plantId ? PLANTS.find((p) => p.id === e.plantId)!.capacityMw : 0;
        networkIncidents.push({
          id: `INC-${String(nid++).padStart(4, '0')}`,
          date,
          domain: e.domain as 'Production' | 'Transport',
          region: e.region,
          equipmentId: e.id,
          type: e.domain === 'Production' ? rng.pick(prodTypes) : rng.pick(trTypes),
          durationMin: Math.round(rng.exp(e.domain === 'Production' ? 260 : 140) + 15),
          impactMw: Math.round(e.domain === 'Production' ? rng.range(0.2, 0.7) * cap : rng.range(4, e.criticality === 'Critique' ? 65 : 30)),
          status: ageDays < 4 ? 'En cours' : ageDays < 12 ? rng.pick(['Sous analyse', 'Résolu'] as const) : 'Résolu',
        });
      }
    });
  });
  networkIncidents.sort((a, b) => b.date.localeCompare(a.date));

  // ---- Customer (distribution) incidents ---------------------------------
  const causes = ['Défaut câble souterrain', 'Végétation', 'Surcharge transformateur', 'Intempéries', 'Vandalisme', 'Coupure programmée', 'Défaut disjoncteur HTA', 'Accident tiers'];
  const regionLambda: Record<RegionId, number> = { centre: 4.6, littorale: 5.0, nord: 4.4, sud: 3.2, est: 3.2 };
  const customerIncidents: CustomerIncident[] = [];
  let cin = 1;
  const clientsByRegion = REGION_IDS.reduce((acc, r) => ({ ...acc, [r]: clients.filter((c) => c.region === r).length }), {} as Record<RegionId, number>);
  months.forEach((mk, i) => {
    REGION_IDS.forEach((r) => {
      const n = rng.poisson(regionLambda[r] * (i < 12 ? 1.28 : 1));
      for (let k = 0; k < n; k++) {
        const date = dateIn(mk);
        const ageDays = (Date.parse(TODAY) - Date.parse(date)) / 86_400_000;
        const clientsAffected = Math.round(Math.min(clientsByRegion[r] * 0.5, rng.logNormal(Math.log(clientsByRegion[r] * 0.13), 0.7)));
        customerIncidents.push({
          id: `CI-${String(cin++).padStart(4, '0')}`,
          date,
          region: r,
          location: rng.pick(LOCATIONS[r]),
          cause: rng.pick(causes),
          clientsAffected,
          durationH: Math.round((rng.exp(r === 'nord' ? 2.6 : r === 'est' ? 2.15 : 1.6) + 0.2) * 10) / 10,
          status: ageDays < 2 ? 'En cours' : ageDays < 6 && rng.next() < 0.4 ? 'Rétabli partiellement' : 'Rétabli',
        });
      }
    });
  });
  customerIncidents.sort((a, b) => b.date.localeCompare(a.date));

  // ---- Maintenance interventions -----------------------------------------
  const interventions: Intervention[] = [];
  let iid = 1;
  const reliability: Record<string, number> = { 'EQ-01': 2.2, 'EQ-13': 1.7, 'EQ-14': 1.6, 'EQ-18': 1.5, 'EQ-06': 1.4, 'EQ-20': 1.3 };
  const mttrBase: Record<string, number> = { Production: 11, Transport: 7, Distribution: 4 };
  months.forEach((mk, i) => {
    EQUIPMENT.forEach((e) => {
      const nPrev = rng.poisson(e.criticality === 'Critique' ? 1.05 : e.criticality === 'Élevée' ? 0.8 : 0.55);
      const nCorr = rng.poisson((e.criticality === 'Critique' ? 0.55 : 0.4) * (reliability[e.id] ?? 1) * (i < 12 ? 1.12 : 1) * (e.id === 'EQ-01' && i >= HISTORY_MONTHS - 5 ? 2 : 1));
      const recent = i === HISTORY_MONTHS - 1;
      for (let k = 0; k < nPrev + nCorr; k++) {
        const type: Intervention['type'] = k < nPrev ? 'Préventive' : 'Corrective';
        const date = dateIn(mk);
        const ageDays = (Date.parse(TODAY) - Date.parse(date)) / 86_400_000;
        let status: Intervention['status'] = 'Clôturée';
        if (recent || ageDays < 40) {
          const u = rng.next();
          status = ageDays < 10 ? (u < 0.45 ? 'En cours' : u < 0.7 ? 'En attente pièces' : 'Clôturée') : u < 0.18 ? 'En attente pièces' : 'Clôturée';
        }
        interventions.push({
          id: `OT-${String(iid++).padStart(5, '0')}`,
          date,
          equipmentId: e.id,
          type,
          durationH: Math.round((type === 'Préventive' ? rng.range(3, 10) : rng.exp(mttrBase[e.domain] * (reliability[e.id] ? 1.35 : 1)) + 1) * 10) / 10,
          status,
        });
      }
    });
  });
  // Planned preventive maintenance (next occurrences, after today)
  EQUIPMENT.forEach((e) => {
    const inDays = rng.int(3, e.criticality === 'Critique' ? 30 : 75);
    const d = new Date(Date.parse(TODAY) + inDays * 86_400_000);
    interventions.push({
      id: `OT-${String(iid++).padStart(5, '0')}`,
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      equipmentId: e.id, type: 'Préventive', durationH: Math.round(rng.range(4, 12)), status: 'Planifiée',
    });
  });
  interventions.sort((a, b) => b.date.localeCompare(a.date));

  // ---- HSE ---------------------------------------------------------------
  const sites: [string, RegionId][] = [
    ...PLANTS.map((p) => [p.name, p.region] as [string, RegionId]),
    ['Poste Centre-Ville', 'centre'], ['Poste Port-Est', 'littorale'], ['Poste Nord-Savane', 'nord'],
    ['Poste Sud-Rivière', 'sud'], ['Poste Est-1', 'est'], ['Agence Littorale', 'littorale'], ['Siège social', 'centre'],
    ['Chantier ligne 90 kV Savane–Plateau', 'nord'], ['Magasin central', 'centre'],
  ];
  const hseTemplates: Record<HseEvent['type'], { d: string; a: string }[]> = {
    'Accident avec arrêt': [
      { d: 'Chute de plain-pied lors d’une ronde d’exploitation', a: 'Balisage des zones glissantes et rappel port des EPI' },
      { d: 'Coupure à la main lors d’un remplacement de fusible HTA', a: 'Gants isolants de classe supérieure, révision du mode opératoire' },
      { d: 'Entorse en descendant d’un poteau BT', a: 'Formation travail en hauteur, contrôle des longes' },
      { d: 'Brûlure légère par arc électrique en cellule MT', a: 'Consignation renforcée, écran facial obligatoire' },
    ],
    'Accident sans arrêt': [
      { d: 'Projection de poussière dans l’œil en atelier', a: 'Lunettes de protection rendues obligatoires en atelier' },
      { d: 'Heurt contre un tableau électrique ouvert', a: 'Signalisation des portes ouvertes' },
      { d: 'Piqûre d’insecte lors d’un élagage', a: 'Kit de premiers secours complété' },
      { d: 'Petite coupure lors de la manutention de câbles', a: 'Gants anti-coupure distribués aux équipes' },
    ],
    'Presque-accident': [
      { d: 'Engin de chantier à proximité d’une ligne sous tension', a: 'Distance de sécurité matérialisée, briefing chantier' },
      { d: 'Échelle instable détectée avant intervention', a: 'Remplacement du matériel, contrôle mensuel des échelles' },
      { d: 'Absence de VAT constatée lors d’un contrôle', a: 'Rappel des cinq règles d’or de la consignation' },
      { d: 'Véhicule d’intervention en excès de vitesse', a: 'Sensibilisation conduite, suivi télématique' },
    ],
    'Incident environnemental': [
      { d: 'Fuite d’huile sur transformateur de poste', a: 'Pose d’un bac de rétention, analyse de l’huile' },
      { d: 'Déversement de gasoil lors d’un dépotage', a: 'Kit anti-pollution, procédure de dépotage révisée' },
      { d: 'Dépassement ponctuel des rejets thermiques', a: 'Réglage de la température de rejet' },
    ],
  };
  const hseEvents: HseEvent[] = [];
  let hid = 1;
  months.forEach((mk, i) => {
    const recentBlock = mk >= '2026-06';
    const counts: [HseEvent['type'], number][] = [
      ['Accident avec arrêt', recentBlock ? 0 : rng.poisson(i < 12 ? 0.75 : 0.5)],
      ['Accident sans arrêt', rng.poisson(i < 12 ? 1.8 : 1.4)],
      ['Presque-accident', rng.poisson(2.6)],
      ['Incident environnemental', rng.poisson(0.55)],
    ];
    counts.forEach(([type, n]) => {
      for (let k = 0; k < n; k++) {
        const [site, region] = rng.pick(sites);
        const t = rng.pick(hseTemplates[type]);
        const date = dateIn(mk);
        const ageDays = (Date.parse(TODAY) - Date.parse(date)) / 86_400_000;
        const lostDays = type === 'Accident avec arrêt' ? rng.int(2, 24) : 0;
        hseEvents.push({
          id: `HSE-${String(hid++).padStart(4, '0')}`,
          date, site, region, type,
          severity: type === 'Accident avec arrêt' ? (lostDays > 15 ? 'Grave' : 'Modérée') : type === 'Presque-accident' ? rng.pick(['Faible', 'Modérée'] as const) : type === 'Incident environnemental' ? rng.pick(['Faible', 'Modérée', 'Modérée'] as const) : 'Faible',
          lostDays,
          description: t.d,
          action: t.a,
          owner: rng.pick(HSE_OWNERS),
          status: ageDays < 20 ? rng.pick(['Analyse', 'Action en cours'] as const) : ageDays < 60 && rng.next() < 0.35 ? 'Action en cours' : 'Clôturé',
        });
      }
    });
  });
  // Last lost-time accident, anchors the "days without accident" counter
  hseEvents.push({
    id: `HSE-${String(hid++).padStart(4, '0')}`, date: '2026-05-28', site: 'Poste Nord-Savane', region: 'nord',
    type: 'Accident avec arrêt', severity: 'Modérée', lostDays: 9,
    description: 'Entorse en descendant d’un poteau BT', action: 'Formation travail en hauteur, contrôle des longes',
    owner: 'S. Nzé', status: 'Clôturé',
  });
  hseEvents.sort((a, b) => b.date.localeCompare(a.date));

  return {
    generatedAt: new Date().toISOString(),
    months, days,
    regions: REGIONS, plants: PLANTS, equipment: EQUIPMENT,
    plantMonths, plantDaily, regionMonths, availabilityDaily, commercialMonths,
    clients, keyAccounts, networkIncidents, customerIncidents, interventions, hseEvents,
  };
}
