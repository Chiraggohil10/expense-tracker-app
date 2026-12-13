import { API_BASE_URL } from '@env';

// Configured via mobile/.env (API_BASE_URL)
export const DEFAULT_API_URL = (
  API_BASE_URL || 'https://expense-tracker-backend-9rbs.onrender.com'
)
  .trim()
  .replace(/\/+$/, '');

export function getApiBaseUrl() {
  return DEFAULT_API_URL;
}
