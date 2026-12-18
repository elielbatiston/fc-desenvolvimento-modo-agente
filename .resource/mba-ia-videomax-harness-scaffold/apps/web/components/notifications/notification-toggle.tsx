"use client";

type NotificationToggleProps = {
  onClick: () => void;
};

export function NotificationToggle({ onClick }: NotificationToggleProps): React.JSX.Element {
  return (
    <button
      type="button"
      data-testid="notification-toggle"
      data-notif-toggle
      aria-label="Open notifications"
      onClick={onClick}
      className="fixed bottom-4 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--vm-line)] bg-[var(--vm-panel)] text-[var(--vm-accent)] shadow-[var(--vm-shadow-md)] hover:bg-[var(--vm-surface)]"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width={18}
        height={18}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9Z" />
        <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
      </svg>
    </button>
  );
}
