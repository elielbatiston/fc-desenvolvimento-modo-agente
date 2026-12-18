import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
};

export function IconButton({ label, children, className = "", ...props }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={[
        "inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] text-sm text-[var(--vm-ink-muted)] transition hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ].join(" ")}
      title={label}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
