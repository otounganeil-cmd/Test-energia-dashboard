import type { Dataset } from '@/types';
import { generateDataset } from './generator';

/**
 * Data access contract. The UI only talks to a `DataRepository`, so the fictional
 * generator can be swapped for a real backend (Supabase, REST API, data warehouse)
 * without touching components or metric calculations.
 */
export interface DataRepository {
  readonly name: string;
  loadDataset(): Promise<Dataset>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** In-memory fictional data with simulated network latency. */
export class MockRepository implements DataRepository {
  readonly name = 'Données fictives (générateur local)';
  private cache: Dataset | null = null;
  constructor(private options: { latencyMs?: number; failRate?: () => boolean } = {}) {}

  async loadDataset(): Promise<Dataset> {
    await wait(this.options.latencyMs ?? 650);
    if (this.options.failRate?.()) {
      throw new Error('Le service de données n’a pas répondu (délai dépassé).');
    }
    if (!this.cache) this.cache = generateDataset();
    return { ...this.cache, generatedAt: new Date().toISOString() };
  }
}

/** Reads the dataset from the Next.js API route (`/api/dataset`). */
export class HttpRepository implements DataRepository {
  readonly name = 'API Next.js (/api/dataset)';
  constructor(private url = '/api/dataset', private options: { failRate?: () => boolean } = {}) {}
  async loadDataset(): Promise<Dataset> {
    if (this.options.failRate?.()) throw new Error('Le service de données n’a pas répondu (délai dépassé).');
    const res = await fetch(this.url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Erreur ${res.status} lors du chargement des données.`);
    return res.json();
  }
}

/** Picks the data source from NEXT_PUBLIC_DATA_SOURCE ('mock' by default, or 'api'). */
export function createRepository(failRate: () => boolean): DataRepository {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === 'api' ? new HttpRepository('/api/dataset', { failRate }) : new MockRepository({ failRate });
}

/**
 * Supabase adapter (template). Create the tables from `supabase/schema.sql`,
 * install `@supabase/supabase-js`, then implement the queries below and
 * replace `new MockRepository()` in `DataProvider.tsx`.
 *
 * Each table maps 1:1 to a field of `Dataset`:
 *   regions, plants, equipment, plant_months, plant_daily, region_months,
 *   availability_daily, commercial_months, clients, key_accounts,
 *   network_incidents, customer_incidents, interventions, hse_events
 */
export class SupabaseRepository implements DataRepository {
  readonly name = 'Supabase';
  constructor(private url: string, private anonKey: string) {}
  async loadDataset(): Promise<Dataset> {
    // Example:
    // const supabase = createClient(this.url, this.anonKey);
    // const { data: plantMonths } = await supabase.from('plant_months').select('*');
    // ...map snake_case columns to the Dataset types...
    void this.url; void this.anonKey;
    throw new Error('SupabaseRepository non configuré : voir supabase/schema.sql et README.md.');
  }
}
