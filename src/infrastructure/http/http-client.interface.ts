export interface HttpRequest {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  timeoutMs?: number;
}

export interface HttpResponse<TBody = unknown> {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: TBody;
}

export interface HttpClient {
  send<TBody = unknown>(request: HttpRequest): Promise<HttpResponse<TBody>>;
}
