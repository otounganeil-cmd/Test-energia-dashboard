'use client';

import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Target } from 'lucide-react';
import { kpiDelta, kpiTone, meetsTarget, targetGap, type Kpi } from '@/lib/metrics';
import { signed, signedPt } from '@/lib/format';
import { useChartTheme } from '@/hooks/useChartTheme';
import { Sparkline } from './Sparkline';

interface Props {
  label: string;
  kpi: Kpi;
  icon: LucideIcon;
  /** Format the main value (number only; unit passed separately) */
  format: (v: number) => string;
  unit?: string;
  /** 'relative' → % change; 'points' → absolute pt change; 'absolute' → raw difference */
  deltaMode?: 'relative' | 'points' | 'absolute';
  formatTarget?: (v: number) => string;
  hint?: string;
  compareLabel?: string;
  onClick?: () => void;
  index?: number;
  showDelta?: boolean;
}

const TONE_TEXT = { good: 'text-good', bad: 'text-bad', neutral: 'text-muted' } as const;
const TONE_BG = { good: 'bg-good/10', bad: 'bg-bad/10', neutral: 'bg-muted/10' } as const;

export function KpiCard({ label, kpi, icon: Icon, format, unit, deltaMode = 'relative', formatTarget, hint, compareLabel = 'vs période préc.', onClick, index = 0, showDelta = true }: Props) {
  const theme = useChartTheme();
  const relative = deltaMode === 'relative';
  const hasPrev = showDelta && Number.isFinite(kpi.previous);
  const delta = kpiDelta(kpi, relative);
  const tone = kpiTone(kpi, relative);
  const meets = meetsTarget(kpi);
  const gap = targetGap(kpi, relative);
  const statusTone = meets === undefined ? tone : meets ? 'good' : tone === 'good' ? 'neutral' : 'bad';
  const iconTone = meets === false ? (Math.abs(gap ?? 0) > (relative ? 5 : 1.5) ? 'text-bad bg-bad/10' : 'text-warn bg-warn/15') : 'text-accent bg-accent/10';
  const sparkColor = meets === false ? theme.warn : tone === 'bad' ? theme.warn : theme.accent;
  const deltaText =
    deltaMode === 'points' ? signedPt(delta) : deltaMode === 'absolute' ? signed(delta, Number.isInteger(kpi.value) ? 0 : 1, '') : signed(delta);
  const Arrow = Math.abs(delta) < 0.05 ? ArrowRight : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      onClick={onClick}
      style={{ animationDelay: `${index * 40}ms` }}
      className={`card group relative flex min-w-0 flex-col p-4 text-left animate-rise transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift hover:border-accent/30 ${onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60' : ''}`}
      title={hint}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-h-8 min-w-0 items-center gap-2.5">
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${iconTone}`}>
            <Icon size={16} strokeWidth={2} />
          </span>
          <span className="text-[12.5px] font-medium leading-tight text-muted [overflow-wrap:anywhere]">{label}</span>
        </div>
        {meets !== undefined && (
          <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meets ? 'bg-good' : statusTone === 'bad' ? 'bg-bad' : 'bg-warn'}`} aria-label={meets ? 'Objectif atteint' : 'Objectif non atteint'} />
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink tnum">{format(kpi.value)}</span>
        {unit && <span className="text-[13px] font-medium text-muted">{unit}</span>}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
        {hasPrev && (
          <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold tnum ${TONE_TEXT[tone]} ${TONE_BG[tone]}`}>
            <Arrow size={13} strokeWidth={2.4} />
            {deltaText}
          </span>
        )}
        <span className="text-muted">{compareLabel}</span>
      </div>

      {kpi.target !== undefined && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted">
          <Target size={12} />
          <span className="tnum">
            Objectif {formatTarget ? formatTarget(kpi.target) : format(kpi.target)}
            {gap !== undefined && (
              <span className={`ml-1 font-medium ${meets ? 'text-good' : 'text-warn'}`}>
                ({relative ? signed(gap) : deltaMode === 'absolute' ? signed(gap, Number.isInteger(gap) ? 0 : 1, '') : signedPt(gap)})
              </span>
            )}
          </span>
        </div>
      )}

      {kpi.spark.length > 1 && (
        <div className="mt-auto pt-3">
          <Sparkline data={kpi.spark} color={sparkColor} />
        </div>
      )}
    </Wrapper>
  );
}
