'use client';

import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { Search } from 'lucide-react';

type SearchInputProps = ReturnType<typeof useDebouncedSearch>['inputProps'] & {
  label: string;
};

export function SearchInput({ label, ...inputProps }: SearchInputProps) {
  return (
    <div className="w-full max-w-lg rounded-[1.5rem] border border-[var(--paper-muted)] bg-[var(--paper-card)] p-1.5 sm:p-3">
      <div className="flex items-center rounded-2xl border border-[var(--brass)] bg-[var(--paper-soft)] px-2 py-2 focus-within:ring-2 focus-within:ring-[var(--sage)] sm:px-4">
        <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
        <input
          {...inputProps}
          type="search"
          autoComplete="off"
          aria-label={label}
          placeholder={label}
          className="min-w-0 flex-1 pl-2 text-base font-normal text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)] sm:pl-3"
        />
      </div>
    </div>
  );
}

export default function SearchField({ label }: { label: string }) {
  const { inputProps } = useDebouncedSearch();
  return <SearchInput label={label} {...inputProps} />;
}
