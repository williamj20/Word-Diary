'use client';

import RouteError from '@/components/route-error';
import type { ErrorInfo } from 'next/error';

const SettingsError = ({ error, retry }: ErrorInfo) => (
  <RouteError error={error} retry={retry} title="Settings are unavailable" />
);

export default SettingsError;
