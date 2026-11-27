import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SERVER_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

export const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${SERVER_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ss_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Unwrap data and normalize errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        localStorage.removeItem('ss_token');
      }
    }
    const message = error.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

// Helper using native Fetch API for streamed file downloads (receipts & CSV)
const downloadStreamedFile = async (endpoint, fallbackFilename) => {
  const token = localStorage.getItem('ss_token');
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    let errMsg = 'Download failed';
    try {
      const data = await response.json();
      if (data?.message) errMsg = data.message;
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ── Properties ──────────────────────────────────────────────
export const propertyAPI = {
  getAll: (params = {}) => api.get('/properties', { params }),
  getFeatured: () => api.get('/properties/featured'),
  getCities: () => api.get('/properties/cities'),
  getById: (id) => api.get(`/properties/${id}`),
  checkAvail: (id, checkIn, checkOut) =>
    api.get(`/properties/${id}/availability`, { params: { checkIn, checkOut } }),
  create: (data) => api.post('/properties', data),
  update: (id, data) => api.put(`/properties/${id}`, data),
  delete: (id) => api.delete(`/properties/${id}`),
  getAdminStats: () => api.get('/properties/admin/stats'),
  uploadImages: (files, onProgress) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('images', file));
    return api.post('/properties/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });
  },
  getReviews: (propertyId) => api.get(`/properties/${propertyId}/reviews`),
  addReview: (propertyId, data) => api.post(`/properties/${propertyId}/reviews`, data),
  deleteReview: (propertyId, reviewId) => api.delete(`/properties/${propertyId}/reviews/${reviewId}`),
};

// ── Auth ─────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.patch('/auth/password', data),
  getUsers: (params = {}) => api.get('/auth/users', { params }),
};

// ── Bookings ─────────────────────────────────────────────────
export const bookingAPI = {
  getAll: (params = {}) => api.get('/bookings', { params }),
  getMy: (params = {}) => api.get('/bookings/my', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  create: (data) => api.post('/bookings', data),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`),
  updateStatus: (id, data) => api.patch(`/bookings/${id}/status`, data),
  downloadReceipt: (id, reference) =>
    downloadStreamedFile(`/bookings/${id}/receipt`, `receipt-${reference || id}.txt`),
  exportCsv: () =>
    downloadStreamedFile('/bookings/export/csv', 'staysphere-bookings.csv'),
};

// ── System & Audit Diagnostics ───────────────────────────────
export const systemAPI = {
  getMetrics: () => api.get('/system/metrics'),
};

export default api;
