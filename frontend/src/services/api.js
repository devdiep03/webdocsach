import axios from "axios";

// API base URL - Update this to match your backend
const API_BASE_URL = "http://localhost/webdocsach/backend/api";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("auth_token");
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
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem("auth_token");
      localStorage.removeItem("user_data");
      window.location.href = "/login";
    }

    const errorMessage =
      error.response?.data?.message || "Something went wrong";
    return Promise.reject(new Error(errorMessage));
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post("/auth/login.php", credentials),
  register: (userData) => api.post("/auth/register.php", userData),
  getProfile: () => api.get("/auth/profile.php"),
  updateProfile: (userData) => api.put("/auth/profile.php", userData),
};

// Books API
export const booksAPI = {
  getAll: (params = {}) => api.get("/books/index.php", { params }),
  getById: (id) => api.get(`/books/detail.php?id=${id}`),
  search: (query) =>
    api.get(`/books/index.php?search=${encodeURIComponent(query)}`),
};

// Categories API
export const categoriesAPI = {
  getAll: () => api.get("/categories/index.php"),
};

// Reading Progress API
export const readingAPI = {
  getProgress: (bookId) => api.get(`/reading/progress.php?book_id=${bookId}`),
  getAllProgress: (status = null) => {
    const params = status ? { status } : {};
    return api.get("/reading/progress.php", { params });
  },
  updateProgress: (progressData) =>
    api.put("/reading/progress.php", progressData),
};

// AI API
export const aiAPI = {
  chat: (message, bookId = null, context = null) => {
    return api.post("/ai/chat.php", {
      message,
      book_id: bookId,
      context,
    });
  },
  getRecommendations: (preferences = {}) => {
    return api.get("/ai/recommendations.php", { params: preferences });
  },
};

// Comments API
export const commentsAPI = {
  getByBookId: (bookId) => api.get(`/books/comments.php?book_id=${bookId}`),
  create: (commentData) => api.post("/books/comments.php", commentData),
  update: (commentId, commentData) => api.put(`/books/comments.php?id=${commentId}`, commentData),
  delete: (commentId) => api.delete(`/books/comments.php?id=${commentId}`),
};

// Reviews API
export const reviewsAPI = {
  getByBookId: (bookId) => api.get(`/reviews.php?book_id=${bookId}`),
  create: (reviewData) => api.post("/reviews.php", reviewData),
  update: (reviewId, reviewData) => api.put(`/reviews.php?id=${reviewId}`, reviewData),
  delete: (reviewId) => api.delete(`/reviews.php?id=${reviewId}`),
};

// Test API connection
export const testAPI = {
  checkConnection: () => api.get("/test.php"),
};

export default api;
