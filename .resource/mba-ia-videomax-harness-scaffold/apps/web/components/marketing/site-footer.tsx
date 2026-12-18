export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[color:var(--vm-line)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-5 font-mono text-xs text-[var(--vm-ink-faint)] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <span className="font-sans text-sm font-semibold text-[var(--vm-ink)]">
            videomax<span className="text-[var(--vm-accent)]">.</span>
          </span>
          <span>© 2026</span>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
          <a className="hover:text-[var(--vm-ink)]" href="/privacy">
            Privacy
          </a>
          <a className="hover:text-[var(--vm-ink)]" href="/terms">
            Terms
          </a>
          <a className="hover:text-[var(--vm-ink)]" href="/contact">
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
