import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: any) => api.put('/auth/change-password', data),
};

// Ideas API
export const ideasAPI = {
  getIdeas: (params?: any) => api.get('/ideas', { params }),
  getIdeaBySlug: (slug: string) => api.get(`/ideas/${slug}`),
  createIdea: (data: any) => api.post('/ideas', data),
  updateIdea: (id: string, data: any) => api.put(`/ideas/${id}`, data),
  deleteIdea: (id: string) => api.delete(`/ideas/${id}`),
  likeIdea: (id: string) => api.post(`/ideas/${id}/like`),
};

// Social API
export const socialAPI = {
  createComment: (data: any) => api.post('/social/comments', data),
  getComments: (ideaId: string, params?: any) => api.get(`/social/comments/${ideaId}`, { params }),
  deleteComment: (id: string) => api.delete(`/social/comments/${id}`),
  followUser: (userId: string) => api.post(`/social/follow/${userId}`),
  getFollowers: (userId: string, params?: any) => api.get(`/social/followers/${userId}`, { params }),
  getFollowing: (userId: string, params?: any) => api.get(`/social/following/${userId}`, { params }),
  joinTeam: (ideaId: string, data: any) => api.post(`/social/team/${ideaId}/join`, data),
  leaveTeam: (ideaId: string) => api.post(`/social/team/${ideaId}/leave`),
};

// Subscription API
export const subscriptionAPI = {
  getPlans: () => api.get('/subscription/plans'),
  createCheckoutSession: (data: any) => api.post('/subscription/checkout', data),
  cancelSubscription: () => api.post('/subscription/cancel'),
  getSubscriptionStatus: () => api.get('/subscription/status'),
  createDonation: (data: any) => api.post('/subscription/donations', data),
  confirmDonation: (data: any) => api.post('/subscription/donations/confirm', data),
};

export default api;
