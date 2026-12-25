'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartTooltip } from './ChartTooltip';

export interface DonutItem { name: string; value: number; color: string }

/** Donut with a centred total and a value legend. */
export function Donut({ items, format, centerLabel, centerValue, height = 220 }: { items: DonutItem[]; format: (v: number) => string; centerLabel: string; centerValue: string; height?: number }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-full max-w-[240px] shrink-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={items} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={1.5} stroke="none" animationDuration={700}>
              {items.map((i) => (
                <Cell key={i.name} fill={i.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip format={(v) => `${format(v)} · ${((v / total) * 100).toFixed(1).replace('.', ',')} %`} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="font-display text-[20px] font-semibold text-ink tnum">{centerValue}</div>
            <div className="text-[11.5px] text-muted">{centerLabel}</div>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {items.map((i) => (
          <li key={i.name} className="flex items-center gap-2.5 text-[13px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: i.color }} />
            <span className="min-w-0 flex-1 truncate text-ink">{i.name}</span>
            <span className="text-muted tnum">{format(i.value)}</span>
            <span className="w-14 text-right font-semibold text-ink tnum">{((i.value / total) * 100).toFixed(1).replace('.', ',')}&nbsp;%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
