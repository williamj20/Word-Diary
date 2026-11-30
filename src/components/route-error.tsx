'use client';

import { catchError, type ErrorInfo } from 'next/error';
import { type ComponentType, useEffect } from 'react';

// Next.js places the segment's built-in error boundary below its layout.
export const RouteLayoutBoundary = catchError(
  ({ fallback: Fallback }: { fallback: ComponentType<ErrorInfo> }, info) => (
    <Fallback {...info} />
  )
);

const RouteError = ({
  error,
  retry,
  title,
}: {
  error: unknown;
  retry: () => void;
  title: string;
}) => {
  useEffect(() => {
    console.error('Route rendering failed', error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-3xl">
      <section className="rounded-[2rem] border border-[var(--danger)] bg-[var(--paper-card)] px-5 py-8 text-center sm:px-8 sm:py-10">
        <h2 className="text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
          {title}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--ink-muted)] sm:text-base">
          We could not load this page. Please try again.
        </p>
        <button
          type="button"
          onClick={retry}
          className="action-button action-button-primary mt-5"
        >
          Try Again
        </button>
      </section>
    </main>
  );
};

export default RouteError;
