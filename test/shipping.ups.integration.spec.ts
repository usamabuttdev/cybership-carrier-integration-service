import { CarrierServiceError } from '../src/common/errors/carrier-service.error';
import type {
  HttpClient,
  HttpRequest,
  HttpResponse,
} from '../src/infrastructure/http/http-client.interface';
import type { TimeProvider } from '../src/infrastructure/time/time-provider.interface';
import { CarrierRegistryService } from '../src/infrastructure/carrier/carrier-registry.service';
import { UpsAuthService } from '../src/infrastructure/carrier/ups/ups-auth.service';
import { UpsRateService } from '../src/infrastructure/carrier/ups/ups-rate.service';
import { RateShoppingService } from '../src/application/shipping/rate-shopping.service';
import { AppConfigService } from '../src/config/app-config.service';
import type { ConfigService } from '@nestjs/config';

class FakeTimeProvider implements TimeProvider {
  constructor(private current: Date) {}

  now(): Date {
    return this.current;
  }

  advanceMs(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

type Handler = (request: HttpRequest) => Promise<HttpResponse>;

class StubHttpClient implements HttpClient {
  public readonly requests: HttpRequest[] = [];
  private readonly handlers = new Map<string, Handler[]>();

  on(url: string, handler: Handler): void {
    const list = this.handlers.get(url) ?? [];
    list.push(handler);
    this.handlers.set(url, list);
  }

  async send<TBody>(request: HttpRequest): Promise<HttpResponse<TBody>> {
    this.requests.push(request);
    const queue = this.handlers.get(request.url);

    if (!queue || queue.length === 0) {
      throw new Error(`No handler registered for URL: ${request.url}`);
    }

    const handler = queue.shift()!;
    return (await handler(request)) as HttpResponse<TBody>;
  }
}

describe('ShippingService UPS integration (stubbed HTTP)', () => {
  const baseRequest = {
    carrier: 'ups' as const,
    shipper: {
      name: 'Sender',
      addressLine1: '123 Origin St',
      city: 'Austin',
      stateProvinceCode: 'TX',
      postalCode: '78701',
      countryCode: 'US',
    },
    recipient: {
      name: 'Receiver',
      addressLine1: '500 Market St',
      city: 'San Francisco',
      stateProvinceCode: 'CA',
      postalCode: '94105',
      countryCode: 'US',
    },
    packages: [
      {
        dimensions: { length: 12, width: 10, height: 8, unit: 'IN' as const },
        weight: { value: 5, unit: 'LBS' as const },
      },
    ],
  };

  const envBackup = { ...process.env };
  const baseUrl = 'https://onlinetools.ups.com';
  const authPath = '/security/v1/oauth/token';
  const ratingPath = '/api/rating/v2403/Shop';

  const oauthUrl = `${baseUrl}${authPath}`;
  const rateUrl = `${baseUrl}${ratingPath}`;

  let httpClient: StubHttpClient;
  let timeProvider: FakeTimeProvider;
  let shippingService: RateShoppingService;

  beforeEach(() => {
    process.env.UPS_CLIENT_ID = 'client-id';
    process.env.UPS_CLIENT_SECRET = 'client-secret';
    process.env.UPS_BASE_URL = baseUrl;
    process.env.UPS_AUTH_PATH = authPath;
    process.env.UPS_RATING_PATH = ratingPath;
    process.env.UPS_REQUEST_TIMEOUT_MS = '5000';

    httpClient = new StubHttpClient();
    timeProvider = new FakeTimeProvider(new Date('2026-01-01T00:00:00.000Z'));

    const appConfigService = new AppConfigService({
      get: (key: string) => process.env[key],
    } as unknown as ConfigService);
    const authService = new UpsAuthService(httpClient, timeProvider, appConfigService);
    const upsService = new UpsRateService(httpClient, authService, appConfigService);

    const registry = new CarrierRegistryService();
    registry.register(upsService);

    shippingService = new RateShoppingService(registry);
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in envBackup)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, envBackup);
  });

  it('builds UPS payload and normalizes successful response', async () => {
    httpClient.on(oauthUrl, async () => ({
      status: 200,
      headers: {},
      body: { access_token: 'token-1', token_type: 'Bearer', expires_in: 3600 },
    }));

    httpClient.on(rateUrl, async () => ({
      status: 200,
      headers: {},
      body: {
        RateResponse: {
          RatedShipment: [
            {
              Service: { Code: '03', Description: 'UPS Ground' },
              TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '24.56' },
            },
          ],
        },
      },
    }));

    const quotes = await shippingService.getRates(baseRequest);

    expect(httpClient.requests[1]).toMatchObject({
      method: 'POST',
      url: rateUrl,
      headers: {
        Authorization: 'Bearer token-1',
      },
      body: {
        RateRequest: {
          Shipment: {
            Shipper: expect.any(Object),
            ShipTo: expect.any(Object),
            Package: expect.any(Array),
          },
        },
      },
    });

    expect(quotes[0]).toMatchObject({
      carrier: 'ups',
      serviceCode: '03',
    });
  });

  it('reuses token and refreshes on expiry', async () => {
    httpClient.on(oauthUrl, async () => ({
      status: 200,
      headers: {},
      body: { access_token: 'token-a', token_type: 'Bearer', expires_in: 10 },
    }));

    httpClient.on(oauthUrl, async () => ({
      status: 200,
      headers: {},
      body: { access_token: 'token-b', token_type: 'Bearer', expires_in: 3600 },
    }));

    for (let i = 0; i < 3; i++) {
      httpClient.on(rateUrl, async () => ({
        status: 200,
        headers: {},
        body: {
          RateResponse: {
            RatedShipment: {
              Service: { Code: '03', Description: 'UPS Ground' },
              TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '15.00' },
            },
          },
        },
      }));
    }

    await shippingService.getRates(baseRequest);
    timeProvider.advanceMs(1000);
    await shippingService.getRates(baseRequest);
    timeProvider.advanceMs(6001);
    await shippingService.getRates(baseRequest);

    const authHeaders = httpClient.requests
      .filter((r) => r.url === rateUrl)
      .map((r) => r.headers?.Authorization);

    expect(authHeaders).toEqual([
      'Bearer token-a',
      'Bearer token-a',
      'Bearer token-b',
    ]);
  });

  it('maps 4xx/5xx errors into structured errors', async () => {
    httpClient.on(oauthUrl, async () => ({
      status: 200,
      headers: {},
      body: { access_token: 'token', token_type: 'Bearer', expires_in: 3600 },
    }));

    httpClient.on(rateUrl, async () => ({
      status: 500,
      headers: {},
      body: {},
    }));

    await expect(shippingService.getRates(baseRequest)).rejects.toMatchObject({
      code: 'CARRIER_UNAVAILABLE',
    });
  });

  it('throws validation error for invalid request', async () => {
    await expect(shippingService.getRates({} as any)).rejects.toMatchObject({
      code: 'INPUT_VALIDATION_FAILED',
    });
  });

  it('handles network timeout gracefully', async () => {
    httpClient.on(oauthUrl, async () => ({
      status: 200,
      headers: {},
      body: { access_token: 'token', token_type: 'Bearer', expires_in: 3600 },
    }));

    httpClient.on(rateUrl, async () => {
      throw new Error('HTTP_TIMEOUT');
    });

    await expect(shippingService.getRates(baseRequest)).rejects.toMatchObject({
      code: 'NETWORK_TIMEOUT',
    });
  });
});
