'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ChangeEvent, useCallback, useEffect, useRef } from 'react';
import { useDebouncedCallback } from 'use-debounce';

export function useDebouncedSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const urlQuery = useSearchParams().get('q') ?? '';
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmittedQuery = useRef(urlQuery);

  const handleSearch = useDebouncedCallback((value: string) => {
    const normalizedQuery = value.trim();
    const params = new URLSearchParams(window.location.search);
    if (normalizedQuery !== (params.get('q') ?? '').trim()) {
      params.delete('page');
    }
    if (normalizedQuery) {
      params.set('q', normalizedQuery);
    } else {
      params.delete('q');
    }
    const search = params.toString();
    lastSubmittedQuery.current = normalizedQuery;
    router.replace(search ? `${pathname}?${search}` : pathname);
  }, 300);

  const restoreFromUrl = useCallback(() => {
    handleSearch.cancel();
    const query = new URLSearchParams(window.location.search).get('q') ?? '';
    lastSubmittedQuery.current = query;
    if (inputRef.current) {
      inputRef.current.value = query;
    }
  }, [handleSearch]);

  useEffect(() => {
    // A link can change q on the same page. Our own replace should leave any
    // newer keystrokes in the field while its results are arriving.
    if (urlQuery !== lastSubmittedQuery.current) {
      restoreFromUrl();
    }
  }, [urlQuery, restoreFromUrl]);

  useEffect(() => {
    window.addEventListener('popstate', restoreFromUrl);
    return () => {
      handleSearch.cancel();
      window.removeEventListener('popstate', restoreFromUrl);
    };
  }, [handleSearch, restoreFromUrl]);

  return {
    inputProps: {
      ref: inputRef,
      defaultValue: urlQuery,
      onChange: (event: ChangeEvent<HTMLInputElement>) =>
        handleSearch(event.currentTarget.value),
    },
    cancelSearch: handleSearch.cancel,
  };
}
