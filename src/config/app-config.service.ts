import { Injectable, type LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface UpsApiConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  authPath: string;
  ratingPath: string;
  requestTimeoutMs: number;
}

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService) {}

  getPort(): number {
    return Number(this.configService.get('PORT') ?? 3000);
  }

  getLogLevels(): LogLevel[] {
    const configuredLevel = (this.configService.get('LOG_LEVEL') ?? 'info') as LogLevel;
    const levelsByThreshold: Record<LogLevel, LogLevel[]> = {
      error: ['error'],
      fatal: ['error', 'fatal'],
      warn: ['error', 'warn'],
      log: ['error', 'warn', 'log'],
      debug: ['error', 'warn', 'log', 'debug'],
      verbose: ['error', 'warn', 'log', 'debug', 'verbose'],
    };

    const normalizedLevel = this.normalizeLogLevel(configuredLevel);
    return levelsByThreshold[normalizedLevel];
  }

  getUpsApiConfig(): UpsApiConfig {
    return {
      clientId: this.getRequired('UPS_CLIENT_ID'),
      clientSecret: this.getRequired('UPS_CLIENT_SECRET'),
      baseUrl: this.getRequired('UPS_BASE_URL'),
      authPath: this.getRequired('UPS_AUTH_PATH'),
      ratingPath: this.getRequired('UPS_RATING_PATH'),
      requestTimeoutMs: Number(this.configService.get('UPS_REQUEST_TIMEOUT_MS') ?? 10000),
    };
  }

  private getRequired(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value || value.trim().length === 0) {
      throw new Error(`Missing required configuration: ${key}`);
    }
    return value;
  }

  private normalizeLogLevel(level: string): LogLevel {
    if (level === 'info') {
      return 'log';
    }
    if (level === 'trace') {
      return 'verbose';
    }
    return level as LogLevel;
  }
}
