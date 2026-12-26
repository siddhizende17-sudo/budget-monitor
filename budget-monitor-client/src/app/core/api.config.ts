const configuredApiUrl = typeof document === 'undefined'
  ? undefined
  : document.querySelector<HTMLMetaElement>('meta[name="budget-api-url"]')?.content;
const isLocalDevelopment = typeof window !== 'undefined'
  && ['localhost', '127.0.0.1'].includes(window.location.hostname);
const defaultApiUrl = isLocalDevelopment ? 'http://localhost:5001/api/v1' : '/api/v1';

export const API_BASE_URL = (configuredApiUrl || defaultApiUrl).replace(/\/+$/, '');
