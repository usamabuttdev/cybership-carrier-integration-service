import { Injectable } from '@nestjs/common';
import axios, { AxiosError } from 'axios';
import type { HttpClient, HttpRequest, HttpResponse } from './http-client.interface';

@Injectable()
export class AxiosHttpClientService implements HttpClient {
  async send<TBody = unknown>(request: HttpRequest): Promise<HttpResponse<TBody>> {
    try {
      const response = await axios.request<TBody>({
        method: request.method,
        url: request.url,
        headers: request.headers,
        params: request.query,
        data: request.body,
        timeout: request.timeoutMs,
        validateStatus: () => true,
      });

      return {
        status: response.status,
        headers: this.normalizeHeaders(response.headers),
        body: response.data,
      };
    } catch (error) {
      throw this.mapAxiosError(error);
    }
  }

  private mapAxiosError(error: unknown): Error {
    if (error instanceof AxiosError) {
      if (error.code === 'ECONNABORTED') {
        return new Error('HTTP_TIMEOUT', { cause: error });
      }
      return new Error('HTTP_CLIENT_ERROR', { cause: error });
    }

    return error instanceof Error ? error : new Error('Unknown HTTP error');
  }

  private normalizeHeaders(
    headers: Record<string, unknown>,
  ): Record<string, string | string[] | undefined> {
    const normalized: Record<string, string | string[] | undefined> = {};

    for (const [key, value] of Object.entries(headers)) {
      if (typeof value === 'string' || Array.isArray(value)) {
        normalized[key] = value;
      } else if (value === null || value === undefined) {
        normalized[key] = undefined;
      } else {
        normalized[key] = String(value);
      }
    }

    return normalized;
  }
}
