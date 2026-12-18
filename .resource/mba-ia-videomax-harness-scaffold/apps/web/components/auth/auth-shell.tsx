import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
  eyebrow: string;
  footerNote: string;
  switchHref: string;
  switchLabel: string;
  switchText: string;
  title: string;
  subtitle: string;
};

const transcriptRows = [
  ["12:04", "Okay, so the loss function here..."],
  ["12:11", "...and that gradient tells us the direction."],
  ["12:19", "Which is why the search result lands here."],
] as const;

export function AuthShell({
  children,
  eyebrow,
  footerNote,
  switchHref,
  switchLabel,
  switchText,
  title,
  subtitle,
}: AuthShellProps) {
  return (
    <main className="grid min-h-screen bg-[var(--vm-paper)] text-[var(--vm-ink)] lg:grid-cols-[minmax(0,1fr)_minmax(420px,1fr)]">
      <section className="hidden border-r border-[var(--vm-line)] bg-[var(--vm-panel)] px-8 py-7 lg:flex lg:flex-col">
        <Link href="/" className="inline-flex items-center gap-2 text-base font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--vm-accent)] text-[var(--vm-accent)]">
            &gt;
          </span>
          videomax<span className="text-[var(--vm-accent)]">.</span>
        </Link>
        <div className="flex flex-1 flex-col justify-center gap-5">
          <p className="font-mono text-[11px] uppercase tracking-normal text-[var(--vm-accent)]">
            VIDEOMAX / PRIVATE LIBRARY
          </p>
          <h1 className="max-w-sm text-4xl font-semibold leading-tight">{eyebrow}</h1>
          <div className="max-w-md overflow-hidden rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] shadow-[var(--vm-shadow-md)]">
            <div className="flex aspect-video items-end justify-between bg-[var(--vm-sunken)] p-4">
              <span className="font-mono text-[11px] text-[var(--vm-accent-ink)]">
                LECTURE / WEEK 04
              </span>
              <span className="rounded bg-black/50 px-1.5 py-1 font-mono text-[11px]">48:12</span>
            </div>
            <div className="border-t border-[var(--vm-line)] p-3">
              {transcriptRows.map(([time, text], index) => (
                <div
                  key={time}
                  className={[
                    "grid grid-cols-[44px_1fr] gap-2 rounded px-2 py-1.5 text-xs",
                    index === 1
                      ? "border-l-2 border-[var(--vm-accent)] bg-[var(--vm-accent-low)]"
                      : "border-l-2 border-transparent",
                  ].join(" ")}
                >
                  <span className="font-mono text-[var(--vm-accent-ink)]">{time}</span>
                  <span className={index === 1 ? "text-[var(--vm-ink)]" : "text-[var(--vm-ink-muted)]"}>
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-normal text-[var(--vm-ink-faint)]">
          {footerNote}
        </p>
      </section>
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:min-h-0">
        <div className="text-right text-sm text-[var(--vm-ink-muted)]">
          {switchText}{" "}
          <Link href={switchHref} className="font-medium text-[var(--vm-accent-ink)] hover:text-[var(--vm-accent)]">
            {switchLabel}
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h2 className="text-3xl font-semibold leading-tight">{title}</h2>
          <p className="mt-2 text-sm text-[var(--vm-ink-muted)]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="text-center font-mono text-[11px] uppercase tracking-normal text-[var(--vm-ink-faint)]">
          VIDEOMAX
        </p>
      </section>
    </main>
  );
}
