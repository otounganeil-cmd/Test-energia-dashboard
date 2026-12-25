import { signed, signedPt } from '@/lib/format';

interface Props {
  label: string;
  actual: number;
  target: number;
  format: (v: number) => string;
  better: 'up' | 'down';
  mode: 'relative' | 'points';
  /** scale for the bar: [min, max] */
  domain: [number, number];
}

/** KPI vs target row with a progress bar and a target marker. */
export function PerformanceIndicator({ label, actual, target, format, better, mode, domain }: Props) {
  const gap = mode === 'relative' ? ((actual - target) / target) * 100 : actual - target;
  const ok = better === 'up' ? actual >= target : actual <= target;
  const pos = (v: number) => Math.max(0, Math.min(100, ((v - domain[0]) / (domain[1] - domain[0])) * 100));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[140px_minmax(0,1fr)_88px_88px_80px]">
      <div className="text-[13px] font-medium text-ink">{label}</div>
      <div className="order-last col-span-2 sm:order-none sm:col-span-1">
        <div className="relative h-2 rounded-full bg-surface-2 ring-1 ring-inset ring-line">
          <div className={`absolute inset-y-0 left-0 rounded-full ${ok ? 'bg-good' : 'bg-warn'} transition-[width] duration-700`} style={{ width: `${pos(actual)}%` }} />
          <div className="absolute -top-1 h-4 w-0.5 rounded bg-ink/70" style={{ left: `calc(${pos(target)}% - 1px)` }} title={`Objectif ${format(target)}`} />
        </div>
      </div>
      <div className="hidden text-right text-[13px] font-semibold text-ink tnum sm:block">{format(actual)}</div>
      <div className="hidden text-right text-[13px] text-muted tnum sm:block">{format(target)}</div>
      <div className={`text-right text-[13px] font-semibold tnum ${ok ? 'text-good' : 'text-warn'}`}>
        <span className="mr-2 font-normal text-muted sm:hidden">{format(actual)} ·</span>
        {mode === 'relative' ? signed(gap) : signedPt(gap)}
      </div>
    </div>
  );
}
