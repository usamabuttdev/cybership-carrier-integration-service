import { Injectable } from '@nestjs/common';
import { ZodError } from 'zod';
import { CarrierServiceError } from '../../common/errors/carrier-service.error';
import { CarrierRegistryService } from '../../infrastructure/carrier/carrier-registry.service';
import { rateRequestSchema, rateQuoteSchema } from '../../domain/shipping/shipping.schemas';
import type { RateQuote, RateRequest } from '../../domain/shipping/shipping.types';

@Injectable()
export class RateShoppingService {
  constructor(private readonly carrierRegistryService: CarrierRegistryService) {}

  async getRates(input: unknown): Promise<RateQuote[]> {
    const request = this.validateInput(input);
    const carrierHandler = this.carrierRegistryService.getHandler<RateRequest, RateQuote[]>(
      request.carrier,
      'rate-shop',
    );
    const quotes = await carrierHandler.execute(request);
    return this.validateOutput(quotes);
  }

  private validateInput(input: unknown): RateRequest {
    try {
      return rateRequestSchema.parse(input);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new CarrierServiceError(
          'INPUT_VALIDATION_FAILED',
          'Rate request validation failed.',
          {
            operation: 'rate-shopping',
            retryable: false,
            context: { issues: error.issues },
          },
          error,
        );
      }

      throw error;
    }
  }

  private validateOutput(quotes: unknown): RateQuote[] {
    try {
      return rateQuoteSchema.array().parse(quotes);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new CarrierServiceError(
          'RESPONSE_VALIDATION_FAILED',
          'Normalized rate response is invalid.',
          {
            operation: 'rate-shopping',
            retryable: false,
            context: { issues: error.issues },
          },
          error,
        );
      }
      throw error;
    }
  }
}
