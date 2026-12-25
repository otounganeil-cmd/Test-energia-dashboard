'use client';

import { useState } from 'react';
import { Database, Monitor, Moon, RotateCcw, Sun, TriangleAlert } from 'lucide-react';
import { useData } from '@/data/DataProvider';
import { useFilters } from '@/context/FilterContext';
import { getThemePref, setThemePref, type ThemePref } from '@/lib/theme';
import { TARGETS } from '@/data/reference';
import { num } from '@/lib/format';

const THEMES: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'Système', icon: Monitor },
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
];

const TARGET_ROWS: [string, string][] = [
  ['Production (12 mois)', `${num(TARGETS.production)} GWh`],
  ['Taux de pertes distribution', `${TARGETS.lossRate} %`],
  ['Pertes transport', `${TARGETS.transportLossRate} %`],
  ['Disponibilité réseau', `${TARGETS.networkAvailability} %`],
  ['Disponibilité des centrales', `${TARGETS.plantAvailability} %`],
  ['Taux de recouvrement', `${TARGETS.recovery} %`],
  ['SAIDI annuel', `${TARGETS.saidiPerYear} h/client`],
  ['SAIFI annuel', `${TARGETS.saifiPerYear} coupures/client`],
  ['Taux de maintenance préventive', `${TARGETS.preventiveRate} %`],
  ['Conformité HSE', `${TARGETS.hseCompliance} %`],
];

export default function SettingsPage() {
  const [theme, setTheme] = useState<ThemePref>(getThemePref);
  const { source, data, simulateErrors, setSimulateErrors, refresh } = useData();
  const { reset } = useFilters();

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className="card p-5 animate-rise">
        <h3 className="font-display text-[15px] font-semibold">Affichage</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">Thème de l’interface pour ce navigateur</p>
        <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Thème">
          {THEMES.map((t) => (
            <button
              key={t.value}
              role="radio"
              aria-checked={theme === t.value}
              onClick={() => {
                setTheme(t.value);
                setThemePref(t.value);
              }}
              className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${theme === t.value ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink'}`}
            >
              <t.icon size={18} />
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn mt-5" onClick={reset}>
          <RotateCcw size={14} /> Réinitialiser tous les filtres
        </button>
      </section>

      <section className="card p-5 animate-rise">
        <h3 className="font-display text-[15px] font-semibold">Source de données</h3>
        <div className="mt-3 flex items-start gap-3 rounded-lg bg-surface-2 p-3">
          <Database size={18} className="mt-0.5 text-accent" />
          <div className="text-[13px]">
            <div className="font-medium text-ink">{source}</div>
            {data && (
              <div className="mt-1 text-muted tnum">
                {data.regions.length} régions · {data.plants.length} centrales · {data.equipment.length} équipements · {num(data.clients.length)} clients simulés · {data.months.length} mois d’historique · {num(data.days.length)} jours ·{' '}
                {num(data.networkIncidents.length + data.customerIncidents.length)} incidents · {num(data.interventions.length)} interventions · {data.hseEvents.length} événements HSE
              </div>
            )}
          </div>
        </div>
        <p className="mt-3 text-[12.5px] text-muted">
          La couche d’accès aux données passe par l’interface <code className="rounded bg-surface-2 px-1">DataRepository</code>. Remplacez le générateur fictif par l’adaptateur Supabase fourni pour brancher des données réelles.
        </p>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line p-3">
          <span className="flex items-center gap-2 text-[13px]">
            <TriangleAlert size={16} className="text-warn" />
            Simuler une panne de la source de données
          </span>
          <input id="simulate-error" type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={simulateErrors} onChange={(e) => setSimulateErrors(e.target.checked)} />
        </label>
        <button className="btn mt-3" onClick={refresh}>Recharger les données</button>
      </section>

      <section className="card p-5 xl:col-span-2 animate-rise">
        <h3 className="font-display text-[15px] font-semibold">Objectifs de performance</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">Référentiel utilisé pour les écarts, statuts et alertes (fichier <code className="rounded bg-surface-2 px-1">src/data/reference.ts</code>)</p>
        <dl className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {TARGET_ROWS.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between border-b border-line py-2.5 text-[13px]">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold text-ink tnum">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
