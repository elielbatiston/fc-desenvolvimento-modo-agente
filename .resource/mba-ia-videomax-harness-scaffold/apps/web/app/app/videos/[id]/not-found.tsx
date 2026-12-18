import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--vm-paper)] p-8 text-center">
      <div className="grid gap-3">
        <h1 className="text-2xl font-semibold">Video not found</h1>
        <p className="text-sm text-[var(--vm-ink-muted)]">
          This video does not exist, has been deleted, or you do not have access to it.
        </p>
        <Link className="text-sm text-[var(--vm-accent)] hover:underline" href="/app">
          Back to library
        </Link>
      </div>
    </main>
  );
}
