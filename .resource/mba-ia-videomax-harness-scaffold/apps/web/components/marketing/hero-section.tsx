import { ButtonLink } from "@/components/ui/button-link";

const transcriptSegments = [
  ["00:00", "Drop the video straight into the browser."],
  ["00:12", "The pipeline validates it and starts transcribing."],
  ["00:28", "Segments arrive with timestamps you can click."],
  ["01:09", "A concise summary lands below the player."],
] as const;

export function HeroSection() {
  return (
    <section
      aria-labelledby="landing-hero-title"
      className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1.02fr)_minmax(420px,0.98fr)] lg:items-center lg:px-12 lg:py-20"
    >
      <div className="max-w-2xl">
        <p className="inline-flex rounded-full border border-[color:var(--vm-line)] bg-[var(--vm-accent-low)] px-3 py-1 text-xs font-medium text-[var(--vm-accent-ink)]">
          Automatic transcription · searchable library
        </p>
        <h1
          id="landing-hero-title"
          className="mt-5 text-5xl font-semibold leading-[1.03] text-[var(--vm-ink)] sm:text-6xl lg:text-7xl"
        >
          Videomax turns long videos into searchable notes.
        </h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-[var(--vm-ink-muted)] sm:text-lg">
          Upload lectures, interviews, and raw footage, then come back to a
          timestamped transcript and an AI summary you can scan in minutes.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/register" size="lg">
            Create account
          </ButtonLink>
          <ButtonLink href="/login" size="lg" variant="secondary">
            Log in
          </ButtonLink>
        </div>
      </div>

      <div
        aria-label="Videomax transcript preview"
        className="overflow-hidden rounded-lg border border-[color:var(--vm-line)] bg-[var(--vm-surface)] shadow-[var(--vm-shadow-lg)]"
      >
        <div className="flex h-11 items-center gap-2 border-b border-[color:var(--vm-line)] bg-[var(--vm-panel)] px-4">
          <span className="h-2 w-2 rounded-full bg-[var(--vm-line-strong)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--vm-line-strong)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--vm-line-strong)]" />
          <span className="ml-2 font-mono text-xs text-[var(--vm-ink-faint)]">
            videomax.app/demo
          </span>
          <span className="ml-auto rounded border border-transparent bg-[var(--vm-ok-bg)] px-2 py-1 text-xs font-medium text-[var(--vm-ok)]">
            Ready · EN
          </span>
        </div>

        <div className="grid md:grid-cols-[1.2fr_0.8fr]">
          <div className="border-b border-[color:var(--vm-line)] p-4 md:border-b-0 md:border-r">
            <div className="relative aspect-video overflow-hidden rounded bg-[var(--vm-sunken)]">
              <div className="absolute inset-0 grid place-items-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--vm-accent)] text-[var(--vm-accent-contrast)] shadow-[var(--vm-shadow-md)]">
                  <span className="ml-1 h-0 w-0 border-y-[9px] border-l-[14px] border-y-transparent border-l-current" />
                </div>
              </div>
              <div className="absolute left-3 top-3 font-mono text-xs uppercase text-white/70">
                Interview · Take 02
              </div>
              <div className="absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 font-mono text-xs text-white">
                14:28
              </div>
            </div>

            <div className="mt-4 rounded-md border border-[color:var(--vm-line)] bg-[var(--vm-sunken)] p-4">
              <p className="font-mono text-xs uppercase text-[var(--vm-ink-faint)]">
                Summary · overview
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--vm-ink-muted)]">
                First-upload flow, file limits, processing stages, and the
                moments worth revisiting.
              </p>
            </div>
          </div>

          <div className="p-3">
            <div className="mb-2 rounded-md border border-[color:var(--vm-line)] bg-[var(--vm-sunken)] px-3 py-2 text-sm text-[var(--vm-ink-faint)]">
              Search transcript...
            </div>
            <div className="space-y-1">
              {transcriptSegments.map(([time, text], index) => (
                <div
                  className={[
                    "grid grid-cols-[3.25rem_1fr] gap-3 rounded px-3 py-2 text-sm",
                    index === 2
                      ? "border-l-2 border-[color:var(--vm-accent)] bg-[var(--vm-accent-low)] text-[var(--vm-ink)]"
                      : "border-l-2 border-transparent text-[var(--vm-ink-muted)]",
                  ].join(" ")}
                  key={time}
                >
                  <span className="font-mono text-xs text-[var(--vm-accent-ink)]">
                    {time}
                  </span>
                  <span className="leading-6">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
