import { Injectable } from '@nestjs/common';
import { CarrierServiceError } from '../../common/errors/carrier-service.error';
import type {
  CarrierOperationHandler,
  CarrierOperationType,
} from '../../domain/carrier/carrier-operation-handler.interface';
import type { CarrierCode } from '../../domain/shipping/shipping.types';

@Injectable()
export class CarrierRegistryService {
  private readonly handlers = new Map<
    CarrierCode,
    Map<CarrierOperationType, CarrierOperationHandler<unknown, unknown>>
  >();

  register<TRequest, TResponse>(
    handler: CarrierOperationHandler<TRequest, TResponse>,
  ): void {
    const carrierHandlers = this.handlers.get(handler.carrier) ?? new Map();
    carrierHandlers.set(
      handler.operation,
      handler as CarrierOperationHandler<unknown, unknown>,
    );
    this.handlers.set(handler.carrier, carrierHandlers);
  }

  getHandler<TRequest, TResponse>(
    carrier: CarrierCode,
    operation: CarrierOperationType,
  ): CarrierOperationHandler<TRequest, TResponse> {
    const handler = this.handlers.get(carrier)?.get(operation);
    if (!handler) {
      throw new CarrierServiceError(
        'UNSUPPORTED_CARRIER',
        `Carrier "${carrier}" does not support operation "${operation}".`,
        { carrier, operation, retryable: false },
      );
    }
    return handler as CarrierOperationHandler<TRequest, TResponse>;
  }
}
