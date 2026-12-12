import axios from 'axios';

export const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  if (import.meta.env.DEV) return 'http://localhost:5000';
  return window.location.origin;
};

export const api = axios.create({
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const baseUrl = getApiBaseUrl();
  if (config.url && config.url.startsWith('/')) {
    config.url = `${baseUrl}${config.url}`;
  } else if (config.url && config.url.startsWith('http://localhost:5000')) {
    config.url = config.url.replace('http://localhost:5000', baseUrl);
  }
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function setupGlobalFetchRewrite(): void {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const baseUrl = getApiBaseUrl();
    let url = input;

    if (typeof input === 'string' && input.startsWith('http://localhost:5000')) {
      url = input.replace('http://localhost:5000', baseUrl);
    } else if (input instanceof URL && input.href.startsWith('http://localhost:5000')) {
      url = new URL(input.href.replace('http://localhost:5000', baseUrl));
    } else if (input instanceof Request && input.url.startsWith('http://localhost:5000')) {
      url = new Request(input.url.replace('http://localhost:5000', baseUrl), input);
    }

    return originalFetch(url, init);
  };
}
