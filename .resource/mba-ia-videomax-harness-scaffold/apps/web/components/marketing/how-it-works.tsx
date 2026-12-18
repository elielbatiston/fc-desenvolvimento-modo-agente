const steps = [
  {
    description: "Drag a supported video into your private library.",
    label: "Upload",
    number: "01",
  },
  {
    description: "Videomax creates timestamped transcript segments.",
    label: "Transcribe",
    number: "02",
  },
  {
    description: "Open the video with a summary and searchable text.",
    label: "Summarize",
    number: "03",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="mx-auto w-full max-w-7xl px-5 pb-14 sm:px-8 lg:px-12"
    >
      <h2 id="how-it-works-title" className="sr-only">
        How it works
      </h2>
      <div className="grid overflow-hidden rounded-lg border border-[color:var(--vm-line)] bg-[var(--vm-line)] sm:grid-cols-3">
        {steps.map((step) => (
          <article
            className="min-h-40 bg-[var(--vm-surface)] p-6"
            key={step.number}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-xs uppercase text-[var(--vm-accent)]">
                Step {step.number}
              </span>
              <span className="h-px flex-1 bg-[var(--vm-line)]" />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-[var(--vm-ink)]">
              {step.label}
            </h3>
            <p className="mt-3 text-sm leading-6 text-[var(--vm-ink-muted)]">
              {step.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
