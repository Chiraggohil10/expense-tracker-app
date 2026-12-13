import apiClient from './client';

export const authApi = {
  register: (payload) => apiClient.post('/api/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/api/auth/login', payload).then((r) => r.data),
  me: () => apiClient.get('/api/auth/me').then((r) => r.data),
  users: () => apiClient.get('/api/auth/users').then((r) => r.data),
};

export const businessApi = {
  list: () => apiClient.get('/api/businesses').then((r) => r.data),
  create: (payload) => apiClient.post('/api/businesses', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/api/businesses/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/businesses/${id}`).then((r) => r.data),
};

export const expenseNameApi = {
  list: (params) => apiClient.get('/api/expense-names', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/api/expense-names', payload).then((r) => r.data),
  update: (id, payload) =>
    apiClient.put(`/api/expense-names/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/expense-names/${id}`).then((r) => r.data),
};

export const expenseApi = {
  list: (params) => apiClient.get('/api/expenses', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/api/expenses', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/api/expenses/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/expenses/${id}`).then((r) => r.data),
};

export const incomeApi = {
  list: (params) => apiClient.get('/api/incomes', { params }).then((r) => r.data),
  preview: (payload) =>
    apiClient.post('/api/incomes/preview', payload).then((r) => r.data),
  create: (payload) => apiClient.post('/api/incomes', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/api/incomes/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/incomes/${id}`).then((r) => r.data),
};

export const reportApi = {
  dashboard: (params) =>
    apiClient.get('/api/reports/dashboard', { params }).then((r) => r.data),
  summaryBundle: (params) =>
    apiClient.get('/api/reports/summary-bundle', { params }).then((r) => r.data),
  businessSummary: (params) =>
    apiClient.get('/api/reports/business-summary', { params }).then((r) => r.data),
  userSummary: (params) =>
    apiClient.get('/api/reports/user-summary', { params }).then((r) => r.data),
  dateSummary: (params) =>
    apiClient.get('/api/reports/date-summary', { params }).then((r) => r.data),
  pdfData: (params) =>
    apiClient.get('/api/reports/pdf-data', { params }).then((r) => r.data),
};

export const auditApi = {
  list: (params) => apiClient.get('/api/audit-logs', { params }).then((r) => r.data),
};

export const adminApi = {
  users: () => apiClient.get('/api/admin/users').then((r) => r.data),
  businesses: () => apiClient.get('/api/admin/businesses').then((r) => r.data),
  expenses: (params) => apiClient.get('/api/admin/expenses', { params }).then((r) => r.data),
  incomes: (params) => apiClient.get('/api/admin/incomes', { params }).then((r) => r.data),
  reports: (params) => apiClient.get('/api/admin/reports', { params }).then((r) => r.data),
};
