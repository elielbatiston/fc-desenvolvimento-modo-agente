"use client";

const MAX_INLINE_TAGS = 3;

type VideoCardTagsProps = {
  tags: Array<{ id: string; name: string }>;
};

export function VideoCardTags({ tags }: VideoCardTagsProps) {
  if (tags.length === 0) return null;
  const inline = tags.slice(0, MAX_INLINE_TAGS);
  const overflow = Math.max(tags.length - inline.length, 0);
  return (
    <div aria-label="Tags" className="mt-2 flex flex-wrap gap-1.5">
      {inline.map((tag) => (
        <span
          className="rounded-full border border-[var(--vm-line)] bg-[var(--vm-panel)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--vm-ink-muted)]"
          data-testid={`tag-pill-${tag.id}`}
          key={tag.id}
        >
          {tag.name}
        </span>
      ))}
      {overflow > 0 ? (
        <span
          className="rounded-full border border-[var(--vm-line)] bg-[var(--vm-panel)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--vm-ink-muted)]"
          data-testid="tag-pill-overflow"
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  );
}
