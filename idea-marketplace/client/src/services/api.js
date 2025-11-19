import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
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

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// API endpoint helpers
export const ideaAPI = {
  getAll: (params) => api.get('/ideas', { params }),
  getById: (id) => api.get(`/ideas/${id}`),
  create: (data) => api.post('/ideas', data),
  update: (id, data) => api.put(`/ideas/${id}`, data),
  delete: (id) => api.delete(`/ideas/${id}`),
  favorite: (id) => api.post(`/ideas/${id}/favorite`),
  unfavorite: (id) => api.delete(`/ideas/${id}/favorite`),
  publish: (id) => api.post(`/ideas/${id}/publish`),
  getSimilar: (id) => api.get(`/ideas/${id}/similar`)
};

export const bidAPI = {
  create: (data) => api.post('/bids', data),
  getByIdea: (ideaId) => api.get(`/bids/idea/${ideaId}`),
  getMyBids: (params) => api.get('/bids/my-bids', { params }),
  withdraw: (id, reason) => api.delete(`/bids/${id}`, { data: { reason } }),
  accept: (id) => api.post(`/bids/${id}/accept`),
  reject: (id, message) => api.post(`/bids/${id}/reject`, { message }),
  counter: (id, amount, message) => api.post(`/bids/${id}/counter`, { amount, message })
};

export const userAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
  getById: (id) => api.get(`/users/${id}`),
  getUserIdeas: (id, params) => api.get(`/users/${id}/ideas`, { params }),
  follow: (id) => api.post(`/users/${id}/follow`),
  unfollow: (id) => api.delete(`/users/${id}/follow`),
  getDashboard: () => api.get('/users/me/dashboard'),
  getLeaderboard: (params) => api.get('/users/leaderboard', { params })
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
  resendVerification: (email) => api.post('/auth/resend-verification', { email })
};

export const messageAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getMessages: (conversationId) => api.get(`/messages/conversations/${conversationId}/messages`),
  sendMessage: (conversationId, data) => api.post(`/messages/conversations/${conversationId}/messages`, data)
};

export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread/count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all')
};

export const paymentAPI = {
  createPaymentIntent: (data) => api.post('/payments/create-payment-intent', data),
  processPurchase: (data) => api.post('/payments/process-purchase', data)
};

export const reviewAPI = {
  create: (data) => api.post('/reviews', data),
  getByIdea: (ideaId) => api.get(`/reviews/idea/${ideaId}`)
};

export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getTree: () => api.get('/categories/tree'),
  getById: (id) => api.get(`/categories/${id}`)
};

export const searchAPI = {
  search: (params) => api.get('/search', { params })
};

export const aiAPI = {
  quickEval: (data) => api.post('/ai/quick-eval', data),
  evaluate: (ideaId) => api.post(`/ai/evaluate/${ideaId}`)
};

export const transactionAPI = {
  getMyTransactions: () => api.get('/transactions/my-transactions'),
  getById: (id) => api.get(`/transactions/${id}`)
};
