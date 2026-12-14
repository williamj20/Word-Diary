import type { AuthError } from '@supabase/supabase-js';

export const isAuthServiceUnavailable = (error: AuthError | null) =>
  error !== null &&
  (!error.status || error.status === 429 || error.status >= 500);

const authFlowLabels = {
  email: 'Email confirmation',
  recovery: 'Password recovery',
};

export const logAuthError = (
  flow: keyof typeof authFlowLabels,
  operation: 'request' | 'verify' | 'session' | 'update',
  error: unknown
) => {
  console.error(`${authFlowLabels[flow]} (${operation})`, error);
};
