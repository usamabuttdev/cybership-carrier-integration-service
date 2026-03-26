import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  UPS_CLIENT_ID: z.string().trim().min(1),
  UPS_CLIENT_SECRET: z.string().trim().min(1),
  UPS_BASE_URL: z.string().trim().url(),
  UPS_AUTH_PATH: z.string().trim().min(1),
  UPS_RATING_PATH: z.string().trim().min(1),
  UPS_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  return envSchema.parse(env);
}
