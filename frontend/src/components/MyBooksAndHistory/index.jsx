import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// Force reload check
console.log('🚀 MyBooksAndHistory component loaded:', new Date().toLocaleTimeString());
import { 
  BookOpenIcon, 
  StarIcon,
  HeartIcon,
  BookmarkIcon,
  ClockIcon,
  ChartBarIcon,
  EyeIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon,
  CalendarIcon,
  FaceSmileIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { 
  BookOpenIcon as BookOpenSolid,
  StarIcon as StarSolid,
  HeartIcon as HeartSolid,
  BookmarkIcon as BookmarkSolid,
  TrophyIcon,
  CalendarIcon as CalendarSolid,
  FireIcon
} from '@heroicons/react/24/solid';
import BookmarkManager from '../BookmarkManager';
import { useAuthStore, useReadingStore } from '../../store';

const MyBooksAndHistory = () => {
  const { user } = useAuthStore();
  const { bookmarks, fetchBookmarks } = useReadingStore();
  const navigate = useNavigate();
  
  // Get user ID from auth store
  const userId = user?.id;
  
  // Debug bookmarks state changes
  useEffect(() => {
    console.log('📚 Bookmarks state changed:', {
      length: bookmarks?.length,
      first_item: bookmarks?.[0],
      is_array: Array.isArray(bookmarks),
      full_bookmarks: bookmarks
    });
    
    // Manual test - force fetch bookmarks if empty and userId exists
    if (userId && (!bookmarks || bookmarks.length === 0)) {
      console.log('🔄 Force fetching bookmarks due to empty state');
      setTimeout(() => {
        fetchBookmarks(userId);
      }, 1000);
    }
  }, [bookmarks, userId, fetchBookmarks]);
  const [librarySubTab, setLibrarySubTab] = useState('all');
  
  // Debug when librarySubTab changes
  useEffect(() => {
    console.log('🔄 Library sub-tab changed to:', librarySubTab);
  }, [librarySubTab]);
  
  // Library state
  const [books, setBooks] = useState([]);
  const [libraryStats, setLibraryStats] = useState({});
  const [selectedBook, setSelectedBook] = useState(null);
  const [showBookmarkModal, setShowBookmarkModal] = useState(false);
  
  // History state
  const [history, setHistory] = useState([]);
  const [historyStats, setHistoryStats] = useState({});
  const [topBooks, setTopBooks] = useState([]);
  const [periodStats, setPeriodStats] = useState([]);
  const [historyFilter, setHistoryFilter] = useState({
    days: 30,
    group_by: 'date'
  });
  
  const [loading, setLoading] = useState(false);
  
  // Debug user ID and trigger effect manually
  console.log('👤 MyBooksAndHistory - User ID from auth:', userId);
  console.log('👤 Full user object:', user);
  console.log('👤 useEffect dependencies check:', { userId, fetchBookmarks });
  console.log('📚 Current bookmarks state:', {
    bookmarks_length: bookmarks?.length,
    bookmarks_is_array: Array.isArray(bookmarks),
    bookmarks_type: typeof bookmarks,
    bookmarks_sample: bookmarks?.[0] ? {
      book_id: bookmarks[0].book_id,
      title: bookmarks[0].title || bookmarks[0].book_title,
      author: bookmarks[0].author || bookmarks[0].book_author,
      book_title: bookmarks[0].book_title,
      book_author: bookmarks[0].book_author
    } : null,
    bookmarks_all_titles: bookmarks?.map(b => b.title || b.book_title),
    store_test: useReadingStore.getState().bookmarks?.length
  });
  
  // Debug: Check if there's mismatch between user.id and what's being passed
  if (user && user.id !== userId) {
    console.warn('⚠️ User ID mismatch detected:', {
      user_id_from_user_object: user.id,
      userId_variable: userId,
      full_user: user
    });
  }

  // Load bookmarks when component mounts
  useEffect(() => {
    console.log('🔍 Loading bookmarks with userId:', userId);
    console.log('🔍 Current bookmarks before fetch:', bookmarks);
    if (userId) {
      console.log('🚀 Calling fetchBookmarks with userId:', userId);
      fetchBookmarks(userId).then(() => {
        console.log('✅ fetchBookmarks completed');
      }).catch(err => {
        console.error('❌ fetchBookmarks failed:', err);
      });
    } else {
      console.warn('⚠️ No userId available, cannot fetch bookmarks');
    }
  }, [userId, fetchBookmarks]);

  // 🔄 SYNC PROFILE HEADER: Update whenever books or historyStats change
  useEffect(() => {
    const updateProfileHeader = () => {
      // Update total books count
      const totalBooksElement = document.getElementById('profile-total-books');
      if (totalBooksElement) {
        totalBooksElement.textContent = books.length;
      }
      
      // Update completed books count (use libraryStats for consistency)
      const completedElement = document.getElementById('profile-completed-books');
      if (completedElement) {
        const completedCount = libraryStats?.completed || 0;
        completedElement.textContent = completedCount;
      }
      
      // Update reading time (if historyStats available)
      const timeElement = document.getElementById('profile-reading-time');
      if (timeElement && historyStats?.total_reading_time !== undefined) {
        const formattedTime = formatDuration(historyStats.total_reading_time || 0);
        timeElement.textContent = formattedTime;
      }
      
      console.log('🔄 Profile header synced:', {
        totalBooks: books.length,
        completedBooks: libraryStats?.completed || 0,
        readingTime: historyStats?.total_reading_time || 0
      });
    };
    
    updateProfileHeader();
  }, [books, historyStats]); // Run when books or historyStats change

  // Fetch library data
  const fetchLibrary = async (status = 'all', skipThrottle = false) => {
    if (!userId) return;
    
    // Add throttling to prevent too many API calls (can be skipped for important updates)
    if (!skipThrottle) {
      const now = Date.now();
      const lastFetch = sessionStorage.getItem('lastLibraryFetch');
      if (lastFetch && now - parseInt(lastFetch) < 2000) {
        console.log('⏱️ Fetch throttled - less than 2s since last fetch');
        return;
      }
    }
    
    setLoading(true);
    try {
      // IMPORTANT: Always fetch 'all' status to get complete book list for tab counting
      // This ensures calculateTabCounts can see all books regardless of current tab filter
      const fetchStatus = 'all'; // Always fetch ALL books, not filtered
      const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${userId}&status=${fetchStatus}`);
      const result = await response.json();
      
      if (result.success) {
        setBooks(result.data.books);
        setLibraryStats(result.data.stats);
        
        // Debug: Log stats and books count
        console.log('📊 Library Stats from API:', result.data.stats);
        console.log('📚 Books received:', result.data.books?.length);
        
        // 🖼️ DEBUG: Log cover images
        result.data.books?.forEach(book => {
          console.log(`📖 ${book.title} (ID: ${book.book_id}):`, {
            cover_url: book.cover_image_url,
            has_cover: !!book.cover_image_url,
            cover_length: book.cover_image_url?.length
          });
        });
        
        console.log('📖 Currently reading books:', result.data.books?.filter(book => {
          const actualStatus = book.calculated_status || book.status;
          return actualStatus === 'currently_reading' || actualStatus === 'reading';
        }).length);
        
        sessionStorage.setItem('lastLibraryFetch', Date.now().toString());
      } else {
        console.error('Failed to fetch library:', result.message);
      }
    } catch (error) {
      console.error('Error fetching library:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch reading history
  const fetchHistory = async () => {
    if (!userId) return;
    
    try {
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/library/get-reading-history.php?user_id=${userId}&days=${historyFilter.days}&group_by=${historyFilter.group_by}`
      );
      const result = await response.json();
      
      if (result.success) {
        setHistory(result.data.reading_sessions || []);
        const newHistoryStats = result.data.overall_stats || {};
        setHistoryStats(newHistoryStats);
        setTopBooks(result.data.top_books || []);
        setPeriodStats(result.data.period_stats || []);
        
        // 🔄 UPDATE PROFILE HEADER: Sync all statistics
        const updateProfileStats = () => {
          // Update reading time
          const timeElement = document.getElementById('profile-reading-time');
          if (timeElement) {
            const formattedTime = formatDuration(newHistoryStats?.total_reading_time || 0);
            timeElement.textContent = formattedTime;
          }
          
          // Update total books count
          const totalBooksElement = document.getElementById('profile-total-books');
          if (totalBooksElement) {
            totalBooksElement.textContent = books.length;
          }
          
          // Update completed books count (use libraryStats for consistency)
          const completedElement = document.getElementById('profile-completed-books');
          if (completedElement) {
            const completedCount = libraryStats?.completed || 0;
            completedElement.textContent = completedCount;
          }
          
          console.log('✅ Updated all profile header stats');
        };
        
        updateProfileStats();
      } else {
        console.error('Failed to fetch history:', result.message);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  // Update book status
  const updateBookStatus = async (bookId, newStatus, totalPages = 1) => {
    try {
      console.log('🔄 Updating book status:', { bookId, newStatus, userId, totalPages });
      
      // Find the book to get current progress
      const book = books.find(b => b.book_id === bookId);
      const currentPageValue = book?.current_page || totalPages; // Default to total pages if marking as complete
      
      // 🚫 VALIDATION: Check progress before marking as completed
      if (newStatus === 'completed' && book) {
        const progressPercent = book.progress_percentage || 0;
        const currentPage = book.current_page || 0;
        const totalPagesCount = book.total_pages || totalPages;
        
        if (progressPercent < 95) {
          alert(`⚠️ Chưa đọc xong sách!\n\nBạn mới đọc ${currentPage}/${totalPagesCount} trang (${progressPercent.toFixed(1)}%).\n\nCần đọc ít nhất 95% để đánh dấu hoàn thành.`);
          return;
        }
      }
      
      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-book-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          status: newStatus,
          progress_percentage: newStatus === 'completed' ? 100 : undefined,
          current_page: currentPageValue
        })
      });
      
      const result = await response.json();
      console.log('✅ Update response:', result);
      
      if (result.success) {
        console.log('✅ Status updated successfully, refreshing library');
        // Refresh library after successful update
        await fetchLibrary(librarySubTab);
        
        // Show toast notification
        if (newStatus === 'completed') {
          console.log('🎉 Book marked as completed!');
        }
      } else {
        console.error('❌ Update failed:', result.message);
        alert('Cập nhật thất bại: ' + result.message);
      }
    } catch (error) {
      console.error('❌ Error updating book status:', error);
      alert('Lỗi cập nhật: ' + error.message);
    }
  };

  const continueReading = (book) => {
    // Chuyển đến trang đọc với vị trí hiện tại
    let readUrl = `/reader/${book.book_id}`;
    
    // Debug log để check
    console.log('🔄 Profile Continue Reading:', {
      book_id: book.book_id,
      title: book.title,
      current_page: book.current_page,
      current_chapter: book.current_chapter,
      page_in_chapter: book.page_in_chapter
    });
    
    // Thêm parameter để tiếp tục đọc từ vị trí hiện tại
    const params = new URLSearchParams();
    
    // Ưu tiên current_page vì nó chính xác hơn
    // current_page được lưu trực tiếp từ Reader component
    if (book.current_page && book.current_page > 0) {
      params.append('page', book.current_page);
      params.append('continue', 'true');
      console.log('📄 Navigating to page:', book.current_page);
    } else if (book.current_chapter && book.current_chapter > 0) {
      // Fallback: nếu không có page, dùng chapter
      params.append('chapter', book.current_chapter);
      params.append('continue', 'true');
      console.log('📖 Navigating to chapter:', book.current_chapter);
    }
    
    // Thêm referrer để biết nơi quay về
    params.append('from', 'profile');
    
    if (params.toString()) {
      readUrl += `?${params.toString()}`;
    }
    
    console.log('🔗 Final URL:', readUrl);
    navigate(readUrl);
  };

  const startReading = (book) => {
    // For completed books (read from beginning), set chapter=1 and start=true
    // For new books, just navigate normally
    const isRereadingCompleted = book.status === 'completed';
    
    if (isRereadingCompleted) {
      // Reset progress first, then navigate to chapter 1
      resetBookProgress(book.book_id);
      setTimeout(() => {
        const startUrl = `/reader/${book.book_id}?chapter=1&start=true&from=profile`;
        navigate(startUrl);
      }, 500);
    } else {
      // For new/ongoing books, navigate with continue parameter
      const startUrl = `/reader/${book.book_id}?continue=true&from=profile`;
      navigate(startUrl);
    }
  };

  // Function để reset book progress về đầu (dành cho "Đọc lại từ đầu")
  const resetBookProgress = async (bookId) => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-chapter-progress.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          current_chapter: 0, // Reset về 0 = want_to_read, sẽ chuyển thành currently_reading khi đọc chapter 1
          reading_time_minutes: 0
        })
      });
      
      const result = await response.json();
      if (result.success) {
        console.log('📖 Book progress reset successfully:', result.data);
        // Refresh library để update UI
        fetchLibrary(librarySubTab);
      } else {
        console.error('Failed to reset book progress:', result.message);
      }
    } catch (error) {
      console.error('Error resetting book progress:', error);
    }
  };

  const removeFromLibrary = async (bookId) => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/remove-from-library.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId
        })
      });
      
      const result = await response.json();
      if (result.success) {
        // If in bookmarked tab, refresh bookmarks
        if (librarySubTab === 'bookmarked') {
          await fetchBookmarks(userId);
        }
        // Refresh library for other tabs
        fetchLibrary(librarySubTab);
        console.log('✅ Book removed successfully');
      } else {
        console.error('❌ Failed to remove book:', result.message);
      }
    } catch (error) {
      console.error('❌ Error removing from library:', error);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchLibrary(librarySubTab);
      fetchHistory();
    }
  }, [librarySubTab, userId]); // Removed historyFilter to reduce triggers

  // Listen for refresh events from parent component
  // When user clicks a different tab, fetch that tab's data (skip throttle for immediate response)
  useEffect(() => {
    if (userId && librarySubTab) {
      console.log('📑 Library sub-tab changed to:', librarySubTab);
      fetchLibrary(librarySubTab, true); // skipThrottle = true when user explicitly clicks tab
    }
  }, [librarySubTab, userId]);

  useEffect(() => {
    const handleRefreshLibrary = () => {
      console.log('🔄 MyBooksAndHistory received refreshLibrary event');
      
      if (userId) {
        fetchLibrary(librarySubTab, true); // skipThrottle = true for event-triggered updates
        fetchHistory();
        console.log('📚 Refreshing library and history data');
      }
    };

    // Thêm listener cho chapter progress updates từ Reader
    const handleChapterProgress = (e) => {
      console.log('📊 Chapter progress updated in Profile, refreshing...', e.detail);
      fetchLibrary(librarySubTab, true); // skipThrottle = true
    };

    // Auto-refresh when page becomes visible (user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('👁️ Page became visible - auto-refreshing library (skip throttle)');
        if (userId) {
          fetchLibrary(librarySubTab, true); // skipThrottle = true
          fetchHistory();
        }
      }
    };

    window.addEventListener('refreshLibrary', handleRefreshLibrary);
    window.addEventListener('chapterProgressUpdated', handleChapterProgress);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('refreshLibrary', handleRefreshLibrary);
      window.removeEventListener('chapterProgressUpdated', handleChapterProgress);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userId, librarySubTab, fetchLibrary, fetchHistory]);

  const formatReadingTime = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes} phút`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours} giờ ${mins > 0 ? mins + ' phút' : ''}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'currently_reading': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'want_to_read': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'bookmarked': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getMoodEmoji = (rating) => {
    switch (rating) {
      case 1: return '😢';
      case 2: return '😕';
      case 3: return '😐';
      case 4: return '😊';
      case 5: return '😍';
      default: return '😐';
    }
  };

  // Helper function: Tính trạng thái chính xác - TRUST API CALCULATED_STATUS
  const getActualStatus = (book) => {
    // TRUST API: calculated_status is source of truth
    const apiStatus = book.calculated_status || book.status;
    
    // Convert 'reading' to 'currently_reading' for consistency
    if (apiStatus === 'reading') {
      return 'currently_reading';
    }
    
    // Return API status directly
    return apiStatus;
  };

  // Calculate tab counts from actual books using getActualStatus (not from API stats)
  const calculateTabCounts = useMemo(() => {
    const currentlyReadingCount = books.filter(book => getActualStatus(book) === 'currently_reading').length;
    const completedCount = books.filter(book => getActualStatus(book) === 'completed').length;
    const wantToReadCount = books.filter(book => getActualStatus(book) === 'want_to_read').length;
    const allCount = books.length;
    
    return {
      all: allCount,
      currently_reading: currentlyReadingCount,
      completed: completedCount,
      want_to_read: wantToReadCount,
      bookmarked: libraryStats?.bookmarked || 0 // Bookmarked comes from separate store
    };
  }, [books]);

  // 🔄 SYNCED TAB COUNTS: Use libraryStats from API
  const syncedTabCounts = useMemo(() => {
    // Use libraryStats from API for accurate counts
    return {
      all: libraryStats?.all || books.length, // Use API stats first, fallback to books.length
      currently_reading: libraryStats?.currently_reading || calculateTabCounts.currently_reading,
      completed: libraryStats?.completed || 0,
      bookmarked: libraryStats?.bookmarked || 0
    };
  }, [libraryStats, books.length, calculateTabCounts]);

  const libraryTabs = [
    { 
      id: 'all', 
      name: 'Tất cả sách', 
      icon: BookOpenIcon, 
      count: syncedTabCounts.all
    },
    { id: 'currently_reading', name: 'Đang đọc', icon: BookOpenIcon, count: syncedTabCounts.currently_reading, emoji: '📖' },
    { id: 'completed', name: 'Đã hoàn thành', icon: TrophyIcon, count: syncedTabCounts.completed, emoji: '🏆' },
    { id: 'bookmarked', name: 'Danh sách yêu thích', icon: BookmarkIcon, count: syncedTabCounts.bookmarked, emoji: '❤️' }
  ];

  const getStatusText = (status) => {
    switch (status) {
      case 'currently_reading': return 'Đang đọc';
      case 'want_to_read': return ''; // Không hiển thị label cho "Muốn đọc"
      case 'completed': return 'Đã hoàn thành';
      case 'bookmarked': return 'Danh sách yêu thích';
      default: return status;
    }
  };

  // Render bookmarked book card - card layout with horizontal info like image 1
  const renderBookmarkedCard = (book) => {
    console.log('🔍 Debugging renderBookmarkedCard:', {
      book_id: book.book_id,
      title: book.title,
      current_page: book.current_page,
      total_pages: book.total_pages,
    });
    
    // 🎯 SMART READING LOGIC: Check if user has progress
    const hasProgress = book && book.current_page > 0;
    const buttonText = hasProgress ? 'Tiếp tục đọc' : 'Bắt đầu đọc';
    const buttonAction = hasProgress ? continueReading : startReading;
    
    console.log('🤖 Smart Reading Decision:', {
      bookId: book.book_id,
      hasProgress,
      currentPage: book.current_page,
      buttonText,
      actionFunction: buttonAction.name
    });
    
    // Helper function to generate book cover placeholder
    const generatePlaceholder = (title, bookId) => {
      const colors = [
        { from: '#667eea', to: '#764ba2' },
        { from: '#f093fb', to: '#f5576c' },
        { from: '#4facfe', to: '#00f2fe' },
        { from: '#43e97b', to: '#38f9d7' },
        { from: '#fa709a', to: '#fee140' },
        { from: '#30cfd0', to: '#330867' }
      ];
      const colorPair = colors[bookId % colors.length];
      const initial = title ? title.charAt(0).toUpperCase() : '📚';
      
      return `data:image/svg+xml,%3Csvg width='120' height='160' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3ClinearGradient id='g${bookId}' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:${colorPair.from}'/%3E%3Cstop offset='100%25' style='stop-color:${colorPair.to}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='160' fill='url(%23g${bookId})'/%3E%3Ctext x='60' y='70' font-family='Arial' font-size='48' fill='white' text-anchor='middle' font-weight='bold' opacity='0.9'%3E${initial}%3C/text%3E%3Ctext x='60' y='95' font-family='Arial' font-size='32' fill='white' text-anchor='middle' opacity='0.7'%3E📖%3C/text%3E%3C/svg%3E`;
    };
    
    return (
      <div key={book.book_id} className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="flex items-start space-x-4">
          {/* Book Cover */}
          <div className="flex-shrink-0">
            <img 
              src={book.cover_image_url && book.cover_image_url.trim() ? 
                `http://localhost/webdocsach/backend/api/system/proxy-image.php?url=${encodeURIComponent(book.cover_image_url)}` : 
                generatePlaceholder(book.title, book.book_id)
              } 
              alt={book.title}
              className="w-20 h-28 object-cover rounded-lg border border-gray-200 shadow-md"
              onError={(e) => {
                // If proxy image fails, use placeholder
                e.target.src = generatePlaceholder(book.title, book.book_id);
                e.target.onerror = null;
              }}
              loading="lazy"
            />
          </div>
          
          {/* Book Info - like image 1 layout */}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 text-xl mb-2 leading-tight">
              {book.title || book.book_title || book.name || "Tên sách không xác định"}
            </h3>
            <p className="text-gray-600 text-base mb-4">
              {book.author || book.book_author || book.writer || "Tác giả không xác định"}
            </p>
            
            {/* Action Buttons */}
            <div className="flex gap-2">
              <button 
                onClick={() => buttonAction(book)}
                className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
              >
                <BookOpenIcon className="w-4 h-4 mr-1" />
                {buttonText}
              </button>
              
              <button 
                onClick={() => removeFromLibrary(book.book_id)}
                className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
              >
                <TrashIcon className="w-4 h-4 mr-1" />
                Xóa
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Add debug logs to trace current_page and total_pages in renderBookCard
  const renderBookCard = (book) => {
    console.log('🔍 Debugging renderBookCard:', {
      book_id: book.book_id,
      title: book.title,
      current_page: book.current_page,
      total_pages: book.total_pages,
    });

    // Tính actual status dựa trên page-based progress
    const actualStatus = getActualStatus(book);
    
    // PRIORITIZE: Always use current_page from database (set by Reader component)
    let currentPage = book.current_page && book.current_page > 0 ? book.current_page : 0;
    
    console.log('📄 Current page from API:', {
      title: book.title,
      current_page: book.current_page,
      current_chapter: book.current_chapter,
      finalCurrentPage: currentPage
    });
    
    // Ưu tiên calculated pages (như Reader) thay vì database total_pages
    const dbTotalPages = book.total_pages || 1;
    
    // Sửa logic estimation: Ưu tiên sách "Tôi Tài Giỏi" với 5 chapters
    let calculatedPages = null;
    
    // Debug log để check
    console.log('🔍 Profile Book Debug:', {
      title: book.title,
      chapter_count: book.chapter_count,
      currentPage,
      dbTotalPages
    });
    
    // Hard-code cho sách "Tôi Tài Giỏi" có 5 chapters = ~12 pages
    if (book.title && book.title.includes('Tôi Tài Giỏi')) {
      calculatedPages = 12; // Force 12 pages for this book
      console.log('📖 Using hardcoded 12 pages for Tôi Tài Giỏi');
    } else if (book.chapter_count && book.chapter_count > 0) {
      calculatedPages = book.chapter_count * 2.4; // Estimate ~2.4 pages per chapter
      console.log('📊 Using chapter estimation:', calculatedPages);
    } else if (currentPage > dbTotalPages) {
      // Nếu current_page vượt quá db total_pages, estimate dựa trên current_page
      calculatedPages = currentPage + 2; // Add small buffer
      console.log('📈 Using current_page buffer:', calculatedPages);
    }
    
    const totalPages = (calculatedPages && calculatedPages > dbTotalPages) ? 
      Math.round(calculatedPages) : dbTotalPages;
    
    console.log('📋 Profile Final totalPages:', totalPages);
    
    console.log('📊 MyBooks totalPages calculation:', {
      book_title: book.title,
      db_total_pages: dbTotalPages,
      calculated_pages: calculatedPages,
      final_total_pages: totalPages,
      current_page: currentPage
    });
    
    const rawProgress = totalPages > 0 ? Math.round((currentPage * 100) / totalPages) : 0;
    const actualProgress = Math.min(Math.max(rawProgress, 0), 100); // Clamp between 0-100%
    
    // Helper function to generate book cover placeholder (same as renderBookmarkedCard)
    const generatePlaceholder = (title, bookId) => {
      const colors = [
        { from: '#667eea', to: '#764ba2' },
        { from: '#f093fb', to: '#f5576c' },
        { from: '#4facfe', to: '#00f2fe' },
        { from: '#43e97b', to: '#38f9d7' },
        { from: '#fa709a', to: '#fee140' },
        { from: '#30cfd0', to: '#330867' }
      ];
      const colorPair = colors[bookId % colors.length];
      const initial = title ? title.charAt(0).toUpperCase() : '📚';
      
      return `data:image/svg+xml,%3Csvg width='120' height='160' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3ClinearGradient id='g${bookId}' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:${colorPair.from}'/%3E%3Cstop offset='100%25' style='stop-color:${colorPair.to}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='160' fill='url(%23g${bookId})'/%3E%3Ctext x='60' y='70' font-family='Arial' font-size='48' fill='white' text-anchor='middle' font-weight='bold' opacity='0.9'%3E${initial}%3C/text%3E%3Ctext x='60' y='95' font-family='Arial' font-size='32' fill='white' text-anchor='middle' opacity='0.7'%3E📖%3C/text%3E%3C/svg%3E`;
    };
    
    return (
      <div key={book.book_id} className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="flex items-start space-x-4">
          {/* Book Cover */}
          <div className="flex-shrink-0">
            <img 
              src={book.cover_image_url && book.cover_image_url.trim() ? 
                `http://localhost/webdocsach/backend/api/system/proxy-image.php?url=${encodeURIComponent(book.cover_image_url)}` : 
                generatePlaceholder(book.title, book.book_id)
              } 
              alt={book.title}
              className="w-20 h-28 object-cover rounded-lg border border-gray-200 shadow-md"
              onError={(e) => {
                // If proxy image fails, use placeholder
                e.target.src = generatePlaceholder(book.title, book.book_id);
                e.target.onerror = null;
              }}
              loading="lazy"
            />
          </div>
          
          {/* Book Info */}
          <div className="flex-grow min-w-0">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-grow">
                <h3 className="font-semibold text-gray-900 text-lg mb-1 truncate">{book.title}</h3>
                <p className="text-gray-600 text-sm mb-2">{book.author}</p>
                
                {/* Status Badge - chỉ hiển thị khi không phải want_to_read */}
                {actualStatus !== 'want_to_read' && (
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(actualStatus)}`}>
                    {getStatusText(actualStatus)}
                    {book.debug_info && (
                      <span className="ml-1 text-xs opacity-75">
                        ({currentPage}/{totalPages})
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          
            {/* Page Progress Bar - hiển thị cho tất cả sách có tiến độ */}
            {currentPage > 0 && totalPages > 0 && (
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>
                    📖 Tiến độ: Trang {currentPage}/{totalPages}
                    {actualStatus === 'completed' && (
                      <span className="ml-1 text-green-600">✅ Hoàn thành</span>
                    )}
                  </span>
                  <span className={`font-medium ${
                    actualStatus === 'completed' ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {actualProgress}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${
                      actualStatus === 'completed' 
                        ? 'bg-gradient-to-r from-green-400 to-green-600'
                        : 'bg-gradient-to-r from-blue-400 to-blue-600'
                    }`}
                    style={{ width: `${Math.min(actualProgress, 100)}%` }}
                  ></div>
                </div>
                {/* Page completion status */}
                <div className="mt-1 text-xs text-gray-500">
                  {actualStatus === 'want_to_read' && currentPage === 0 && (
                    book.status === 'completed' ? 
                    '🔄 Đã reset về đầu - sẵn sàng đọc lại' : 
                    'Chưa bắt đầu đọc'
                  )}
                  {actualStatus === 'currently_reading' && `Đang đọc trang ${currentPage}`}
                  {actualStatus === 'completed' && '🎉 Đã đọc xong toàn bộ!'}
                </div>
              </div>
            )}
          
            {/* Action Buttons - dựa trên actual status */}
            <div className="flex gap-2">
              {/* Continue Reading */}
              {actualStatus === 'currently_reading' && (
                <button 
                  onClick={() => continueReading(book)}
                  className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                >
                  <BookOpenIcon className="w-4 h-4 mr-1" />
                  Tiếp tục từ trang {currentPage}
                </button>
              )}
              
              {/* Start Reading */}
              {actualStatus === 'want_to_read' && (
                <button 
                  onClick={() => startReading(book)}
                  className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                >
                  <BookOpenIcon className="w-4 h-4 mr-1" />
                  {currentPage === 0 && book.status === 'completed' ? 'Đọc lại từ đầu' : 'Bắt đầu đọc'}
                </button>
              )}
              
              {/* Manual Mark as Complete - chỉ hiện khi chưa hoàn thành */}
              {actualStatus === 'currently_reading' && currentPage < totalPages && (
                <button 
                  onClick={() => updateBookStatus(book.book_id, 'completed', totalPages)}
                  className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                >
                  <TrophyIcon className="w-4 h-4 mr-1" />
                  Đánh dấu hoàn thành
                </button>
              )}

              {/* Completed Book - Read Again */}
              {actualStatus === 'completed' && (
                <button 
                  onClick={() => startReading(book)}
                  className="inline-flex items-center px-3 py-1.5 bg-amber-600 text-white text-sm rounded-md hover:bg-amber-700 transition-colors"
                >
                  <BookOpenIcon className="w-4 h-4 mr-1" />
                  Đọc lại từ đầu
                </button>
              )}
              
              {/* Chapter completion status */}
              {actualStatus === 'completed' && (
                <div className="inline-flex items-center px-3 py-1.5 bg-green-100 text-green-800 text-sm rounded-md">
                  <TrophyIcon className="w-4 h-4 mr-1" />
                  Đã hoàn thành!
                </div>
              )}



              {/* Remove Button */}
              <button 
                onClick={() => removeFromLibrary(book.book_id)}
                className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
              >
                <TrashIcon className="w-4 h-4 mr-1" />
                Xóa
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Group history sessions by date
  const groupedHistory = history.reduce((groups, session) => {
    // Handle invalid dates safely
    const sessionDate = session.session_start;
    if (!sessionDate) return groups;
    
    const dateObj = new Date(sessionDate);
    if (isNaN(dateObj.getTime())) return groups; // Skip invalid dates
    
    const date = dateObj.toISOString().split('T')[0];
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(session);
    return groups;
  }, {});

  if (!userId) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Cần đăng nhập</h2>
        <p className="text-gray-600 mb-6">Vui lòng đăng nhập để xem thư viện và lịch sử đọc</p>
      </div>
    );
  }

  // Combine books with bookmarks for display
  const allBooksForDisplay = useMemo(() => {
    console.log('🔍 allBooksForDisplay calculation:', {
      librarySubTab,
      bookmarks_length: bookmarks?.length,
      bookmarks_sample: bookmarks?.[0],
      books_length: books?.length
    });
    
    if (librarySubTab === 'bookmarked') {
      // For bookmarked tab, show bookmark data
      const result = bookmarks?.map(bookmark => ({
        ...bookmark,
        book_id: bookmark.book_id,
        status: 'bookmarked'
      })) || [];
      
      console.log('📚 Bookmarked tab result:', result);
      return result;
    }
    return books;
  }, [books, bookmarks, librarySubTab]);

  // Filter books based on current tab
  const filteredBooks = allBooksForDisplay.filter(book => {
    // For 'all' tab: show ALL books (no filtering by status)
    if (librarySubTab === 'all') {
      return true;
    }
    
    if (librarySubTab === 'bookmarked') return true; // Show all bookmarks
    
    // Use actual status for filtering
    const actualStatus = getActualStatus(book);
    
    // Debug log for "Tôi Tài Giỏi" book
    if (book.title?.includes('Tôi Tài Giỏi')) {
      console.log('🔍 DEBUG "Tôi Tài Giỏi" book DETAILED:', {
        title: book.title,
        dbStatus: book.status,
        calculated_status: book.calculated_status,
        current_page: book.current_page,
        total_pages: book.total_pages,
        chapter_count: book.chapter_count,
        progress_percentage: book.progress_percentage,
        actualStatus: actualStatus,
        librarySubTab: librarySubTab,
        shouldShow: actualStatus === librarySubTab,
        fullBookObject: book
      });
    }
    
    return actualStatus === librarySubTab;
  });

  // Debug: Count actual currently_reading books
  React.useEffect(() => {
    if (librarySubTab === 'currently_reading') {
      const currentlyReadingCount = allBooksForDisplay.filter(book => {
        const actualStatus = getActualStatus(book);
        return actualStatus === 'currently_reading';
      }).length;
      
      // Count actual currently reading books for accurate tab display
      const actualCurrentlyReading = allBooksForDisplay.filter(book => {
        const actualStatus = getActualStatus(book);
        return actualStatus === 'currently_reading' || actualStatus === 'reading';
      }).length;
      
      // Update libraryTabs count dynamically (hacky but works)
      const currentlyReadingTab = document.querySelector('[data-tab="currently_reading"] .px-2');
      if (currentlyReadingTab && actualCurrentlyReading !== (libraryStats?.currently_reading || 0)) {
        currentlyReadingTab.textContent = actualCurrentlyReading.toString();
      }
      
      console.log('🔢 Tab Count Fix:', {
        statsFromAPI: libraryStats?.currently_reading,
        actualCurrentlyReadingCount: actualCurrentlyReading,
        displayedBooksCount: filteredBooks.length
      });
    }
  }, [librarySubTab, allBooksForDisplay, libraryStats, filteredBooks]);

  return (
    <div className="space-y-8">
      {/* Combined Title */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">📚 Thư viện của tôi</h1>
        <p className="text-gray-600">Quản lý sách yêu thích và theo dõi hoạt động đọc của bạn</p>
      </div>

      {/* Quick Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpenIcon className="w-5 h-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Tổng sách trong thư viện</p>
              <p className="text-xl font-semibold text-gray-900">{libraryStats?.all || 0}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrophyIcon className="w-5 h-5 text-green-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Sách hoàn thành</p>
              <p className="text-xl font-semibold text-gray-900">{historyStats?.completed_books || 0}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <ClockIcon className="w-5 h-5 text-purple-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Tổng thời gian đọc</p>
              <p className="text-xl font-semibold text-gray-900">
                {formatDuration(historyStats?.total_reading_time || 0)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <CalendarIcon className="w-5 h-5 text-orange-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Phiên đọc</p>
              <p className="text-xl font-semibold text-gray-900">{historyStats?.total_sessions || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Library Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">📖 Thư viện sách của bạn</h2>
        </div>

        {/* Library Sub-tabs */}
        <div className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-2 shadow-lg">
          <div className="flex flex-wrap gap-2">
            {libraryTabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  data-tab={tab.id}
                  onClick={() => {
                    console.log('🔘 Tab clicked:', tab.id, 'Current tab:', librarySubTab);
                    setLibrarySubTab(tab.id);
                  }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    librarySubTab === tab.id
                      ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg"
                      : "text-gray-600 hover:bg-white/80 hover:text-gray-900"
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  <span>{tab.emoji}</span>
                  <span className="ml-1">{tab.name}</span>
                  {tab.count > 0 && (
                    <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                      librarySubTab === tab.id 
                        ? 'bg-blue-200 text-blue-800' 
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Books List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">Đang tải dữ liệu thư viện...</p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-12">
            <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Chưa có sách nào
            </h3>
            <p className="text-gray-500 mb-4">
              {librarySubTab === 'all' 
                ? 'Bạn chưa thêm sách nào vào thư viện' 
                : `Không có sách nào ở trạng thái "${libraryTabs.find(t => t.id === librarySubTab)?.name}"`
              }
            </p>
          </div>
        ) : (
          <div>
            {/* Different layouts for different tabs */}
            {(() => {
              console.log('🔍 Current librarySubTab:', librarySubTab);
              console.log('🔍 Is bookmarked?', librarySubTab === 'bookmarked');
              console.log('🔍 Filtered books count:', filteredBooks.length);
              
              if (librarySubTab === 'bookmarked') {
                console.log('📚 BOOKMARKED TAB - Using renderBookmarkedCard, books:', filteredBooks.length);
                filteredBooks.forEach(book => console.log('📖 Book in bookmarked:', book.title || 'NO TITLE'));
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredBooks.map(renderBookmarkedCard)}
                  </div>
                );
              } else {
                console.log('📚 OTHER TABS - Using renderBookCard for:', librarySubTab);
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredBooks.map(renderBookCard)}
                  </div>
                );
              }
            })()}
          </div>
        )}
      </div>

      {/* Bookmark Manager Modal */}
      <BookmarkManager
        isOpen={showBookmarkModal}
        onClose={() => setShowBookmarkModal(false)}
        book={selectedBook}
        userId={userId}
        onBookmarkCreated={() => fetchLibrary(librarySubTab)}
      />
    </div>
  );
};

export default MyBooksAndHistory;