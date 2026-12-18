type ProgressBarProps = {
  value: number;
  label: string;
};

export function ProgressBar({ value, label }: ProgressBarProps) {
  const width = `${Math.max(0, Math.min(100, value))}%`;
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value}
      className="h-2 w-full overflow-hidden rounded-full bg-[var(--vm-sunken)]"
      role="progressbar"
    >
      <div className="h-full bg-[var(--vm-accent)] transition-[width]" style={{ width }} />
    </div>
  );
}
