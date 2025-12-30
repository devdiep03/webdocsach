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
      initAuth: async () => {
        const token = localStorage.getItem("auth_token");
        const userData = localStorage.getItem("user_data");

        if (token && userData) {
          try {
            const user = JSON.parse(userData);
            set({ user, token, isAuthenticated: true });
            
            // Create session for backend APIs
            try {
              await fetch("http://localhost/webdocsach/backend/api/auth/create-session.php", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ user_id: user.id }),
              });
            } catch (sessionError) {
              console.warn("Failed to create session:", sessionError);
            }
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
            console.log('🔐 Login response - full_name from server:', user.full_name);
            localStorage.setItem("auth_token", token);
            localStorage.setItem("user_data", JSON.stringify(user));
            set({ user, token, isAuthenticated: true });
            
            // Create session for backend APIs
            try {
              await fetch("http://localhost/webdocsach/backend/api/auth/create-session.php", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ user_id: user.id }),
              });
            } catch (sessionError) {
              console.warn("Failed to create session:", sessionError);
              // Don't fail login if session creation fails
            }
            
            return user;
          } else {
            throw new Error(data.message || "Login failed");
          }
        } catch (error) {
          throw error;
        }
      },

      register: async (userData) => {
        try {
          const response = await fetch(
            "http://localhost/webdocsach/backend/api/auth/register.php",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(userData),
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
            throw new Error(data.message || "Registration failed");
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

      updateUser: async (userData) => {
        const currentUser = get().user;
        const token = get().token;
        
        console.log('🔍 UpdateUser Debug:', {
          hasUser: !!currentUser,
          hasToken: !!token,
          userId: currentUser?.id,
          tokenPreview: token ? `${token.substring(0, 10)}...` : 'NO_TOKEN',
          userData
        });
        
        if (!currentUser) {
          throw new Error('User not authenticated');
        }
        
        try {
          // Add user_id to the request data for authentication
          const requestData = {
            ...userData,
            user_id: currentUser.id
          };
          
          console.log('📤 Updating profile on server:', requestData);
          
          // Get token for authentication
          const token = localStorage.getItem("auth_token");
          
          // Make API call to update user profile
          const response = await fetch("http://localhost/webdocsach/backend/api/users/profile-main.php", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(requestData),
          });
          
          if (!response.ok) {
            throw new Error(`API failed: ${response.status}`);
          }

          const data = await response.json();
          console.log('📥 Server response:', data);
          
          if (data.success) {
            // Update with data from server
            const updatedUser = { 
              ...currentUser, 
              ...userData,
              ...(data.data || {}),
              updated_at: new Date().toISOString()
            };
            
            localStorage.setItem("user_data", JSON.stringify(updatedUser));
            set({ user: updatedUser });
            
            console.log('✅ Profile update successful:', updatedUser);
            return updatedUser;
          } else {
            throw new Error(data.message || "Profile update failed");
          }
          
        } catch (error) {
          console.error("❌ Update user error:", error);
          
          // Fallback: Update locally if server fails
          console.log('⚠️ Server update failed, updating locally only');
          const updatedUser = { 
            ...currentUser, 
            ...userData,
            updated_at: new Date().toISOString()
          };
          
          localStorage.setItem("user_data", JSON.stringify(updatedUser));
          set({ user: updatedUser });
          
          console.log('✅ Local profile update successful (fallback):', updatedUser);
          return updatedUser;
        }
      },
    }),
    {
      name: "auth-storage",
      getStorage: () => localStorage,
    }
  )
);

// Books Store - LOAD REAL DATA FROM API
export const useBooksStore = create((set, get) => ({
  books: [], // Bắt đầu với mảng rỗng, sẽ fetch data thật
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

  // Fetch categories - GET REAL DATA FROM API
  fetchCategories: async () => {
    try {
      console.log('📋 Fetching real categories from API...');
      
      const response = await fetch(
        'http://localhost/webdocsach/backend/api/categories/index.php',
        {
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data && Array.isArray(data.data)) {
          // Convert API response to store format
          const categories = data.data.map(cat => ({
            id: cat.id,
            name: cat.name
          }));
          console.log('✅ Categories loaded from API:', categories.length);
          set({ categories });
          return;
        }
      }
      
      // Fallback to hardcoded if API fails
      console.log('⚠️ API failed, using fallback categories');
      const fallbackCategories = [
        { id: 7, name: "Tiểu thuyết" },
        { id: 8, name: "Truyện ngắn" },
        { id: 9, name: "Thơ ca" },
        { id: 10, name: "Tự truyện / Hồi ký" },
        { id: 11, name: "Phát triển bản thân" },
        { id: 12, name: "Kinh doanh – tài chính" },
        { id: 13, name: "Khoa học – công nghệ" },
        { id: 14, name: "Lịch sử" },
        { id: 15, name: "Địa lý" },
        { id: 16, name: "Thiếu nhi" },
        { id: 17, name: "Truyện tranh / Manga" },
        { id: 18, name: "Nghệ thuật" },
        { id: 19, name: "Tôn giáo – tâm linh" },
        { id: 20, name: "Giáo dục – tham khảo" },
        { id: 21, name: "Ẩm thực – nấu ăn" },
      ];
      set({ categories: fallbackCategories });
    } catch (error) {
      console.error('❌ Error fetching categories:', error);
      // Use fallback categories
      const fallbackCategories = [
        { id: 7, name: "Tiểu thuyết" },
        { id: 8, name: "Truyện ngắn" },
        { id: 9, name: "Thơ ca" },
        { id: 10, name: "Tự truyện / Hồi ký" },
        { id: 11, name: "Phát triển bản thân" },
        { id: 12, name: "Kinh doanh – tài chính" },
        { id: 13, name: "Khoa học – công nghệ" },
        { id: 14, name: "Lịch sử" },
        { id: 15, name: "Địa lý" },
        { id: 16, name: "Thiếu nhi" },
        { id: 17, name: "Truyện tranh / Manga" },
        { id: 18, name: "Nghệ thuật" },
        { id: 19, name: "Tôn giáo – tâm linh" },
        { id: 20, name: "Giáo dục – tham khảo" },
        { id: 21, name: "Ẩm thực – nấu ăn" },
      ];
      set({ categories: fallbackCategories });
    }
  },

  // Fetch books - ALWAYS GET REAL DATA
  fetchBooks: async (filters = {}) => {
    const currentBooks = get().books;
    
    // Chỉ skip nếu có data thật và không force refresh
    if (currentBooks && currentBooks.length > 0 && !filters.forceRefresh) {
      console.log('⚡ Books already loaded, skipping fetch');
      return;
    }
    
    console.log('📦 Fetching real books from API...');
    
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
        // Handle response structure: { success: true, books: [...] }
        const books = data.books || data.data?.books || (Array.isArray(data.data) ? data.data : []);
        console.log('⚡ Real books fetched:', books.length);
        set({ books, error: null });
      } else {
        console.error('❌ API Error:', data.message);
        set({ error: data.message || 'Failed to fetch books' });
      }
    } catch (error) {
      console.error('❌ Fetch Error:', error);
      set({ error: error.message || 'Network error' });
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
  readingProgress: (() => {
    // Initialize from localStorage if available
    try {
      const saved = localStorage.getItem('webdocsach_reading_progress');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  })(),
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
    const newProgress = {
      ...get().readingProgress,
      [bookId]: progress,
    };
    
    set({ readingProgress: newProgress });
    
    // Save to localStorage for cross-tab sync
    localStorage.setItem('webdocsach_reading_progress', JSON.stringify(newProgress));
  },

  // Update reading progress - ĐÃ SỬA LỖI USER ID
  updateReadingProgress: async (bookId, currentChapter, totalChapters, readingTimeMinutes = 0) => {
    try {
      // === SỬA LỖI: Lấy user từ useAuthStore ===
      const { user } = useAuthStore.getState();
      
      let userId = user?.id;
      if (!userId) {
        // === SỬA LỖI: Xóa bỏ logic "User 1" ===
        console.error('❌ No user authenticated, cannot update reading progress');
        return { success: false, message: 'User not authenticated' };
      }
      
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/reading/sessions.php?user_id=${userId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            book_id: bookId,
            current_chapter: currentChapter,
            total_chapters: totalChapters,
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
              current_chapter: progress.current_chapter || progress.current_page,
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

  // Fetch reading progress - ĐÃ SỬA LỖI USER ID
  fetchReadingProgress: async (bookId = null) => {
    try {
      // === SỬA LỖI: Lấy user từ useAuthStore ===
      const { user } = useAuthStore.getState();
      
      let userId = user?.id;
      if (!userId) {
        // === SỬA LỖI: Xóa bỏ logic "User 1" ===
        console.warn('⚠️ No user authenticated, cannot fetch reading progress');
        return;
      }
      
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
          
          // Save to localStorage for cross-tab sync
          localStorage.setItem('webdocsach_reading_progress', JSON.stringify(progressMap));
        }
        return data.data;
      }
    } catch (error) {
      console.error("Error fetching reading progress:", error);
    }
  },

  // Bookmarks - Fetch từ database
  fetchBookmarks: async (paramUserId) => {
    try {
      const userId = paramUserId || useAuthStore.getState().user?.id;
      
      if (!userId) {
        console.warn('📕 No user ID available for fetching bookmarks');
        return;
      }
      
      console.log('📕 Fetching bookmarks từ database - User:', userId);
      
      // Sử dụng endpoint mới: get-bookmarks.php
      const url = `http://localhost/webdocsach/backend/api/library/get-bookmarks.php?user_id=${userId}`;
      console.log('📕 API URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      console.log('📕 Full API response:', result);
      console.log('📕 Bookmarks count:', result.count);
      
      if (result.success && result.data) {
        // result.data là array các bookmark objects
        const bookmarks = result.data.map(item => ({
          id: item.id,
          book_id: item.book_id,
          user_id: userId,
          created_at: item.created_at || new Date().toISOString(),
          book_title: item.book_title,
          book_author: item.book_author,
          cover_image_url: item.cover_image_url
        }));
        
        console.log('📕 Mapped bookmarks:', bookmarks);
        set({ bookmarks });
        
        // Cập nhật localStorage backup
        localStorage.setItem("webdocsach_bookmarks", JSON.stringify(bookmarks));
        
        console.log('✅ Bookmarks set successfully, count:', bookmarks.length);
      } else {
        console.log('⚠️ API returned no data or success=false');
        set({ bookmarks: [] });
      }
    } catch (error) {
      console.error('❌ Error fetching bookmarks:', error);
      // Fallback to localStorage if API fails
      try {
        const savedBookmarks = localStorage.getItem("webdocsach_bookmarks");
        if (savedBookmarks) {
          const bookmarks = JSON.parse(savedBookmarks);
          console.log('📕 Using fallback from localStorage:', bookmarks);
          set({ bookmarks });
        } else {
          set({ bookmarks: [] });
        }
      } catch {
        set({ bookmarks: [] });
      }
    }
  },

  addBookmark: async (bookId, paramUserId) => {
    try {
      // Lấy user ID từ parameter hoặc store
      const currentState = get();
      const userId = paramUserId || useAuthStore.getState().user?.id;
      
      console.log('🔍 addBookmark debug:', {
        paramUserId,
        user_from_store: useAuthStore.getState().user,
        final_userId: userId,
        bookId: bookId
      });
      
      if (!userId) {
        console.error('❌ No user ID available for addBookmark');
        throw new Error('User not logged in');
      }
      
      console.log('📌 Thêm bookmark - User:', userId, 'Book:', bookId);
      
      // Gọi API để lưu bookmark vào database
      const response = await fetch('http://localhost/webdocsach/backend/api/library/manage-bookmarks.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      console.log('📌 API response:', result);
      
      // Xử lý nếu đã bookmark rồi
      if (!result.success && result.message === 'Book already bookmarked') {
        console.log('⚠️ Sách đã được thêm vào yêu thích rồi');
        return true;
      } else if (!result.success) {
        throw new Error(result.message || 'Không thể thêm vào yêu thích');
      }

      // Cập nhật trạng thái cục bộ
      const currentBookmarks = get().bookmarks;
      const newBookmark = {
        id: result.data?.id || Date.now(),
        book_id: bookId,
        user_id: userId,
        created_at: new Date().toISOString(),
      };

      const updatedBookmarks = [...currentBookmarks, newBookmark];
      localStorage.setItem("webdocsach_bookmarks", JSON.stringify(updatedBookmarks));
      set({ bookmarks: updatedBookmarks });

      // Phát sự kiện để cập nhật tab "Danh sách yêu thích"
      window.dispatchEvent(new CustomEvent('refreshLibrary'));
      
      // ✅ Bỏ fetchBookmarks vì đã update local state ngay lập tức
      // setTimeout(() => {
      //   get().fetchBookmarks(userId);
      // }, 500);
      
      return true;
    } catch (error) {
      console.error('❌ Lỗi khi thêm bookmark:', error);
      throw error;
    }
  },

  removeBookmark: async (bookId, paramUserId) => {
    try {
      // Lấy user ID từ parameter hoặc store
      const currentState = get();
      const userId = paramUserId || useAuthStore.getState().user?.id;
      
      if (!userId) {
        console.error('❌ No user ID available for removeBookmark');
        throw new Error('User not logged in');
      }
      
      console.log('🗑️ Xóa bookmark - User:', userId, 'Book:', bookId);
      
      // Gọi API để xóa bookmark khỏi database
      const response = await fetch('http://localhost/webdocsach/backend/api/library/manage-bookmarks.php', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      console.log('🗑️ API response:', result);
      
      // Xử lý nếu bookmark không tìm thấy - vẫn xóa khỏi state cục bộ
      if (!result.success && result.message === 'Bookmark not found') {
        console.log('⚠️ Bookmark không tìm thấy trong database, chỉ xóa khỏi state cục bộ');
      } else if (!result.success) {
        throw new Error(result.message || 'Không thể xóa bookmark');
      }

      // Cập nhật trạng thái cục bộ dù sao đi nữa
      const currentBookmarks = get().bookmarks;
      const updatedBookmarks = currentBookmarks.filter(
        (bookmark) => bookmark.book_id !== bookId
      );

      localStorage.setItem("webdocsach_bookmarks", JSON.stringify(updatedBookmarks));
      set({ bookmarks: updatedBookmarks });

      // Phát sự kiện để cập nhật tab "Danh sách yêu thích"
      window.dispatchEvent(new CustomEvent('refreshLibrary'));
      
      // ✅ Bỏ fetchBookmarks vì đã update local state ngay lập tức
      // setTimeout(() => {
      //   get().fetchBookmarks(userId);
      // }, 500);
      
      return true;
    } catch (error) {
      console.error('❌ Lỗi khi xóa bookmark:', error);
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

  sendMessage: async (messageText, bookId = null, metadata = {}) => {
    set({ isTyping: true });
    
    const userMessage = {
      id: Date.now(),
      user_message: messageText,
      ai_response: null,
      book_id: bookId,
      created_at: new Date().toISOString(),
      timestamp: Date.now(),
      metadata: metadata
    };

    // Add user message immediately
    set((state) => ({
      conversations: [...state.conversations, userMessage]
    }));

    let retryCount = 0;
    const maxRetries = 2;

    const attemptSend = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        // Initialize session_id if not exists (use sessionStorage for per-tab context)
        let sessionId = sessionStorage.getItem('webdocsach_session_id');
        if (!sessionId) {
          sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('webdocsach_session_id', sessionId);
        }

        // Ensure proper UTF-8 encoding
        const requestBody = JSON.stringify({ 
          message: messageText,
          metadata: metadata,
          session_id: sessionId
        });
        console.log("🔥 CHAT PAGE - ĐANG GỌI API:", JSON.stringify(requestBody, null, 2));
        console.log("🔥 CHAT PAGE - RAW MESSAGE:", messageText);
        console.log("🔥 CHAT PAGE - MESSAGE LENGTH:", messageText.length);
        console.log("🔥 CHAT PAGE - MESSAGE BYTES:", new TextEncoder().encode(messageText));
        
        const response = await fetch('http://localhost/webdocsach/backend/api/ai/chat-enhanced.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache'
          },
          body: requestBody,
          signal: controller.signal
        }).catch(err => {
          console.error('Network Error:', err);
          throw err;
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        console.log("🔥 CHAT PAGE - NHẬN RESPONSE:", JSON.stringify(data, null, 2));
        
        // Store session ID for future requests (use sessionStorage for per-tab isolation)
        if (data.data?.session_id) {
          sessionStorage.setItem('webdocsach_session_id', data.data.session_id);
        }
        
        if (data.success && data.data) {
          console.log("🔥 CHAT PAGE - SUCCESS PATH");
          
          // Handle different response types from chat-enhanced API
          let aiMessage = '';
          if (typeof data.data.response === 'string') {
            // AILogicCore trả về response là string trực tiếp
            aiMessage = data.data.response;
          } else if (data.data.response && data.data.response.content) {
            // Legacy format với response.content
            aiMessage = data.data.response.content;
          } else if (data.data.message) {
            aiMessage = data.data.message;
          } else if (data.data.status === 'clarification_needed') {
            aiMessage = data.data.message + '\n\n' + (data.data.suggestions || []).join('\n');
          } else {
            aiMessage = 'Không thể xử lý yêu cầu này lúc này.';
          }
          
          // Post-process AI response
          const processedMessage = aiMessage
            .replace(/\*\*(.*?)\*\*/g, "'$1'")
            .replace(/'([^']+)'-/g, "'$1' -");
          
          console.log("🔥 CHAT PAGE - PROCESSED MESSAGE:", processedMessage);
          
          set((state) => ({
            conversations: state.conversations.map(conv => 
              conv.id === userMessage.id 
                ? { ...conv, ai_response: processedMessage, source: data.data.classification?.intent || 'AI' }
                : conv
            ),
            isTyping: false
          }));
          return processedMessage;
        } else if (!data.success && (data.data || data.message)) {
          console.log("🔥 CHAT PAGE - ERROR PATH");
          // Error fallback with response content
          const errorMessage = data.data?.message || data.message || 'Có lỗi xảy ra';
          set((state) => ({
            conversations: state.conversations.map(conv => 
              conv.id === userMessage.id 
                ? { ...conv, ai_response: errorMessage, source: 'ERROR' }
                : conv
            ),
            isTyping: false
          }));
          return errorMessage;
        } else {
          throw new Error(data.error || data.message || 'API response error');
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          throw new Error('Request timeout - vui lòng thử lại');
        }
        
        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`Retry attempt ${retryCount}/${maxRetries}...`);
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
          return attemptSend();
        }
        
        throw error;
      }
    };

    try {
      return await attemptSend();
    } catch (error) {
      console.error('🔥 SendMessage DETAILED Error:', error);
      console.error('🔥 Error name:', error.name);
      console.error('🔥 Error message:', error.message);
      console.error('🔥 Error stack:', error.stack);
      
      const errorContent = error.message.includes('timeout') 
        ? "⏱️ Yêu cầu quá lâu - vui lòng thử lại!" 
        : "😔 AI đang gặp sự cố kỹ thuật. Vui lòng thử lại sau!";
      
      set((state) => ({
        conversations: state.conversations.map(conv => 
          conv.id === userMessage.id 
            ? { ...conv, ai_response: errorContent, error: true }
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

// Notifications Store - REAL API INTEGRATION
export const useNotificationsStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  readCount: 0,
  totalCount: 0,
  isLoading: false,
  error: null,
  lastActionTime: 0, // Track when last action was performed
  
  // 🔧 DEBUG: Expose store to window for debugging
  _debugInit: () => {
    if (typeof window !== 'undefined') {
      window.useNotificationsStore = { getState: get, setState: set };
      window.debugNotificationsStore = () => {
        const state = get();
        console.log('📊 Notifications Store State:', {
          notifications: state.notifications.length,
          unreadCount: state.unreadCount,
          readCount: state.readCount,
          totalCount: state.totalCount,
          recent_notifications: state.notifications.slice(0, 3).map(n => ({
            id: n.id,
            title: n.title?.substring(0, 30),
            is_read: n.is_read,
            status: n.status
          }))
        });
        return state;
      };
    }
  },
  pauseAutoRefresh: false, // Flag to pause auto-refresh temporarily
  isMarkingAllRead: false, // Flag to indicate mark all read in progress
  userInteracting: false, // NEW: Flag to indicate user is actively interacting
  lastFetchTime: 0, // Track last fetch time for debouncing

  fetchNotifications: async (userId, userRole = 'admin', skipIfRecentAction = false) => {
    const currentState = get();
    
    // Debounce: Không fetch nếu vừa fetch trong vòng 5 giây trước
    const now = Date.now();
    const timeSinceLastFetch = now - currentState.lastFetchTime;
    
    if (timeSinceLastFetch < 5000 && !skipIfRecentAction) {
      console.log('⏱️ Debouncing: Skipping fetch (last fetch was', Math.round(timeSinceLastFetch/1000), 'seconds ago)');
      return;
    }
    
    console.log('🔔 fetchNotifications called for user:', userId, 'role:', userRole);
    
    // LOG WHO IS CALLING FETCH (minimal)
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 fetchNotifications called for user:', userId);
    }
    
    // Update last fetch time
    set({ lastFetchTime: now });
    
    console.log('🚀 Fetching notifications - debounced successfully');
    
    set({ isLoading: true, error: null });
    
    try {
      const timestamp = Date.now(); // Cache busting
      
      // Build URL with user_id and test_admin (force admin mode)
      let url = `http://localhost/webdocsach/backend/api/notifications/get.php?user_id=${userId}&limit=20&_t=${timestamp}&_r=${Math.random()}&_force=1`;
      // Always add test_admin=true to get all notifications
      url += '&test_admin=true';
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        const notifications = result.data.notifications || [];
        
        // Calculate counts from actual notifications array for accuracy
        const unreadCount = notifications.filter(n => !n.is_read).length;
        const readCount = notifications.filter(n => n.is_read).length;
        const totalCount = notifications.length;
        
        console.log('📊 Updated notification counts:', { unreadCount, readCount, totalCount });
        
        set({ 
          notifications: notifications,
          unreadCount: unreadCount,
          readCount: readCount,
          totalCount: totalCount,
          isLoading: false,
          error: null,
          lastActionTime: Date.now() // Update last action time
        });
      } else {
        set({ 
          isLoading: false,
          error: result.message || 'Không thể tải thông báo'
        });
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      set({ 
        isLoading: false,
        error: 'Lỗi kết nối. Vui lòng thử lại.'
      });
    }
  },

  markAsRead: async (notificationId, userId = null) => {
    try {
      // Get user ID from parameter or auth store
      const user_id = userId || useAuthStore.getState().user?.id;
      
      if (!user_id) {
        console.error('No user ID available for markAsRead');
        return;
      }
      
      console.log('🎯 STARTING markAsRead:', { notificationId, user_id });
      
      // DON'T set flags here - they should already be set by component
      const currentState = get();
      console.log('📊 Current store state in markAsRead:', {
        pauseAutoRefresh: currentState.pauseAutoRefresh,
        userInteracting: currentState.userInteracting,
        lastActionTime: currentState.lastActionTime
      });
      
      console.log('🚫 FLAGS SHOULD ALREADY BE SET BY COMPONENT');
      
      const response = await fetch('http://localhost/webdocsach/backend/api/notifications/get.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({
          notification_id: notificationId,
          user_id: user_id // Add user_id
        })
      });

      const result = await response.json();
      console.log('📨 API Response:', result);
      
      if (result.success) {
        console.log('✅ API SUCCESS - Updating local state');
        
        // Update local state immediately
        set((state) => {
          const updatedNotifications = state.notifications.map((notification) =>
            notification.id === notificationId
              ? { ...notification, is_read: true, status: 'completed' }
              : notification
          );
          
          const newUnreadCount = Math.max(0, state.unreadCount - 1);
          const newReadCount = state.readCount + 1;
          
          console.log('📊 State update:', {
            oldUnreadCount: state.unreadCount,
            newUnreadCount,
            oldReadCount: state.readCount,
            newReadCount,
            notificationId,
            updatedNotification: updatedNotifications.find(n => n.id === notificationId)
          });
          
          // Log the EXACT moment when state changes
          console.log('🔄 SETTING NEW STATE NOW:', {
            notifications: updatedNotifications.length,
            unreadCount: newUnreadCount,
            readCount: newReadCount
          });
          
          return {
            notifications: updatedNotifications,
            unreadCount: newUnreadCount,
            readCount: newReadCount,
            // Keep blocking flags active
            pauseAutoRefresh: true,
            userInteracting: true,
            lastActionTime: Date.now()
          };
        });
        
        console.log('✅ LOCAL STATE UPDATED - checking final state');
        const finalState = get();
        console.log('🎯 Final state after update:', {
          unreadCount: finalState.unreadCount,
          readCount: finalState.readCount,
          notificationStatus: finalState.notifications.find(n => n.id === notificationId)?.status
        });
        
        // � REMOVED FRESH DATA FETCH - Trust local state update since API succeeded
        console.log('� SKIPPING fresh data fetch - trusting local state since API succeeded');
        // The local state update above is sufficient since API call was successful
        // No need to fetch again and risk overwriting correct local state
        
        // Resume auto-refresh after delay
        setTimeout(() => {
          console.log('🔄 Re-enabling auto-refresh after markAsRead (15 seconds delay)');
          set({ 
            pauseAutoRefresh: false,
            userInteracting: false
          });
        }, 15000); // Increase to 15 seconds
      } else {
        console.error('❌ API FAILED:', result.message);
        // Re-enable auto-refresh on error
        set({ 
          pauseAutoRefresh: false,
          userInteracting: false
        });
      }
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      // Re-enable auto-refresh on error
      set({ 
        pauseAutoRefresh: false,
        userInteracting: false
      });
    }
  },

  markAllAsRead: async (userId) => {
    try {
      console.log('🚀 Marking all notifications as read for user:', userId);
      
      const response = await fetch('http://localhost/webdocsach/backend/api/notifications/get.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({
          mark_all_read: true,
          user_id: userId
        })
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ API success - updating local state');
        
        // Update state immediately
        set((state) => ({
          notifications: state.notifications.map((notification) => ({
            ...notification,
            is_read: true,
            status: 'read'
          })),
          unreadCount: 0,
          readCount: state.totalCount,
        }));
        
        console.log('✅ All notifications marked as read');
      } else {
        console.error('Failed to mark all as read:', result.message);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  },

  addNotification: (notification) => {
    console.log('➕ Adding new notification immediately:', notification);
    set((state) => {
      const newNotification = {
        ...notification,
        id: notification.id || Date.now(),
        created_at: notification.created_at || new Date().toISOString(),
        is_read: false,
        status: 'unread'
      };
      
      return {
        notifications: [newNotification, ...state.notifications],
        unreadCount: state.unreadCount + 1,
        totalCount: state.totalCount + 1,
      };
    });
  },

  // Function to create and add notification immediately (optimistic update)
  createOptimisticNotification: (userId, type, title, message, details = {}) => {
    const notification = {
      id: `temp_${Date.now()}`,
      user_id: userId,
      type: type,
      title: title,
      message: message,
      created_at: new Date().toISOString(),
      is_read: false,
      status: 'unread',
      ...details
    };
    
    console.log('🚀 Creating optimistic notification:', notification);
    get().addNotification(notification);
    
    // Trigger refresh to get real notification from server
    setTimeout(() => {
      get().fetchNotifications(userId, 'admin', false);
    }, 1000);
  },

  clearNotifications: () => {
    set({ 
      notifications: [], 
      unreadCount: 0, 
      readCount: 0, 
      totalCount: 0 
    });
  },
}));

// Library Store - Manages library status and sync
export const useLibraryStore = create((set, get) => ({
  libraryBooks: [],
  isLoading: false,
  error: null,

  // Fetch library books
  fetchLibraryBooks: async (userId) => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-library.php?user_id=${userId}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const result = await response.json();
      
      if (result.success) {
        set({ 
          libraryBooks: result.data || [],
          isLoading: false,
          error: null
        });
        return result.data;
      } else {
        set({ 
          isLoading: false,
          error: result.message || 'Failed to fetch library'
        });
        return null;
      }
    } catch (error) {
      console.error('Error fetching library:', error);
      set({ 
        isLoading: false,
        error: 'Network error. Please try again.'
      });
      return null;
    }
  },

  // Library sync functions
  syncLibraryStatus: async (userId, bookId = null, skipThrottle = false) => {
    try {
      // Add throttling to prevent excessive API calls (can be skipped for final updates)
      if (!skipThrottle) {
        const lastSync = get().lastSyncTime || 0;
        const now = Date.now();
        
        // Only sync if last sync was more than 5 seconds ago
        if (now - lastSync < 5000) {
          console.log('🔥 Library sync throttled, too recent');
          return get().lastSyncResult || null;
        }
      } else {
        console.log('🔄 Skipping throttle - final update');
      }
      
      console.log('🔄 Starting library sync for user:', userId, 'book:', bookId);
      
      // Use the specific book sync API if bookId is provided
      const url = bookId 
        ? `http://localhost/webdocsach/backend/api/library/sync-book-status.php?user_id=${userId}&book_id=${bookId}`
        : `http://localhost/webdocsach/backend/api/library/auto-sync-library.php?user_id=${userId}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      // Check if response is OK
      if (!response.ok) {
        console.error('❌ Library sync HTTP error:', response.status, response.statusText);
        return null;
      }
      
      // Get response text first to check if it's valid JSON
      const responseText = await response.text();
      
      // Try to parse as JSON
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ Library sync JSON parse error:', parseError);
        console.error('Response text:', responseText.substring(0, 200));
        return null;
      }
      
      if (result.success) {
        console.log('✅ Library sync completed:', result.data);
        
        // Store sync result and timestamp
        set({ 
          lastSyncTime: Date.now(), 
          lastSyncResult: result.data 
        });
        
        return result.data;
      } else {
        console.error('❌ Library sync failed:', result.error);
        return null;
      }
    } catch (error) {
      console.error('❌ Library sync error:', error);
      return null;
    }
  },

  // Auto sync after progress updates
  autoSyncAfterProgress: async (userId, bookId) => {
    try {
      // Wait a bit to ensure progress is saved
      setTimeout(async () => {
        const syncResult = await get().syncLibraryStatus(userId, bookId);
        if (syncResult && syncResult.updated_count > 0) {
          console.log('🔄 Auto-synced library after progress update');
          // Notify any listening components
          window.dispatchEvent(new CustomEvent('libraryUpdated', { 
            detail: { syncResult, bookId } 
          }));
        }
      }, 1000);
    } catch (error) {
      console.error('❌ Auto sync failed:', error);
    }
  },

  // Update book status in library
  updateBookStatus: async (userId, bookId, status) => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          status: status
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Book status updated:', status);
        // Refresh library data
        await get().fetchLibraryBooks(userId);
        return result.data;
      } else {
        console.error('❌ Failed to update book status:', result.message);
        return null;
      }
    } catch (error) {
      console.error('❌ Error updating book status:', error);
      return null;
    }
  },

  // Add book to library
  addToLibrary: async (userId, bookId, status = 'want_to_read') => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/add-book.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          status: status
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Book added to library:', status);
        // Refresh library data
        await get().fetchLibraryBooks(userId);
        return result.data;
      } else {
        console.error('❌ Failed to add book to library:', result.message);
        return null;
      }
    } catch (error) {
      console.error('❌ Error adding book to library:', error);
      return null;
    }
  },

  // Remove book from library
  removeFromLibrary: async (userId, bookId) => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/remove-book.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Book removed from library');
        // Refresh library data
        await get().fetchLibraryBooks(userId);
        return result.data;
      } else {
        console.error('❌ Failed to remove book from library:', result.message);
        return null;
      }
    } catch (error) {
      console.error('❌ Error removing book from library:', error);
      return null;
    }
  },

  // Get book status in library
  getBookStatus: (bookId) => {
    const libraryBooks = get().libraryBooks;
    const book = libraryBooks.find(book => book.book_id === bookId);
    return book ? book.status : null;
  },

  // Check if book is in library
  isBookInLibrary: (bookId) => {
    const libraryBooks = get().libraryBooks;
    return libraryBooks.some(book => book.book_id === bookId);
  },
}));

// 🔧 Initialize debug functions when module loads
if (typeof window !== 'undefined') {
  // Auto-initialize debug functions for notifications store
  setTimeout(() => {
    try {
      const notificationsStore = useNotificationsStore.getState();
      if (notificationsStore._debugInit) {
        notificationsStore._debugInit();
        console.log('🔧 Debug functions initialized for notifications store');
      }
    } catch (error) {
      console.error('Failed to initialize debug functions:', error);
    }
  }, 1000);
}