'use client';

import RouteError from '@/components/route-error';
import type { ErrorInfo } from 'next/error';

const ProfilesError = ({ error, retry }: ErrorInfo) => (
  <RouteError
    error={error}
    retry={retry}
    title="Profile search is unavailable"
  />
);

export default ProfilesError;
