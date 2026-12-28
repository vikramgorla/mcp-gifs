import { MemoryCache } from './cache.js';
import { createHttpApp } from './app.js';
import { clientIpFromHeaders, memoryLimitersFromEnv } from './limit.js';

/**
 * Node.js runtime (the Vercel default). `maxDuration` is honored here;
 * the Edge runtime ignores it and always allows a 300 s stream.
 *
 * Worst-case legitimate `search_gifs` (`source=auto`, KLIPY miss, multi-word
 * query): KLIPY 5 s + Commons strict 18 s (8 s timeout, one retry after at
 * most 2 s) + Commons relaxed 18 s + Openverse 2 s + Commons frame-count
 * check 18 s = 61 s. 90 s leaves margin for cold start and JSON work and
 * stays well below the 300 s Hobby default.
 */
export const config = { maxDuration: 90 };

const cache = new MemoryCache();

/**
 * In-memory per-IP and global limiters are off by default (RATE_LIMIT_PER_IP
 * and RATE_LIMIT_GLOBAL unset or 0). The public Vercel deployment does not
 * set those variables; the only limit there is the Vercel Firewall rule
 * `mcp-rate-limit` (path prefix `/mcp`, fixed window of 60 s, 60 requests
 * per IP, HTTP 429 when exceeded). Self-hosters on other platforms can
 * opt in by setting those env vars to a positive requests-per-60s value.
 */
const app = createHttpApp({
  cache,
  cacheTtlSeconds: 600,
  klipyApiKey: process.env.KLIPY_API_KEY || undefined,
  ...memoryLimitersFromEnv(),
  clientIp: clientIpFromHeaders,
});

export default {
  fetch: (request: Request) => app.fetch(request),
};
