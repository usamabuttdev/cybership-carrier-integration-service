import type { CarrierCode, RateQuote, RateRequest } from '../shipping/shipping.types';

export type CarrierOperationType = 'rate-shop' | 'track' | 'purchase-label' | 'address-validate';

export interface CarrierOperationHandler<TRequest, TResponse> {
  readonly carrier: CarrierCode;
  readonly operation: CarrierOperationType;
  execute(request: TRequest): Promise<TResponse>;
}

export type CarrierRateHandler = CarrierOperationHandler<RateRequest, RateQuote[]>;
