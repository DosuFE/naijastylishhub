const PAYMENT_REFERENCE_LOG_PREFIX_LENGTH = 20;

export function truncatePaymentReferenceForLog(reference: string): string {
  const trimmed = reference.trim();

  if (trimmed.length <= PAYMENT_REFERENCE_LOG_PREFIX_LENGTH) {
    return trimmed;
  }

  return `${trimmed.slice(0, PAYMENT_REFERENCE_LOG_PREFIX_LENGTH)}…`;
}

export function safePaymentErrorMetadata(error: unknown): {
  name: string;
  message: string;
} {
  if (error instanceof Error) {
    return {
      name: error.constructor.name,
      message: error.message,
    };
  }

  return {
    name: 'UnknownError',
    message: 'unknown error',
  };
}
