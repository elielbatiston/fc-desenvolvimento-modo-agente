import type { ComponentPropsWithoutRef } from "react";

type FormFieldProps = ComponentPropsWithoutRef<"input"> & {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
};

export function FormField({ id, label, error, hint, className = "", ...props }: FormFieldProps) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-[var(--vm-ink-muted)]">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={descriptionId}
        aria-invalid={error ? "true" : "false"}
        className={[
          "h-10 w-full rounded-md border bg-[var(--vm-surface)] px-3 text-sm text-[var(--vm-ink)] shadow-[var(--vm-shadow-sm)] outline-none transition-colors",
          "placeholder:text-[var(--vm-ink-faint)] focus:border-[var(--vm-accent)] focus:ring-2 focus:ring-[var(--vm-accent-low)]",
          error ? "border-[var(--vm-error)]" : "border-[var(--vm-line-strong)]",
          className,
        ].join(" ")}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-[var(--vm-error)]">
          {error}
        </p>
      ) : null}
      {!error && hint ? (
        <p id={`${id}-hint`} className="text-xs text-[var(--vm-ink-faint)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
