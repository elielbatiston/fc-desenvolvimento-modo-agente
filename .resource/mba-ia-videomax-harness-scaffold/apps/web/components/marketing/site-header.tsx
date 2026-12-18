import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";

export function SiteHeader() {
  return (
    <header className="border-b border-[color:var(--vm-line)] bg-[var(--vm-paper)]/95">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <Link
          aria-label="Videomax home"
          className="inline-flex items-center gap-2 text-[var(--vm-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vm-focus)]"
          href="/"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[color:var(--vm-accent)] text-[var(--vm-accent)]"
          >
            <span className="h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-current" />
          </span>
          <span className="text-base font-semibold leading-none">
            videomax<span className="text-[var(--vm-accent)]">.</span>
          </span>
        </Link>

        <nav aria-label="Public navigation" className="flex items-center gap-3">
          <ButtonLink href="/login" variant="ghost">
            Log in
          </ButtonLink>
          <ButtonLink className="hidden sm:inline-flex" href="/register">
            Create account
          </ButtonLink>
        </nav>
      </div>
    </header>
  );
}
