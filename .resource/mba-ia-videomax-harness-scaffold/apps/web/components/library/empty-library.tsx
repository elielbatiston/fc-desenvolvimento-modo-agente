"use client";

export function EmptyLibrary() {
  return (
    <section className="grid gap-5 px-5 py-8 sm:px-6">
      <div className="flex items-center gap-4 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] p-5">
        <div
          aria-label="Empty video library illustration"
          className="grid h-20 w-20 shrink-0 place-items-center rounded-lg border border-[var(--vm-line)] bg-[var(--vm-accent-low)] text-3xl text-[var(--vm-accent)]"
          role="img"
        >
          ▣
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[var(--vm-ink)]">Upload your first video to get started</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--vm-ink-muted)]">Your library will appear here after upload.</p>
        </div>
      </div>
    </section>
  );
}
