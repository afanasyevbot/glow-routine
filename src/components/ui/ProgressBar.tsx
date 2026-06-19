interface ProgressBarProps {
  value: number;
  label: string;
  count: string;
}

export function ProgressBar({ value, label, count }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className="rounded-card border border-glow-border/70 bg-white shadow-soft p-3.5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-medium text-glow-text">{label}</span>
        <span className="text-[13px] text-glow-muted">{count}</span>
      </div>
      <div
        className="h-[7px] rounded-full bg-glow-primary-bg overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} progress`}
      >
        <div
          className="h-full rounded-full bg-glow-gradient transition-[width] duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="text-right text-[11px] font-bold text-gradient mt-1">
        {clamped}%
      </div>
    </div>
  );
}
