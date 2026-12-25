import type { Equipment, Plant, Region, RegionId, Segment, Technology } from '@/types';

// ---------------------------------------------------------------------------
// Reference (master) data. Every name here is fictional.
// ---------------------------------------------------------------------------

export const REGIONS: Region[] = [
  { id: 'centre', name: 'Région Centre', networkKm: 640, substations: 12, substationsAvailable: 12, households: 118_000, servedHouseholds: 106_900 },
  { id: 'littorale', name: 'Région Littorale', networkKm: 520, substations: 14, substationsAvailable: 14, households: 142_000, servedHouseholds: 133_500 },
  { id: 'nord', name: 'Région Nord', networkKm: 690, substations: 7, substationsAvailable: 6, households: 61_000, servedHouseholds: 44_800 },
  { id: 'sud', name: 'Région Sud', networkKm: 560, substations: 8, substationsAvailable: 8, households: 54_000, servedHouseholds: 44_300 },
  { id: 'est', name: 'Région Est', networkKm: 430, substations: 7, substationsAvailable: 6, households: 48_000, servedHouseholds: 37_900 },
];

export const REGION_NAME: Record<RegionId, string> = Object.fromEntries(REGIONS.map((r) => [r.id, r.name])) as Record<RegionId, string>;
export const REGION_SHORT: Record<RegionId, string> = {
  centre: 'Centre', littorale: 'Littorale', nord: 'Nord', sud: 'Sud', est: 'Est',
};

export const PLANTS: Plant[] = [
  { id: 'hydro-alpha', name: 'Centrale Hydro Alpha', tech: 'Hydro', region: 'centre', capacityMw: 80, efficiency: 91.2, commissioned: 1987 },
  { id: 'hydro-beta', name: 'Centrale Hydro Beta', tech: 'Hydro', region: 'sud', capacityMw: 60, efficiency: 88.4, commissioned: 1994 },
  { id: 'hydro-gamma', name: 'Centrale Hydro Gamma', tech: 'Hydro', region: 'est', capacityMw: 28, efficiency: 89.7, commissioned: 2012 },
  { id: 'gaz-1', name: 'Centrale Gaz 1', tech: 'Gaz', region: 'littorale', capacityMw: 50, efficiency: 38.6, commissioned: 2009 },
  { id: 'gaz-2', name: 'Centrale Gaz 2', tech: 'Gaz', region: 'littorale', capacityMw: 45, efficiency: 36.9, commissioned: 2016 },
  { id: 'fioul-nord', name: 'Centrale Fioul Nord', tech: 'Fioul', region: 'nord', capacityMw: 40, efficiency: 35.1, commissioned: 2003 },
  { id: 'solaire', name: 'Centrale Solaire', tech: 'Solaire', region: 'nord', capacityMw: 40, efficiency: 19.8, commissioned: 2021 },
  { id: 'biomasse-est', name: 'Centrale Biomasse Est', tech: 'Biomasse', region: 'est', capacityMw: 8, efficiency: 27.5, commissioned: 2019 },
];

export const TECHNOLOGIES: Technology[] = ['Hydro', 'Gaz', 'Fioul', 'Solaire', 'Biomasse'];
export const TECH_LABEL: Record<Technology, string> = {
  Hydro: 'Hydroélectricité', Gaz: 'Gaz', Fioul: 'Fioul', Solaire: 'Solaire', Biomasse: 'Autres (biomasse)',
};

export const SEGMENTS: Segment[] = ['Résidentiel', 'PME', 'Grandes entreprises', 'Administrations', 'Industriels'];

/** Average tariff, FCFA per kWh (fictional). 1 GWh × tariff = million FCFA. */
export const TARIFF: Record<Segment, number> = {
  'Résidentiel': 96, PME: 122, 'Grandes entreprises': 112, Administrations: 128, 'Industriels': 86,
};

export const EQUIPMENT: Equipment[] = [
  // Production
  { id: 'EQ-01', name: 'Turbine T2', site: 'Centrale Hydro Beta', region: 'sud', domain: 'Production', kind: 'Turbine Francis', criticality: 'Critique', plantId: 'hydro-beta' },
  { id: 'EQ-02', name: 'Alternateur G1', site: 'Centrale Hydro Alpha', region: 'centre', domain: 'Production', kind: 'Alternateur', criticality: 'Critique', plantId: 'hydro-alpha' },
  { id: 'EQ-03', name: 'Vanne de tête VT-1', site: 'Centrale Hydro Gamma', region: 'est', domain: 'Production', kind: 'Vanne', criticality: 'Élevée', plantId: 'hydro-gamma' },
  { id: 'EQ-04', name: 'Turbine à gaz TG1', site: 'Centrale Gaz 1', region: 'littorale', domain: 'Production', kind: 'Turbine à gaz', criticality: 'Critique', plantId: 'gaz-1' },
  { id: 'EQ-05', name: 'Chaudière de récupération', site: 'Centrale Gaz 2', region: 'littorale', domain: 'Production', kind: 'Chaudière', criticality: 'Élevée', plantId: 'gaz-2' },
  { id: 'EQ-06', name: 'Groupe diesel D3', site: 'Centrale Fioul Nord', region: 'nord', domain: 'Production', kind: 'Groupe électrogène', criticality: 'Élevée', plantId: 'fioul-nord' },
  { id: 'EQ-07', name: 'Onduleurs bloc B', site: 'Centrale Solaire', region: 'nord', domain: 'Production', kind: 'Onduleur', criticality: 'Moyenne', plantId: 'solaire' },
  { id: 'EQ-08', name: 'Chaudière biomasse CB-1', site: 'Centrale Biomasse Est', region: 'est', domain: 'Production', kind: 'Chaudière', criticality: 'Moyenne', plantId: 'biomasse-est' },
  // Transport
  { id: 'EQ-09', name: 'Transformateur TR1 225/90 kV', site: 'Poste Centre-Ville', region: 'centre', domain: 'Transport', kind: 'Transformateur HTB', criticality: 'Critique' },
  { id: 'EQ-10', name: 'Ligne 225 kV Alpha–Capitale', site: 'Corridor Centre', region: 'centre', domain: 'Transport', kind: 'Ligne HTB', criticality: 'Critique' },
  { id: 'EQ-11', name: 'Ligne 90 kV Littorale Nord', site: 'Corridor Littorale', region: 'littorale', domain: 'Transport', kind: 'Ligne HTB', criticality: 'Élevée' },
  { id: 'EQ-12', name: 'Jeu de barres 90 kV', site: 'Poste Port-Est', region: 'littorale', domain: 'Transport', kind: 'Jeu de barres', criticality: 'Élevée' },
  { id: 'EQ-13', name: 'Disjoncteur DJ-12', site: 'Poste Nord-Savane', region: 'nord', domain: 'Transport', kind: 'Disjoncteur', criticality: 'Critique' },
  { id: 'EQ-14', name: 'Ligne 90 kV Savane–Plateau', site: 'Corridor Nord', region: 'nord', domain: 'Transport', kind: 'Ligne HTB', criticality: 'Critique' },
  { id: 'EQ-15', name: 'Transformateur TR3 90/20 kV', site: 'Poste Sud-Rivière', region: 'sud', domain: 'Transport', kind: 'Transformateur HTB', criticality: 'Élevée' },
  { id: 'EQ-16', name: 'Ligne 225 kV Beta–Sud', site: 'Corridor Sud', region: 'sud', domain: 'Transport', kind: 'Ligne HTB', criticality: 'Élevée' },
  { id: 'EQ-17', name: 'Ligne 90 kV Est–Collines', site: 'Corridor Est', region: 'est', domain: 'Transport', kind: 'Ligne HTB', criticality: 'Élevée' },
  // Distribution
  { id: 'EQ-18', name: 'Départ HTA D-14', site: 'Poste Nord-Savane', region: 'nord', domain: 'Distribution', kind: 'Départ 20 kV', criticality: 'Élevée' },
  { id: 'EQ-19', name: 'Cabine MT/BT Les Palmiers', site: 'Quartier des Palmiers', region: 'littorale', domain: 'Distribution', kind: 'Cabine MT/BT', criticality: 'Moyenne' },
  { id: 'EQ-20', name: 'Départ HTA D-07', site: 'Zone industrielle Ouest', region: 'littorale', domain: 'Distribution', kind: 'Départ 20 kV', criticality: 'Critique' },
  { id: 'EQ-21', name: 'Transformateur 630 kVA', site: 'Marché central', region: 'centre', domain: 'Distribution', kind: 'Transformateur MT/BT', criticality: 'Moyenne' },
  { id: 'EQ-22', name: 'Réseau BT Cité Est', site: 'Cité Est', region: 'est', domain: 'Distribution', kind: 'Réseau BT', criticality: 'Moyenne' },
  { id: 'EQ-23', name: 'Départ HTA D-22', site: 'Poste Sud-Rivière', region: 'sud', domain: 'Distribution', kind: 'Départ 20 kV', criticality: 'Élevée' },
  { id: 'EQ-24', name: 'Poste de répartition Est-1', site: 'Poste Est-1', region: 'est', domain: 'Distribution', kind: 'Poste de répartition', criticality: 'Élevée' },
];

export const LOCATIONS: Record<RegionId, string[]> = {
  centre: ['Quartier Administratif', 'Marché central', 'Cité Universitaire', 'Plateau Nord', 'Zone Aéroport', 'Faubourg Sud'],
  littorale: ['Quartier des Palmiers', 'Zone portuaire', 'Zone industrielle Ouest', 'Baie des Pêcheurs', 'Cité Océane', 'Boulevard Maritime'],
  nord: ['Savane-Centre', 'Plateau', 'Village Mékombo', 'Carrefour Nord', 'Quartier Minier'],
  sud: ['Rivière-Bas', 'Centre commercial Sud', 'Lagune', 'Cité Ferroviaire', 'Village Doussa'],
  est: ['Cité Est', 'Collines', 'Marché Est', 'Zone forestière', 'Quartier Gare'],
};

export const HSE_OWNERS = [
  'C. Moukagni', 'P. Essono', 'L. Batchi', 'R. Okouma', 'S. Nzé', 'J. Kombila', 'D. Mapangou', 'E. Ossa', 'F. Nguema', 'H. Boussougou',
];

/** Calibration targets: the default view (12 months, all filters) reproduces these figures exactly. */
export const CALIBRATION = {
  productionGwh: { current: 1284, previous: 1284 / 1.068 },
  productionTargetGwh: { current: 1250, previous: 1190 },
  transportedGwh: { current: 1157, previous: 1132 },
  lossRate: { current: 14.8, previous: 16.0 },
  networkAvailability: { current: 97.4, previous: 96.6 },
  recovery: { current: 91.6, previous: 89.2 },
  techShare: { Hydro: 0.46, Gaz: 0.31, Fioul: 0.14, Solaire: 0.06, Biomasse: 0.03 } as Record<Technology, number>,
};

export const TARGETS = {
  production: 1250, // GWh / 12 months
  transported: 1140,
  distributed: 975,
  lossRate: 15.5,
  networkAvailability: 96.5,
  plantAvailability: 92,
  recovery: 90,
  saidiPerYear: 20,
  saifiPerYear: 10,
  preventiveRate: 65,
  hseCompliance: 95,
  transportLossRate: 7.5,
  restoreRate: 85,
};
