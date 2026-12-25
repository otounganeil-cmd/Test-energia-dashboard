'use client';

import type { TooltipProps } from 'recharts';

type Fmt = (v: number, name: string) => string;

/** Shared tooltip for all Recharts charts. */
export function ChartTooltip({ active, payload, label, format }: TooltipProps<number, string> & { format?: Fmt }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-lift">
      {label !== undefined && <div className="mb-1.5 font-semibold text-ink">{label}</div>}
      <div className="space-y-1">
        {payload
          .filter((p) => p.value !== null && p.value !== undefined)
          .map((p) => (
            <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: (p.color ?? (p.payload as { fill?: string })?.fill) as string }} />
                {p.name}
              </span>
              <span className="font-semibold text-ink tnum">{format ? format(Number(p.value), String(p.name)) : String(p.value)}</span>
            </div>
          ))}
      </div>
    </div>
  );
}
