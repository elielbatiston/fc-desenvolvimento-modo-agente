type ProcessingPlaceholderProps = {
  stage: string | null;
};

const STAGE_LABEL: Record<string, string> = {
  validate: "Validating",
  transcribe: "Transcribing",
  summarize: "Summarizing",
  done: "Finalizing",
};

export function ProcessingPlaceholder({ stage }: ProcessingPlaceholderProps) {
  const label = stage ? (STAGE_LABEL[stage] ?? stage) : "Processing";
  return (
    <div
      className="flex h-full flex-col items-center justify-center gap-3 px-6 py-16 text-center"
      data-testid="processing-placeholder"
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--vm-ink-faint)]">
        Stage
      </span>
      <span
        className="text-base font-semibold text-[var(--vm-ink)]"
        data-testid="processing-stage-label"
        data-stage={stage ?? ""}
      >
        {label}
      </span>
      <p className="max-w-sm text-sm text-[var(--vm-ink-muted)]">
        Transcription will appear here when processing completes
      </p>
    </div>
  );
}
