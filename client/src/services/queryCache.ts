import type { AxiosResponse } from 'axios';
import { api } from './api';

const CACHE_TTL_MS = 20_000;
const responseCache = new Map<string, { expiresAt: number; response: AxiosResponse<unknown> }>();
const inFlightRequests = new Map<string, Promise<AxiosResponse<unknown>>>();
let cacheVersion = 0;

function cacheKey(url: string): string {
  // Private endpoints must never reuse another signed-in account's response.
  let userId = 'guest';
  try {
    userId = JSON.parse(localStorage.getItem('user') || 'null')?._id || 'guest';
  } catch {
    // Treat invalid saved auth data as an anonymous cache partition.
  }
  return `${userId}:${url}`;
}

export function clearApiQueryCache(): void {
  cacheVersion += 1;
  responseCache.clear();
  inFlightRequests.clear();
}

api.interceptors.response.use((response) => {
  if ((response.config.method || 'get').toLowerCase() !== 'get') clearApiQueryCache();
  return response;
});

export async function cachedGet<T = any>(url: string): Promise<AxiosResponse<T>> {
  const key = cacheKey(url);
  const now = Date.now();
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > now) return cached.response as AxiosResponse<T>;
  if (cached) responseCache.delete(key);

  const pending = inFlightRequests.get(key);
  if (pending) return pending as Promise<AxiosResponse<T>>;

  const requestVersion = cacheVersion;
  const request = api.get<T>(url).then((response) => {
    if (requestVersion === cacheVersion) {
      responseCache.set(key, { response, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return response;
  }).finally(() => {
    if (inFlightRequests.get(key) === request) inFlightRequests.delete(key);
  });

  inFlightRequests.set(key, request as Promise<AxiosResponse<unknown>>);
  return request;
}
