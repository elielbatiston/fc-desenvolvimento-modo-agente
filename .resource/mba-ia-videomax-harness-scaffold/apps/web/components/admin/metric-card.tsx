type MetricCardProps = {
  label: string;
  value: number | string;
  testId?: string;
};

export function MetricCard({ label, value, testId }: MetricCardProps) {
  return (
    <article
      data-testid={testId}
      className="flex flex-col gap-3 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] p-6 shadow-[var(--vm-shadow-sm)]"
    >
      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--vm-ink-faint)]">
        {label}
      </span>
      <span className="text-3xl font-semibold text-[var(--vm-ink)]" data-metric-value>
        {value}
      </span>
    </article>
  );
}
