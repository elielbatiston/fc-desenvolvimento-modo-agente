import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type ButtonLinkVariant = "primary" | "secondary" | "ghost";
type ButtonLinkSize = "sm" | "md" | "lg";

type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & {
  children: ReactNode;
  size?: ButtonLinkSize;
  variant?: ButtonLinkVariant;
};

const variantClassNames: Record<ButtonLinkVariant, string> = {
  primary:
    "border-[color:var(--vm-accent-strong)] bg-[var(--vm-accent)] text-[var(--vm-accent-contrast)] shadow-[var(--vm-shadow-sm)] hover:bg-[var(--vm-accent-strong)]",
  secondary:
    "border-[color:var(--vm-line-strong)] bg-[var(--vm-surface)] text-[var(--vm-ink)] hover:border-[color:var(--vm-accent)] hover:text-[var(--vm-accent-ink)]",
  ghost:
    "border-transparent bg-transparent text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]",
};

const sizeClassNames: Record<ButtonLinkSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-4 text-sm",
  lg: "h-11 px-5 text-sm sm:h-12 sm:px-6",
};

export function ButtonLink({
  children,
  className = "",
  size = "md",
  variant = "primary",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={[
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border font-medium leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vm-focus)]",
        "min-w-0",
        sizeClassNames[size],
        variantClassNames[variant],
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </Link>
  );
}
