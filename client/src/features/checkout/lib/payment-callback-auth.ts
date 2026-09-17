/**
 * Payment callback polling runs while auth bootstrap is in progress so the API
 * client can restore the session via the standard 401 refresh flow. Polling
 * stops only when bootstrap finished without a session.
 */
export function shouldEnablePaymentStatusPolling(input: {
  reference: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
}): boolean {
  if (!input.reference) {
    return false;
  }

  if (input.isInitializing) {
    return true;
  }

  return input.isAuthenticated;
}

export function shouldShowPaymentCallbackAuthError(input: {
  reference: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
}): boolean {
  return Boolean(input.reference) && !input.isInitializing && !input.isAuthenticated;
}
