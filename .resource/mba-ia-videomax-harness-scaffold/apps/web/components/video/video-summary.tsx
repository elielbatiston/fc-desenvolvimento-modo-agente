import type { VideoSummaryContent } from "@/lib/videos-api";

type VideoSummaryProps = {
  summary: VideoSummaryContent;
};

const FAILURE_COPY = "Summary could not be generated — retry from the header";

export function VideoSummary({ summary }: VideoSummaryProps) {
  if (summary.status === "failed" && summary.overview === null) {
    return (
      <div className="space-y-3" data-testid="summary-block">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--vm-ink-faint)]">
          AI SUMMARY
        </p>
        <p
          className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-error-bg)] px-3 py-2 text-sm text-[var(--vm-error)]"
          data-testid="summary-failure"
        >
          {FAILURE_COPY}
        </p>
      </div>
    );
  }

  if (summary.overview === null) {
    return null;
  }

  return (
    <div className="space-y-4" data-testid="summary-block">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--vm-ink-faint)]">
        AI SUMMARY
      </p>
      <section className="space-y-2" data-testid="summary-overview-section">
        <h3 className="text-sm font-semibold text-[var(--vm-ink)]">Overview</h3>
        <p className="text-sm leading-[1.62] text-[var(--vm-ink-muted)]">{summary.overview}</p>
      </section>
      <section className="space-y-2" data-testid="summary-key-topics-section">
        <h3 className="text-sm font-semibold text-[var(--vm-ink)]">Key topics</h3>
        {summary.keyTopics.length > 0 ? (
          <ul
            className="list-disc space-y-1.5 pl-4 text-sm leading-[1.62] text-[var(--vm-ink-muted)]"
            data-testid="summary-key-topics-list"
          >
            {summary.keyTopics.map((topic, index) => (
              <li key={`${index}-${topic}`}>{topic}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
