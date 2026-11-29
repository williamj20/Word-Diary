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
