'use client';

import RouteError from '@/components/route-error';
import type { ErrorInfo } from 'next/error';

const NotificationsError = ({ error, retry }: ErrorInfo) => (
  <RouteError
    error={error}
    retry={retry}
    title="Notifications are unavailable"
  />
);

export default NotificationsError;
