import { Inject, Injectable } from '@nestjs/common';
import { ZodError } from 'zod';
import { AppConfigService } from '../../../config/app-config.service';
import { CarrierServiceError } from '../../../common/errors/carrier-service.error';
import type { HttpClient } from '../../http/http-client.interface';
import type { TimeProvider } from '../../time/time-provider.interface';
import { HTTP_CLIENT, TIME_PROVIDER } from './ups.tokens';
import { upsOAuthTokenResponseSchema } from './ups.schemas';
import { resolveUpsUrl } from './ups-url.util';

interface CachedToken {
  token: string;
  expiresAtEpochMs: number;
}

@Injectable()
export class UpsAuthService {
  private cachedToken?: CachedToken;

  constructor(
    @Inject(HTTP_CLIENT) private readonly httpClient: HttpClient,
    @Inject(TIME_PROVIDER) private readonly timeProvider: TimeProvider,
    private readonly appConfigService: AppConfigService,
  ) {}

  async getAccessToken(): Promise<string> {
    if (this.isTokenValid()) {
      return this.cachedToken!.token;
    }

    const config = this.appConfigService.getUpsApiConfig();
    const tokenUrl = resolveUpsUrl(config.baseUrl, config.authPath);
    const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');

    const response = await this.httpClient.send({
      method: 'POST',
      url: tokenUrl,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${basicAuth}`,
      },
      body: 'grant_type=client_credentials',
      timeoutMs: config.requestTimeoutMs,
    });

    if (response.status >= 400) {
      throw new CarrierServiceError('AUTH_FAILED', 'UPS token request failed.', {
        carrier: 'ups',
        operation: 'oauth-token',
        statusCode: response.status,
        retryable: response.status >= 500 || response.status === 429,
      });
    }

    try {
      const parsed = upsOAuthTokenResponseSchema.parse(response.body);
      this.cachedToken = {
        token: parsed.access_token,
        expiresAtEpochMs: this.timeProvider.now().getTime() + parsed.expires_in * 1000,
      };
      return parsed.access_token;
    } catch (error) {
      if (error instanceof ZodError) {
        throw new CarrierServiceError(
          'AUTH_RESPONSE_INVALID',
          'UPS token response did not match expected schema.',
          {
            carrier: 'ups',
            operation: 'oauth-token',
            retryable: false,
            context: { issues: error.issues },
          },
          error,
        );
      }
      throw error;
    }
  }

  private isTokenValid(): boolean {
    if (!this.cachedToken) {
      return false;
    }

    const refreshBufferMs = 5000;
    return this.cachedToken.expiresAtEpochMs - refreshBufferMs > this.timeProvider.now().getTime();
  }
}
