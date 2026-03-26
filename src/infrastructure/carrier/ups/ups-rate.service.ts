import { Inject, Injectable } from '@nestjs/common';
import { ZodError } from 'zod';
import { AppConfigService } from '../../../config/app-config.service';
import { CarrierServiceError } from '../../../common/errors/carrier-service.error';
import type { CarrierRateHandler } from '../../../domain/carrier/carrier-operation-handler.interface';
import type { RateQuote, RateRequest } from '../../../domain/shipping/shipping.types';
import type { HttpClient } from '../../http/http-client.interface';
import { HTTP_CLIENT } from './ups.tokens';
import { UpsAuthService } from './ups-auth.service';
import { mapRateRequestToUpsPayload, mapUpsResponseToRateQuotes } from './ups.mapper';
import { upsRateResponseSchema } from './ups.schemas';
import { resolveUpsUrl } from './ups-url.util';

@Injectable()
export class UpsRateService implements CarrierRateHandler {
  readonly carrier = 'ups' as const;
  readonly operation = 'rate-shop' as const;

  constructor(
    @Inject(HTTP_CLIENT) private readonly httpClient: HttpClient,
    private readonly authService: UpsAuthService,
    private readonly appConfigService: AppConfigService,
  ) {}

  async execute(request: RateRequest): Promise<RateQuote[]> {
    const config = this.appConfigService.getUpsApiConfig();
    const ratingUrl = resolveUpsUrl(config.baseUrl, config.ratingPath);
    const token = await this.authService.getAccessToken();
    const payload = mapRateRequestToUpsPayload(request);

    let response;
    try {
      response = await this.httpClient.send({
        method: 'POST',
        url: ratingUrl,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: payload,
        timeoutMs: config.requestTimeoutMs,
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'HTTP_TIMEOUT') {
        throw new CarrierServiceError(
          'NETWORK_TIMEOUT',
          'UPS rate request timed out.',
          { carrier: 'ups', operation: 'rate-shopping', retryable: true },
          error,
        );
      }

      throw new CarrierServiceError(
        'NETWORK_ERROR',
        'UPS rate request failed due to a network error.',
        { carrier: 'ups', operation: 'rate-shopping', retryable: true },
        error,
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new CarrierServiceError('AUTH_FAILED', 'UPS rejected access token.', {
        carrier: 'ups',
        operation: 'rate-shopping',
        statusCode: response.status,
        retryable: true,
      });
    }

    if (response.status === 429) {
      throw new CarrierServiceError(
        'RATE_LIMITED',
        'UPS rate limit reached. Retry later.',
        {
          carrier: 'ups',
          operation: 'rate-shopping',
          statusCode: response.status,
          retryable: true,
        },
      );
    }

    if (response.status >= 500) {
      throw new CarrierServiceError(
        'CARRIER_UNAVAILABLE',
        'UPS is temporarily unavailable.',
        {
          carrier: 'ups',
          operation: 'rate-shopping',
          statusCode: response.status,
          retryable: true,
        },
      );
    }

    if (response.status >= 400) {
      throw new CarrierServiceError(
        'CARRIER_BAD_REQUEST',
        'UPS rejected the rate request.',
        {
          carrier: 'ups',
          operation: 'rate-shopping',
          statusCode: response.status,
          retryable: false,
          context: { responseBody: response.body },
        },
      );
    }

    try {
      const parsed = upsRateResponseSchema.parse(response.body);
      return mapUpsResponseToRateQuotes(parsed);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new CarrierServiceError(
          'RESPONSE_VALIDATION_FAILED',
          'UPS rate response was malformed.',
          {
            carrier: 'ups',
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
