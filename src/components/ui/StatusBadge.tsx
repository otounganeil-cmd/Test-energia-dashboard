import type { Severity, Status } from '@/types';

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral' | 'excellent';

const TONE_CLASS: Record<Tone, string> = {
  excellent: 'bg-good/15 text-good ring-good/25',
  good: 'bg-good/10 text-good ring-good/20',
  warn: 'bg-warn/15 text-warn ring-warn/25',
  bad: 'bg-bad/10 text-bad ring-bad/25',
  info: 'bg-accent/10 text-accent ring-accent/20',
  neutral: 'bg-muted/10 text-muted ring-muted/20',
};

export const STATUS_TONE: Record<Status, Tone> = { Excellent: 'excellent', Conforme: 'good', Attention: 'warn', Critique: 'bad' };
export const SEVERITY_TONE: Record<Severity, Tone> = { critical: 'bad', warning: 'warn', info: 'info', success: 'good' };

/** Maps any operational label used across modules to a tone. */
export function toneFor(label: string): Tone {
  const map: Record<string, Tone> = {
    Excellent: 'excellent', Conforme: 'good', Attention: 'warn', Critique: 'bad',
    Résolu: 'good', 'En cours': 'info', 'Sous analyse': 'warn',
    Rétabli: 'good', 'Rétabli partiellement': 'warn',
    Clôturée: 'good', Clôturé: 'good', Planifiée: 'neutral', 'En attente pièces': 'warn', 'Action en cours': 'info', Analyse: 'warn',
    'À jour': 'good', 'Retard < 30 j': 'warn', 'Retard > 60 j': 'bad', Contentieux: 'bad',
    Opérationnel: 'good', 'Sous surveillance': 'warn', Dégradé: 'bad', 'En intervention': 'info',
    Élevée: 'warn', Moyenne: 'neutral', Faible: 'neutral', Modérée: 'warn', Grave: 'bad',
    Préventive: 'info', Corrective: 'warn',
  };
  return map[label] ?? 'neutral';
}

export function StatusBadge({ label, tone, dot = true }: { label: string; tone?: Tone; dot?: boolean }) {
  const t = tone ?? toneFor(label);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${TONE_CLASS[t]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {label}
    </span>
  );
}
