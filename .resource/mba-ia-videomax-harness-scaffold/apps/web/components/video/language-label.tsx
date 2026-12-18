type LanguageLabelProps = {
  language: string | null;
};

export function LanguageLabel({ language }: LanguageLabelProps) {
  if (!language) return null;
  return (
    <span
      className="rounded border border-[var(--vm-line)] bg-[var(--vm-sunken)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--vm-ink-muted)]"
      data-testid="language-label"
    >
      {language.toUpperCase()}
    </span>
  );
}
