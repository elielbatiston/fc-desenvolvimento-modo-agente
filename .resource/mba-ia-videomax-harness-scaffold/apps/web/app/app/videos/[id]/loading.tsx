export default function Loading() {
  return (
    <div className="grid gap-4 p-5 sm:p-6">
      <div className="h-12 animate-pulse rounded-md bg-[var(--vm-sunken)]" />
      <div className="grid gap-4 lg:grid-cols-[60%_40%]">
        <div className="grid gap-4">
          <div className="aspect-video animate-pulse rounded-lg bg-[var(--vm-sunken)]" />
          <div className="h-32 animate-pulse rounded-lg bg-[var(--vm-sunken)]" />
        </div>
        <div className="h-[480px] animate-pulse rounded-lg bg-[var(--vm-sunken)]" />
      </div>
    </div>
  );
}
