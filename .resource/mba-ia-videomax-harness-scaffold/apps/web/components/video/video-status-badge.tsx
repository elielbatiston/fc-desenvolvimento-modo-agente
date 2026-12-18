type VideoStatusBadgeProps = {
  status: string;
};

const statusClassNames: Record<string, string> = {
  validating: "border-[var(--vm-accent)] bg-[var(--vm-accent-low)] text-[var(--vm-accent-ink)]",
  transcribing: "border-sky-500/60 bg-sky-500/10 text-sky-200",
  summarizing: "border-violet-500/60 bg-violet-500/10 text-violet-200",
  ready: "border-[var(--vm-ok)] bg-[var(--vm-ok-bg)] text-[var(--vm-ink)]",
  failed: "border-[var(--vm-error)] bg-[var(--vm-error-bg)] text-[var(--vm-ink)]",
};

export function VideoStatusBadge({ status }: VideoStatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex h-6 items-center rounded border px-2 font-mono text-[11px] font-medium uppercase",
        statusClassNames[status] ?? "border border-[var(--vm-line)] bg-[var(--vm-sunken)] text-[var(--vm-ink-muted)]",
      ].join(" ")}
    >
      {status}
    </span>
  );
}
