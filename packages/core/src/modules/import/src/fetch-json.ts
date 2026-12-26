// One JSON request to an analytics server the user named, for the importers
// that page through another product's API.

import { BlockedUrlError, safeFetch } from '@flarepanel/shared/server';

const MAX_ATTEMPTS = 6;
const REQUEST_TIMEOUT_MS = 60_000;
/** One page of events; a page larger than this is not an events page. */
const MAX_PAGE_BYTES = 64 * 1024 * 1024;
const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 60_000;
/** OpenPanel counts requests per ten seconds and sends no Retry-After. */
const RATE_LIMIT_WAIT_MS = 10_000;
const TOO_MANY_REQUESTS = 429;
const MAX_ERROR_TEXT = 200;
const LINES_PER_CHUNK = 500;

export type FetchPage = typeof safeFetch;

export interface FetchJsonOptions {
  /** Named in error messages, e.g. `OpenPanel`. */
  source: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  /** Tests: the network and the clock. */
  fetchPage?: FetchPage;
  sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function retryDelay(
  status: number,
  headers: Headers | null,
  attempt: number
): number {
  if (status === TOO_MANY_REQUESTS) {
    const seconds = Number(headers?.get('retry-after'));
    return seconds > 0
      ? Math.min(seconds * 1000, MAX_RETRY_MS)
      : RATE_LIMIT_WAIT_MS;
  }
  return Math.min(FIRST_RETRY_MS * 2 ** (attempt - 1), MAX_RETRY_MS);
}

/**
 * Reads one JSON document, waiting out rate limits and brief server errors.
 * The address is the user's, so it goes through `safeFetch`.
 */
export async function fetchJson(
  url: string,
  options: FetchJsonOptions
): Promise<unknown> {
  const fetchPage = options.fetchPage ?? safeFetch;
  const sleep = options.sleep ?? wait;
  for (let attempt = 1; ; attempt++) {
    let response: Awaited<ReturnType<FetchPage>>;
    try {
      response = await fetchPage(url, {
        method: options.method,
        headers: options.headers,
        body: options.body,
        timeoutMs: REQUEST_TIMEOUT_MS,
        maxBytes: MAX_PAGE_BYTES,
        // A redirect would carry the credentials to another address.
        followRedirects: false,
      });
    } catch (error) {
      if (error instanceof BlockedUrlError || attempt >= MAX_ATTEMPTS) {
        throw error;
      }
      await sleep(retryDelay(0, null, attempt));
      continue;
    }
    const { status } = response;
    const text = response.body.toString('utf8');
    if (status >= 200 && status < 300) {
      try {
        return JSON.parse(text);
      } catch {
        throw new Error(
          `${options.source} did not answer with JSON. Check the address.`
        );
      }
    }
    if (status >= 300 && status < 400) {
      throw new Error(
        `${options.source} redirected the request. Use its final address.`
      );
    }
    const retryable = status === TOO_MANY_REQUESTS || status >= 500;
    if (!retryable || attempt >= MAX_ATTEMPTS) {
      throw new Error(
        `${options.source} answered ${status}: ${text.slice(0, MAX_ERROR_TEXT)}`
      );
    }
    await sleep(retryDelay(status, response.headers, attempt));
  }
}

/** Records as JSON lines, produced only as fast as they are read. */
export function jsonLines(records: AsyncIterable<unknown>): Response {
  const encoder = new TextEncoder();
  const iterator = records[Symbol.asyncIterator]();
  return new Response(
    new ReadableStream<Uint8Array>({
      async pull(controller) {
        let chunk = '';
        for (let count = 0; count < LINES_PER_CHUNK; count++) {
          const next = await iterator.next();
          if (next.done) {
            if (chunk) {
              controller.enqueue(encoder.encode(chunk));
            }
            controller.close();
            return;
          }
          chunk += `${JSON.stringify(next.value)}\n`;
        }
        controller.enqueue(encoder.encode(chunk));
      },
      async cancel() {
        await iterator.return?.();
      },
    })
  );
}
