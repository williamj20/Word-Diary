'use client';

import { SearchInput } from '@/components/search-field';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { UsersRound } from 'lucide-react';
import Link from 'next/link';
import { createContext, type ReactNode, useContext } from 'react';

const CancelProfileSearch = createContext<(() => void) | undefined>(undefined);

export const ViewProfileLink = ({
  username,
  className,
  children,
}: {
  username: string;
  className: string;
  children: ReactNode;
}) => {
  const cancelSearch = useContext(CancelProfileSearch);
  return (
    <Link
      href={`/profile/${username}`}
      onNavigate={cancelSearch}
      className={className}
    >
      {children}
    </Link>
  );
};

export function ProfileSearchPanel({ children }: { children: ReactNode }) {
  const { inputProps, cancelSearch } = useDebouncedSearch();
  return (
    <section className="profile-panel">
      <div className="profile-panel-header flex flex-col items-start gap-4 px-4 py-5 sm:gap-5 sm:px-7 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="profile-panel-icon">
            <UsersRound className="size-5" />
          </div>
          <h2 className="text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
            Find profiles
          </h2>
        </div>
        <SearchInput label="Search by username" {...inputProps} />
      </div>
      <div className="p-3 text-sm text-[var(--ink-muted)] sm:p-5 sm:text-base">
        <CancelProfileSearch value={cancelSearch}>
          {children}
        </CancelProfileSearch>
      </div>
    </section>
  );
}
