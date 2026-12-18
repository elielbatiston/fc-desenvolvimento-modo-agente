"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const DEBOUNCE_MS = 200;

type UserSearchInputProps = {
  initialValue: string;
};

export function UserSearchInput({ initialValue }: UserSearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (value === initialValue) return;
    const handle = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (value.trim()) params.set("search", value);
      else params.delete("search");
      params.delete("page");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [value, initialValue, pathname, router, searchParams]);

  return (
    <input
      key={initialValue}
      type="search"
      defaultValue={initialValue}
      onChange={(event) => setValue(event.target.value)}
      placeholder="Search by name or email"
      aria-label="Search users"
      data-testid="user-search-input"
      className="w-72 rounded-md border border-[var(--vm-line)] bg-[var(--vm-sunken)] px-3 py-2 font-mono text-xs text-[var(--vm-ink)] placeholder:text-[var(--vm-ink-faint)] focus:border-[var(--vm-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--vm-accent-low)]"
    />
  );
}
