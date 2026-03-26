# Cybership Carrier Integration Service

TypeScript/NestJS backend module that integrates UPS Rating API and exposes normalized rate shopping.

## What this project implements

- UPS OAuth2 client credentials flow (token acquisition + in-memory cache + transparent refresh on expiry).
- Rate shopping that accepts internal domain models and returns normalized quotes.
- Runtime validation (Zod) for incoming requests, UPS responses, and normalized outputs.
- Structured error model for validation, auth, network, timeout, rate limiting, and UPS 4xx/5xx failures.
- Extensible architecture so additional carriers and operations can be added without rewriting UPS logic.
- Integration tests with realistic stubbed UPS payloads, covering success + auth lifecycle + failure paths.

## Architecture decisions

- `RateShoppingService` is the application-layer entry point and does not know UPS request/response shapes.
- `CarrierRegistryService` resolves handlers via `(carrier, operation)` and `CarrierOperationHandler` contracts.
- `CarrierModule` assembles carrier handlers declaratively, so adding a new carrier follows the same registration pattern.
- `UpsRateService` handles UPS-specific rate operation only; `UpsAuthService` owns token lifecycle.
- HTTP is abstracted via `HttpClient` so tests can stub transport without mocking internals.
- `CarrierServiceError` is used across the service boundary and translated into HTTP responses by a global exception filter.

## Project structure

- `src/domain` pure domain models and validation schemas.
- `src/application` use cases and orchestration logic.
- `src/infrastructure` carrier adapters, HTTP clients, time providers, and registries.
- `src/presentation` transport layer controllers.
- `src/modules` Nest composition modules that wire the layers together.
- `src/config` centralized config service and env validation.
- `src/common` shared cross-cutting errors and exception filters.
- `test` integration/e2e tests using stubbed HTTP and realistic UPS payloads.

## Required environment variables

Copy `.env.example` to `.env` and fill values:

- `PORT`
- `NODE_ENV`
- `UPS_CLIENT_ID`
- `UPS_CLIENT_SECRET`
- `UPS_BASE_URL`
- `UPS_AUTH_PATH`
- `UPS_RATING_PATH`
- `UPS_REQUEST_TIMEOUT_MS`
- `LOG_LEVEL`

No live UPS credentials are required to run tests.

## Run

```bash
npm install
npm run test:e2e
npm run start:dev
```

## Example API usage

`POST /shipping/rates`

```json
{
  "carrier": "ups",
  "shipper": {
    "name": "Sender",
    "addressLine1": "123 Origin St",
    "city": "Austin",
    "stateProvinceCode": "TX",
    "postalCode": "78701",
    "countryCode": "US"
  },
  "recipient": {
    "name": "Receiver",
    "addressLine1": "500 Market St",
    "city": "San Francisco",
    "stateProvinceCode": "CA",
    "postalCode": "94105",
    "countryCode": "US"
  },
  "packages": [
    {
      "dimensions": { "length": 12, "width": 10, "height": 8, "unit": "IN" },
      "weight": { "value": 5, "unit": "LBS" }
    }
  ]
}
```

## What I would improve with more time

- Add additional carrier implementation (FedEx) to demonstrate multi-carrier registration in practice.
- Introduce operation-level abstraction (e.g. labels, tracking) with shared carrier capability contracts.
