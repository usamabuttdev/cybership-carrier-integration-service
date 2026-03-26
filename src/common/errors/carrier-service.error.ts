export type CarrierServiceErrorCode =
  | 'INPUT_VALIDATION_FAILED'
  | 'AUTH_FAILED'
  | 'AUTH_RESPONSE_INVALID'
  | 'NETWORK_TIMEOUT'
  | 'NETWORK_ERROR'
  | 'RATE_LIMITED'
  | 'CARRIER_BAD_REQUEST'
  | 'CARRIER_UNAVAILABLE'
  | 'RESPONSE_VALIDATION_FAILED'
  | 'UNSUPPORTED_CARRIER';

export interface CarrierServiceErrorDetails {
  carrier?: string;
  operation?: string;
  statusCode?: number;
  retryable: boolean;
  context?: Record<string, unknown>;
}

export class CarrierServiceError extends Error {
  public readonly code: CarrierServiceErrorCode;
  public readonly details: CarrierServiceErrorDetails;

  constructor(
    code: CarrierServiceErrorCode,
    message: string,
    details: CarrierServiceErrorDetails,
    cause?: unknown,
  ) {
    super(message, { cause });
    this.code = code;
    this.details = details;
    this.name = 'CarrierServiceError';
  }
}
