import type { IncomingMessage, ServerResponse } from 'node:http';

export class RequestBodyTooLargeError extends Error {
  constructor() { super('The request body exceeds the configured limit.'); }
}

export async function toFetchRequest(request: IncomingMessage, origin: string,
  maxBodyBytes: number): Promise<Request> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) for (const item of value) headers.append(key, item);
    else if (value !== undefined) headers.set(key, value);
  }
  const declaredLength = Number(headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) throw new RequestBodyTooLargeError();
  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const chunks: Buffer[] = [];
    let byteLength = 0;
    for await (const chunk of request) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      byteLength += buffer.byteLength;
      if (byteLength > maxBodyBytes) throw new RequestBodyTooLargeError();
      chunks.push(buffer);
    }
    body = Uint8Array.from(Buffer.concat(chunks)).buffer;
  }
  return new Request(new URL(request.url ?? '/', origin), {
    method: request.method,
    headers,
    body,
  });
}

export async function writeFetchResponse(response: Response, target: ServerResponse,
  headOnly = false): Promise<void> {
  target.statusCode = response.status;
  for (const [key, value] of response.headers) if (key.toLowerCase() !== 'set-cookie')
    target.setHeader(key, value);
  const cookies = response.headers.getSetCookie();
  if (cookies.length) target.setHeader('set-cookie', cookies);
  target.end(headOnly ? undefined : Buffer.from(await response.arrayBuffer()));
}

export function writeJson(target: ServerResponse, status: number, body: unknown): void {
  target.statusCode = status;
  target.setHeader('content-type', 'application/json; charset=utf-8');
  target.setHeader('cache-control', 'no-store');
  target.end(JSON.stringify(body));
}
