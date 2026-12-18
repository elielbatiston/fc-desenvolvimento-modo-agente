type ToastRegionProps = {
  messages: string[];
};

export function ToastRegion({ messages }: ToastRegionProps) {
  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-30 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {messages.map((message) => (
        <div
          className="rounded-md border border-[var(--vm-line-strong)] bg-[var(--vm-panel)] px-3 py-2 text-sm text-[var(--vm-ink)] shadow-[var(--vm-shadow-md)]"
          key={message}
        >
          {message}
        </div>
      ))}
    </div>
  );
}
