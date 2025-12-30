import { create } from "zustand";
import { persist } from "zustand/middleware";

// Auth Store - NO LOADING
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      // REMOVED isLoading completely

      // Initialize auth from localStorage
      initAuth: () => {
        const token = localStorage.getItem("auth_token");
        const userData = localStorage.getItem("user_data");

        if (token && userData) {
          try {
            const user = JSON.parse(userData);
            set({ user, token, isAuthenticated: true });
          } catch (error) {
            console.error("Error parsing user data:", error);
            get().logout();
          }
        }
      },

      login: async (username, password) => {
        // NO LOADING STATE
        try {
          const response = await fetch(
            "http://localhost/webdocsach/backend/api/auth/login.php",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ username, password }),
            }
          );

          const data = await response.json();

          if (data.success) {
            const { user, token } = data.data;
            localStorage.setItem("auth_token", token);
            localStorage.setItem("user_data", JSON.stringify(user));
            set({ user, token, isAuthenticated: true });
            return user;
          } else {
            throw new Error(data.message || "Login failed");
          }
        } catch (error) {
          throw error;
        }
      },

      setAuth: (user, token) => {
        localStorage.setItem("auth_token", token);
        localStorage.setItem("user_data", JSON.stringify(user));
        set({ user, token, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user_data");
        set({ user: null, token: null, isAuthenticated: false });
      },

      isAdmin: () => {
        const { user } = get();
        return user && user.role === "admin";
      },

      updateUser: (userData) => {
        const updatedUser = { ...get().user, ...userData };
        localStorage.setItem("user_data", JSON.stringify(updatedUser));
        set({ user: updatedUser });
      },
    }),
    {
      name: "auth-storage",
      getStorage: () => localStorage,
    }
  )
);

// Books Store - NO LOADING STATES
export const useBooksStore = create((set, get) => ({
  books: [],
  currentBook: null,
  categories: [
    { id: 7, name: "Tiểu thuyết" },
    { id: 8, name: "Truyện ngắn" },
    { id: 9, name: "Thơ ca" },
    { id: 10, name: "Tự truyện / Hồi ký" },
    { id: 11, name: "Phát triển bản thân" },
    { id: 12, name: "Kinh doanh – tài chính" },
    { id: 13, name: "Khoa học – công nghệ" },
    { id: 14, name: "Lịch sử" },
  ],
  // REMOVED isLoading completely
  error: null,

  setBooks: (books) => set({ books }),
  setCurrentBook: (book) => set({ currentBook: book }),
  setCategories: (categories) => set({ categories }),
  setError: (error) => set({ error }),

  // Fetch books - NO LOADING STATES
  fetchBooks: async (filters = {}) => {
    try {
      const timestamp = Date.now();
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/books/index.php?limit=50&_t=${timestamp}`,
        {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache',
          },
          cache: 'no-cache',
        }
      );

      const data = await response.json();

      if (data.success || data.status === 'success') {
        const books = Array.isArray(data.data) ? data.data : data.data?.books || [];
        set({ books, error: null });
      } else {
        set({ error: data.message || 'Failed to fetch books' });
      }
    } catch (error) {
      set({ error: error.message || 'Failed to fetch books' });
    }
  },

  // Get book by ID - NO LOADING
  getBookById: async (id) => {
    try {
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/books/detail.php?id=${id}`,
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      const data = await response.json();

      if (data.success) {
        set({ currentBook: data.data, error: null });
        return data.data;
      } else {
        set({ error: data.message || 'Failed to fetch book' });
      }
    } catch (error) {
      set({ error: error.message || 'Failed to fetch book' });
      return null;
    }
  },
}));

// Reading Store - NO LOADING
export const useReadingStore = create((set, get) => ({
  readingProgress: {},
  recentBooks: [],
  currentReadingSession: null,
  bookmarks: [],
  highlights: [],
  readingPreferences: {
    fontSize: 16,
    theme: "light",
    fontFamily: "Georgia",
  },

  setReadingProgress: (bookId, progress) => {
    set({
      readingProgress: {
        ...get().readingProgress,
        [bookId]: progress,
      },
    });
  },

  // Update reading progress - NO LOADING
  updateReadingProgress: async (bookId, currentPage, totalPages, readingTimeMinutes = 0) => {
    try {
      // Use default user_id = 1 for development on localhost  
      const userId = 1;
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/reading/sessions.php",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            book_id: bookId,
            current_page: currentPage,
            total_pages: totalPages,
            reading_time_minutes: readingTimeMinutes,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        const progress = data.data;
        set({
          readingProgress: {
            ...get().readingProgress,
            [bookId]: {
              current_page: progress.current_page,
              progress_percentage: progress.progress_percentage,
              total_reading_time: progress.total_reading_time,
              last_updated: new Date().toISOString(),
            },
          },
        });
        return data.data;
      }
    } catch (error) {
      console.error("Error updating reading progress:", error);
    }
  },

  // Fetch reading progress - NO LOADING
  fetchReadingProgress: async (bookId = null) => {
    try {
      // Use default user_id = 1 for development on localhost
      const userId = 1;
      const url = bookId
        ? `http://localhost/webdocsach/backend/api/reading/sessions.php?user_id=${userId}&book_id=${bookId}`
        : `http://localhost/webdocsach/backend/api/reading/sessions.php?user_id=${userId}`;

      const response = await fetch(url, {
        headers: { "Content-Type": "application/json" }
      });
      const data = await response.json();

      if (data.success) {
        if (bookId) {
          if (data.data) {
            set({
              readingProgress: {
                ...get().readingProgress,
                [bookId]: {
                  current_page: data.data.current_page,
                  progress_percentage: data.data.progress_percentage,
                  total_reading_time: data.data.reading_time_minutes,
                  last_updated: data.data.last_read_at,
                },
              },
            });
          }
        } else {
          const progressMap = {};
          data.data.forEach((session) => {
            progressMap[session.book_id] = {
              current_page: session.current_page,
              progress_percentage: session.progress_percentage,
              total_reading_time: session.reading_time_minutes,
              last_updated: session.last_read_at,
              status: session.status,
            };
          });
          set({ readingProgress: progressMap });
        }
        return data.data;
      }
    } catch (error) {
      console.error("Error fetching reading progress:", error);
    }
  },

  // Bookmarks - NO LOADING
  fetchBookmarks: async () => {
    try {
      const savedBookmarks = localStorage.getItem("webdocsach_bookmarks");
      if (savedBookmarks) {
        const bookmarks = JSON.parse(savedBookmarks);
        set({ bookmarks });
      } else {
        set({ bookmarks: [] });
      }
    } catch (error) {
      set({ bookmarks: [] });
    }
  },

  addBookmark: async (bookId) => {
    try {
      const currentBookmarks = get().bookmarks;
      const exists = currentBookmarks.some((bookmark) => bookmark.book_id === bookId);

      if (exists) {
        throw new Error("Book already bookmarked");
      }

      const newBookmark = {
        book_id: bookId,
        created_at: new Date().toISOString(),
      };

      const updatedBookmarks = [...currentBookmarks, newBookmark];
      localStorage.setItem("webdocsach_bookmarks", JSON.stringify(updatedBookmarks));
      set({ bookmarks: updatedBookmarks });
      return true;
    } catch (error) {
      throw error;
    }
  },

  removeBookmark: async (bookId) => {
    try {
      const currentBookmarks = get().bookmarks;
      const updatedBookmarks = currentBookmarks.filter(
        (bookmark) => bookmark.book_id !== bookId
      );

      localStorage.setItem("webdocsach_bookmarks", JSON.stringify(updatedBookmarks));
      set({ bookmarks: updatedBookmarks });
      return true;
    } catch (error) {
      throw error;
    }
  },

  isBookmarked: (bookId) => {
    return get().bookmarks.some((bookmark) => bookmark.book_id === bookId);
  },

  updateReadingPreferences: (preferences) => {
    set({
      readingPreferences: {
        ...get().readingPreferences,
        ...preferences,
      },
    });
  },

  addToRecentBooks: (bookId, progress = 0) => {
    const recentBooks = get().recentBooks;
    const existingIndex = recentBooks.findIndex((book) => book.book_id === bookId);

    if (existingIndex >= 0) {
      const updated = [...recentBooks];
      updated[existingIndex] = {
        ...updated[existingIndex],
        progress,
        last_read: new Date(),
      };
      set({ recentBooks: updated });
    } else {
      set({
        recentBooks: [
          { book_id: bookId, progress, last_read: new Date() },
          ...recentBooks.slice(0, 9),
        ],
      });
    }
  },
}));

// AI Store - NO LOADING
export const useAIStore = create((set, get) => ({
  conversations: [],
  currentConversation: null,
  isTyping: false,
  recommendations: [],

  sendMessage: async (messageText, bookId = null) => {
    set({ isTyping: true });
    
    try {
      const userMessage = {
        id: Date.now(),
        user_message: messageText,
        ai_response: null,
        book_id: bookId,
        created_at: new Date().toISOString(),
        timestamp: Date.now(),
      };

      set((state) => ({
        conversations: [...state.conversations, userMessage]
      }));

      // Ensure proper UTF-8 encoding
      const requestBody = JSON.stringify({ 
        message: messageText,
        session_id: localStorage.getItem('webdocsach_session_id')
      });

      const response = await fetch('http://localhost/webdocsach/backend/api/ai/chat-main.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Origin': 'http://localhost:5177',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        },
        body: requestBody
      });

      const data = await response.json();
      
      // Store session ID for future requests
      if (data.session_id) {
        localStorage.setItem('webdocsach_session_id', data.session_id);
      }
      
      if (data.success && data.response) {
        set((state) => ({
          conversations: state.conversations.map(conv => 
            conv.id === userMessage.id 
              ? { ...conv, ai_response: data.response }
              : conv
          ),
          isTyping: false
        }));
        return data.response;
      } else {
        throw new Error(data.error || 'API response error');
      }
    } catch (error) {
      const errorContent = "😔 AI đang gặp sự cố kỹ thuật. Vui lòng thử lại sau!";
      
      set((state) => ({
        conversations: state.conversations.map(conv => 
          conv.id === userMessage.id 
            ? { ...conv, ai_response: errorContent }
            : conv
        ),
        isTyping: false
      }));
      throw error;
    }
  },

  clearConversation: () => set({ conversations: [] }),
  setIsTyping: (isTyping) => set({ isTyping }),
  setRecommendations: (recommendations) => set({ recommendations }),
}));

// UI Store - SIMPLE
export const useUIStore = create((set) => ({
  sidebarOpen: false,
  theme: "light",
  toastNotifications: [],

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setTheme: (theme) => {
    localStorage.setItem("theme", theme);
    set({ theme });
  },

  addToastNotification: (notification) => {
    const id = Date.now();
    const newNotification = { id, ...notification };
    set((state) => ({
      toastNotifications: [...state.toastNotifications, newNotification],
    }));

    setTimeout(() => {
      set((state) => ({
        toastNotifications: state.toastNotifications.filter((n) => n.id !== id),
      }));
    }, 5000);
  },

  removeToastNotification: (id) => {
    set((state) => ({
      toastNotifications: state.toastNotifications.filter((n) => n.id !== id),
    }));
  },
}));