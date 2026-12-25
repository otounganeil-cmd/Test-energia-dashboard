# ENERGIA — Energy Performance Platform (Next.js)

Executive BI dashboard pour une entreprise intégrée de production, transport et distribution d'électricité.
**Toutes les données sont fictives.**

## Démarrage

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Déploiement Vercel : importer le dépôt, aucun réglage particulier (Framework : Next.js).

## Stack

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Recharts · Lucide · next/font (Archivo + IBM Plex Sans).

## Structure

```
src/
  app/                    Routes (App Router)
    layout.tsx            Polices, providers, cadre de l'application
    page.tsx              Vue exécutive  (/)
    production/ transport/ distribution/ commercial/ maintenance/ hse/ analyses/ parametres/
    api/dataset/route.ts  Endpoint serveur du jeu de données
    globals.css           Jetons de couleur (clair/sombre), composants CSS, impression
  components/
    Providers.tsx         Données + filtres + export
    layout/               AppShell, Sidebar (rétractable / menu mobile), Header, Logo
    ui/                   KpiCard, ChartCard, DataTable, AlertCard, StatusBadge, FilterBar,
                          PerformanceIndicator, SectionHeader, Donut, Sparkline, Segmented,
                          ExportModal, états skeleton / empty / error
  views/                  Contenu de chaque page (composants client)
  context/                Filtres globaux (persistés), registre d'export
  data/                   Référentiel, générateur fictif, DataRepository (mock / API / Supabase)
  lib/                    metrics.ts (calculs purs), period.ts, format.ts, export.ts, theme.ts
  hooks/                  useView (dataset + filtres → vue), useChartTheme
supabase/schema.sql       Schéma pour brancher des données réelles
```

## Source de données

`NEXT_PUBLIC_DATA_SOURCE` (voir `.env.example`) :

- `mock` (défaut) : données générées dans le navigateur, sans serveur.
- `api` : données servies par `/api/dataset`. Remplacez le générateur dans
  `src/app/api/dataset/route.ts` par vos requêtes (Supabase, ERP, entrepôt de données)
  en renvoyant le type `Dataset` (`src/types/index.ts`). Aucun composant n'est à modifier.

## Rendu serveur

Les pages sont pré-rendues ; les préférences navigateur (filtres, thème, barre latérale repliée)
sont restaurées après le montage pour éviter tout écart d'hydratation.
