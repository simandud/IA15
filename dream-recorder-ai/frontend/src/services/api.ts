import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const response = await axios.post(`${API_URL}/auth/refresh`, {}, {
          withCredentials: true,
        });

        const { accessToken } = response.data.data;
        useAuthStore.getState().login(response.data.data.user, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// API Services
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: any) => api.post('/auth/reset-password', data),
  verifyEmail: (token: string) => api.get(`/auth/verify-email?token=${token}`),
};

export const dreamAPI = {
  createDream: (data: any) => api.post('/dreams', data),
  getDreams: (params?: any) => api.get('/dreams', { params }),
  getDreamById: (id: string) => api.get(`/dreams/${id}`),
  updateDream: (id: string, data: any) => api.put(`/dreams/${id}`, data),
  deleteDream: (id: string) => api.delete(`/dreams/${id}`),
  likeDream: (id: string) => api.post(`/dreams/${id}/like`),
  saveDream: (id: string) => api.post(`/dreams/${id}/save`),
  analyzeDream: (id: string) => api.post(`/dreams/${id}/analyze`),
  generateVideo: (id: string, data?: any) => api.post(`/dreams/${id}/generate-video`, data),
  getStatistics: () => api.get('/dreams/statistics'),
  getPublicFeed: (params?: any) => api.get('/dreams/feed', { params }),
};

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  getUserById: (id: string) => api.get(`/users/${id}`),
  followUser: (id: string) => api.post(`/users/${id}/follow`),
  unfollowUser: (id: string) => api.post(`/users/${id}/unfollow`),
  getFollowers: (id: string) => api.get(`/users/${id}/followers`),
  getFollowing: (id: string) => api.get(`/users/${id}/following`),
};

export const therapyAPI = {
  getSessions: (params?: any) => api.get('/therapy/sessions', { params }),
  getSessionById: (id: string) => api.get(`/therapy/sessions/${id}`),
  createSession: (data: any) => api.post('/therapy/sessions', data),
  updateSession: (id: string, data: any) => api.put(`/therapy/sessions/${id}`, data),
  cancelSession: (id: string) => api.delete(`/therapy/sessions/${id}`),
  getTherapists: () => api.get('/therapy/therapists'),
};

export const subscriptionAPI = {
  getSubscription: () => api.get('/subscriptions'),
  createSubscription: (data: any) => api.post('/subscriptions/create', data),
  cancelSubscription: () => api.post('/subscriptions/cancel'),
  resumeSubscription: () => api.post('/subscriptions/resume'),
  upgradeSubscription: (data: any) => api.put('/subscriptions/upgrade', data),
  getPlans: () => api.get('/subscriptions/plans'),
};

export const notificationAPI = {
  getNotifications: (params?: any) => api.get('/notifications', { params }),
  markAsRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (id: string) => api.delete(`/notifications/${id}`),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPatterns: () => api.get('/analytics/patterns'),
  getInsights: () => api.get('/analytics/insights'),
  getTrends: () => api.get('/analytics/trends'),
};
