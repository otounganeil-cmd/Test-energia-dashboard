import { BarChart3, Building2, Cable, HardHat, Home, Settings, Wallet, Wrench, Zap, type LucideIcon } from 'lucide-react';

export interface RouteDef {
  path: string;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  group?: 'main' | 'tools';
}

export const ROUTES: RouteDef[] = [
  { path: '/', label: 'Vue exécutive', title: 'Vue exécutive', subtitle: 'Suivi consolidé de la performance énergétique', icon: Home },
  { path: '/production', label: 'Production', title: 'Production énergétique', subtitle: 'Parc de production, disponibilité et courbe de charge', icon: Zap },
  { path: '/transport', label: 'Transport', title: 'Transport d’énergie', subtitle: 'Réseau haute tension, pertes et incidents', icon: Cable },
  { path: '/distribution', label: 'Distribution', title: 'Distribution', subtitle: 'Énergie livrée, qualité de service et incidents clients', icon: Building2 },
  { path: '/commercial', label: 'Commercial', title: 'Performance commerciale', subtitle: 'Chiffre d’affaires, facturation et recouvrement', icon: Wallet },
  { path: '/maintenance', label: 'Maintenance', title: 'Maintenance & fiabilité', subtitle: 'Interventions, fiabilité des équipements et backlog', icon: Wrench },
  { path: '/hse', label: 'HSE', title: 'Santé, Sécurité & Environnement', subtitle: 'Accidentologie, taux de fréquence et conformité', icon: HardHat },
  { path: '/analyses', label: 'Analyses', title: 'Analyses', subtitle: 'Croisements multi-métiers et matrice mensuelle', icon: BarChart3, group: 'tools' },
  { path: '/parametres', label: 'Paramètres', title: 'Paramètres', subtitle: 'Affichage, source de données et objectifs', icon: Settings, group: 'tools' },
];
