export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden className="shrink-0">
        <rect x="0.5" y="0.5" width="33" height="33" rx="8" fill="rgb(var(--accent))" />
        <path d="M19.5 5.5 9.5 19h6.2l-1.7 9.5L24.5 15h-6.3l1.3-9.5Z" fill="white" />
        <path d="M6 26.5h5M23 26.5h5" stroke="white" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="font-display text-[17px] font-bold tracking-[0.14em] text-white">ENERGIA</div>
          <div className="truncate text-[10.5px] font-medium tracking-[0.04em] text-navy-ink/80">Energy Performance Platform</div>
        </div>
      )}
    </div>
  );
}
