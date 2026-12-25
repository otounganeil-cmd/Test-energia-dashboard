// Domain model for the ENERGIA performance platform.
// These types are the contract between the data layer (mock or Supabase) and the UI.

export type RegionId = 'centre' | 'littorale' | 'nord' | 'sud' | 'est';
export type Technology = 'Hydro' | 'Gaz' | 'Fioul' | 'Solaire' | 'Biomasse';
export type Segment = 'Résidentiel' | 'PME' | 'Grandes entreprises' | 'Administrations' | 'Industriels';
export type Status = 'Excellent' | 'Conforme' | 'Attention' | 'Critique';
export type Severity = 'critical' | 'warning' | 'info' | 'success';

export interface Region {
  id: RegionId;
  name: string;
  networkKm: number;
  substations: number;
  substationsAvailable: number;
  households: number;
  servedHouseholds: number;
}

export interface Plant {
  id: string;
  name: string;
  tech: Technology;
  region: RegionId;
  capacityMw: number;
  efficiency: number; // %
  commissioned: number;
}

export interface Equipment {
  id: string;
  name: string;
  site: string;
  region: RegionId;
  domain: 'Production' | 'Transport' | 'Distribution';
  kind: string;
  criticality: 'Critique' | 'Élevée' | 'Moyenne';
  plantId?: string;
}

/** Monthly production per plant. */
export interface PlantMonth {
  plantId: string;
  month: string; // YYYY-MM
  energyGwh: number;
  targetGwh: number;
  availability: number; // %
}

/** Monthly network figures per region. */
export interface RegionMonth {
  regionId: RegionId;
  month: string;
  injectedGwh: number; // energy injected into the transport network for this region
  transportedGwh: number; // energy delivered by the transport network to distribution
  distributedGwh: number; // energy delivered to end customers
  lossRate: number; // distribution losses, % of transported
  networkAvailability: number; // %
  hseCompliance: number; // %
  hoursWorked: number;
}

/** Monthly commercial figures per region × segment. */
export interface CommercialMonth {
  regionId: RegionId;
  segment: Segment;
  month: string;
  energyGwh: number;
  billedM: number; // million FCFA
  collectedM: number; // million FCFA
  servicesM: number; // connection & service fees, million FCFA
}

export interface Client {
  id: number;
  region: RegionId;
  segment: Segment;
  joinMonth: string | null; // null = before history window
  consumptionMwh: number; // last 12 months
}

export interface KeyAccount {
  id: string;
  name: string;
  sector: string;
  segment: Segment;
  region: RegionId;
  consumptionGwh: number; // last 12 months
  revenueM: number;
  paymentStatus: 'À jour' | 'Retard < 30 j' | 'Retard > 60 j' | 'Contentieux';
}

export interface NetworkIncident {
  id: string;
  date: string; // YYYY-MM-DD
  domain: 'Production' | 'Transport';
  region: RegionId;
  equipmentId: string;
  type: string;
  durationMin: number;
  impactMw: number;
  status: 'Résolu' | 'En cours' | 'Sous analyse';
}

export interface CustomerIncident {
  id: string;
  date: string;
  region: RegionId;
  location: string;
  cause: string;
  clientsAffected: number;
  durationH: number;
  status: 'Rétabli' | 'En cours' | 'Rétabli partiellement';
}

export interface Intervention {
  id: string;
  date: string;
  equipmentId: string;
  type: 'Préventive' | 'Corrective';
  durationH: number;
  status: 'Clôturée' | 'En cours' | 'Planifiée' | 'En attente pièces';
}

export interface HseEvent {
  id: string;
  date: string;
  site: string;
  region: RegionId;
  type: 'Accident avec arrêt' | 'Accident sans arrêt' | 'Presque-accident' | 'Incident environnemental';
  severity: 'Faible' | 'Modérée' | 'Grave';
  lostDays: number;
  description: string;
  action: string;
  owner: string;
  status: 'Clôturé' | 'Action en cours' | 'Analyse';
}

export interface Dataset {
  generatedAt: string;
  months: string[]; // full history, oldest first
  days: string[]; // full daily history, oldest first
  regions: Region[];
  plants: Plant[];
  equipment: Equipment[];
  plantMonths: PlantMonth[];
  plantDaily: Record<string, number[]>; // plantId -> MWh per day, aligned on `days`
  regionMonths: RegionMonth[];
  availabilityDaily: Record<RegionId, number[]>; // network availability %, aligned on `days`
  commercialMonths: CommercialMonth[];
  clients: Client[];
  keyAccounts: KeyAccount[];
  networkIncidents: NetworkIncident[];
  customerIncidents: CustomerIncident[];
  interventions: Intervention[];
  hseEvents: HseEvent[];
}

export type PeriodKey = '1M' | '3M' | '6M' | 'YTD' | '12M';

export interface Filters {
  period: PeriodKey;
  region: RegionId | 'all';
  plant: string | 'all';
  technology: Technology | 'all';
  segment: Segment | 'all';
}

export interface Alert {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  route: string;
  filters?: Partial<Filters>;
}
