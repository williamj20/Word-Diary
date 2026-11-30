'use client';

import RouteError from '@/components/route-error';
import type { ErrorInfo } from 'next/error';

export default function PublicError({ error, retry }: ErrorInfo) {
  return (
    <RouteError error={error} retry={retry} title="This page is unavailable" />
  );
}
