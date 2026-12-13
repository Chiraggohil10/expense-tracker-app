import { API_BASE_URL } from '@env';

// Configured via mobile/.env (API_BASE_URL)
export const DEFAULT_API_URL = (API_BASE_URL || 'http://192.168.0.100:5000')
  .trim()
  .replace(/\/+$/, '');

export function getApiBaseUrl() {
  return DEFAULT_API_URL;
}
