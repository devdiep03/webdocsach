// MyLibrary/index.jsx - Thư viện cá nhân với quản lý trạng thái sách
import React, { useState, useEffect } from 'react';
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
  PencilIcon
} from '@heroicons/react/24/outline';
import { 
  BookOpenIcon as BookOpenSolid,
  StarIcon as StarSolid,
  HeartIcon as HeartSolid,
  BookmarkIcon as BookmarkSolid,
  TrophyIcon
} from '@heroicons/react/24/solid';
import BookmarkManager from '../../components/BookmarkManager';
import { useAuthStore, useLibraryStore } from '../../store';

const MyLibrary = () => {
  const { user } = useAuthStore();
  const { syncLibraryStatus } = useLibraryStore();
  const [activeTab, setActiveTab] = useState('all');
  const [books, setBooks] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showBookmarkModal, setShowBookmarkModal] = useState(false);
  
  // Get user ID from auth store - require actual login
  const userId = user?.id;

  // Redirect to login if no user
  if (!user || !userId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Cần đăng nhập</h2>
          <p className="text-gray-600 mb-6">Vui lòng đăng nhập để xem thư viện của bạn</p>
          <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'all', name: 'Tất cả sách', icon: BookOpenIcon, count: stats.all || 0 },
    { id: 'currently_reading', name: 'Đang đọc', icon: BookOpenSolid, count: stats.currently_reading || 0, emoji: '📖' },
    { id: 'want_to_read', name: 'Muốn đọc', icon: StarIcon, count: stats.want_to_read || 0, emoji: '⭐' },
    { id: 'completed', name: 'Đã hoàn thành', icon: TrophyIcon, count: stats.completed || 0, emoji: '🏆' },
    { id: 'bookmarked', name: 'Danh sách yêu thích', icon: BookmarkIcon, count: stats.bookmarked || 0, emoji: '❤️' }
  ];

  // Fetch user library data
  const fetchLibrary = async (status = 'all', showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      // Auto sync before fetching to ensure data is up-to-date
      await syncLibraryStatus(userId);
      
      const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${userId}&status=${status}`);
      const result = await response.json();
      
      if (result.success) {
        setBooks(result.data.books);
        setStats(result.data.stats);
        console.log('✅ Library data refreshed:', {
          status,
          bookCount: result.data.books.length,
          stats: result.data.stats
        });
        // 🔍 DEBUG: Log each book's status info
        result.data.books.forEach(book => {
          console.log(`📖 ${book.title}: status="${book.status}", calculated_status="${book.calculated_status}", current_page=${book.current_page}`);
        });
      } else {
        console.error('Failed to fetch library:', result.message);
      }
    } catch (error) {
      console.error('Error fetching library:', error);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  // Update book status
  const updateBookStatus = async (bookId, newStatus) => {
    try {
      // 🚫 VALIDATION: Check progress before marking as completed
      if (newStatus === 'completed') {
        const bookInList = books.find(b => b.book_id === bookId);
        if (bookInList) {
          const progressPercent = bookInList.progress_percentage || 0;
          const currentPage = bookInList.current_page || 0;
          const totalPages = bookInList.total_pages || 0;
          
          if (progressPercent < 95) {
            alert(`⚠️ Chưa đọc xong sách!\n\nBạn mới đọc ${currentPage}/${totalPages} trang (${progressPercent.toFixed(1)}%).\n\nCần đọc ít nhất 95% để đánh dấu hoàn thành.`);
            return;
          }
        }
      }

      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-book-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          status: newStatus
        })
      });

      const result = await response.json();
      if (result.success) {
        fetchLibrary(activeTab); // Refresh data
      } else {
        alert('Lỗi: ' + result.message);
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Có lỗi xảy ra khi cập nhật trạng thái');
    }
  };

  // Continue reading function - redirect to book reader
  const continueReading = async (book) => {
    try {
      // ✅ QUAN TRỌNG: Cập nhật book status và lịch sử đọc TRƯỚC KHI redirect
      const updateResponse = await fetch('http://localhost/webdocsach/backend/api/library/update-book-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: book.book_id,
          status: 'currently_reading',
          current_page: book.current_page || 1,
          progress_percentage: book.progress_percentage || 0,
          personal_notes: 'Tiếp tục đọc từ thư viện'
        })
      });

      const updateResult = await updateResponse.json();
      if (updateResult.success) {
        console.log('✅ Reading history updated:', updateResult.data.history_updated);
        
        // Refresh library data to show updates
        await fetchLibrary(activeTab, false); // Don't show loading spinner
        
        // Redirect to book reader with correct page parameter
        const targetPage = book.current_page || 1;
        window.location.href = `/reader/${book.book_id}?page=${targetPage}&continue=true&from=profile`;
      } else {
        alert('Lỗi cập nhật lịch sử: ' + updateResult.message);
      }
    } catch (error) {
      console.error('Error continuing reading:', error);
      alert('Có lỗi xảy ra khi tiếp tục đọc');
    }
  };

  // Start reading function - update status and open book
  const startReading = async (book) => {
    try {
      // First update the book status to 'currently_reading'
      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-book-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          book_id: book.book_id,
          status: 'currently_reading'
        })
      });

      const result = await response.json();
      if (result.success) {
        // Add initial reading session
        await fetch('http://localhost/webdocsach/backend/api/library/add-reading-session.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            book_id: book.book_id,
            session_date: new Date().toISOString().split('T')[0],
            reading_time_minutes: 0,
            pages_read: 0,
            progress_before: 0,
            progress_after: 0,
            reading_location: 'Bắt đầu đọc',
            mood_rating: null,
            notes: 'Bắt đầu đọc sách này'
          })
        });

        // Redirect to book reader
        window.location.href = `/reader/${book.book_id}?page=1&start=true`;
      } else {
        alert('Lỗi: ' + result.message);
      }
    } catch (error) {
      console.error('Error starting to read:', error);
      alert('Có lỗi xảy ra khi bắt đầu đọc');
    }
  };

  // Remove book from library
  const removeFromLibrary = async (bookId, bookTitle) => {
    if (!confirm(`Bạn có chắc muốn xóa "${bookTitle}" khỏi thư viện?`)) {
      return;
    }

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
        // Refresh library to show updated list
        fetchLibrary(activeTab);
        console.log('✅ Book removed from library');
      } else {
        alert('Lỗi: ' + result.message);
      }
    } catch (error) {
      console.error('Error removing book:', error);
      alert('Có lỗi xảy ra khi xóa sách');
    }
  };

  useEffect(() => {
    fetchLibrary(activeTab);
  }, [activeTab]);

  // Listen for library updates from reader
  useEffect(() => {
    const handleLibraryUpdate = (event) => {
      console.log('📢 Library update event received:', event.detail);
      // Refresh current tab data with a small delay to ensure backend is updated
      setTimeout(() => {
        fetchLibrary(activeTab);
      }, 500);
    };

    const handleMessage = (event) => {
      if (event.data?.type === 'LIBRARY_UPDATE') {
        console.log('📢 Library update message received');
        // Refresh with delay
        setTimeout(() => {
          fetchLibrary(activeTab);
        }, 500);
      }
    };

    const handleStorageChange = (event) => {
      if (event.key === 'lastLibraryNotification') {
        console.log('📢 Storage change detected, refreshing library');
        setTimeout(() => {
          fetchLibrary(activeTab);
        }, 1000);
      }
    };

    const handleFocus = () => {
      console.log('📢 Window focused, refreshing library');
      fetchLibrary(activeTab);
    };

    // Listen for custom library update events
    window.addEventListener('libraryUpdated', handleLibraryUpdate);
    
    // Listen for window messages (from reader)
    window.addEventListener('message', handleMessage);
    
    // Listen for storage changes (cross-tab communication)
    window.addEventListener('storage', handleStorageChange);
    
    // Listen for window focus (user comes back to tab)
    window.addEventListener('focus', handleFocus);

    // Auto-refresh every 30 seconds to ensure data is current
    const autoRefreshInterval = setInterval(() => {
      console.log('🔄 Auto-refreshing library data');
      fetchLibrary(activeTab);
    }, 30000);

    return () => {
      window.removeEventListener('libraryUpdated', handleLibraryUpdate);
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleFocus);
      clearInterval(autoRefreshInterval);
    };
  }, [activeTab]);

  const formatReadingTime = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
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

  const renderBookCard = (book) => (
    <div key={book.book_id} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
      {/* Book Cover & Basic Info */}
      <div className="flex p-4">
        <div className="flex-shrink-0 mr-4">
          <img 
            src={book.cover_image_url ? 
              `http://localhost/webdocsach/backend/api/system/proxy-image.php?url=${encodeURIComponent(book.cover_image_url)}` : 
              '/placeholder-book.png'
            } 
            alt={book.title}
            className="w-16 h-20 object-cover rounded border"
            onError={(e) => {
              console.log('❌ Image failed to load:', book.cover_image_url);
              e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA2NCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjgwIiBmaWxsPSIjRjNGNEY2Ii8+CjxyZWN0IHg9IjEyIiB5PSIyMCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjIiIGZpbGw9IiM5Q0E0QUYiLz4KPHJlY3QgeD0iMTIiIHk9IjI4IiB3aWR0aD0iMzIiIGhlaWdodD0iMiIgZmlsbD0iIzlDQTRBRiIvPgo8cGF0aCBkPSJNMjggNDRIMzZWNTJIMjhWNDRaIiBmaWxsPSIjOUNBNEFGIi8+CjwvcmVnPgo=';
              e.target.onerror = null;
            }}
            onLoad={() => {
              console.log('✅ Image loaded successfully via proxy');
            }}
          />
        </div>
        
        <div className="flex-grow min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-grow">
              <h3 className="font-playfair text-lg font-semibold text-gray-900 leading-tight">
                {book.title}
              </h3>
              <p className="text-sm text-gray-600 font-lora mt-1">
                {book.author}
              </p>
              
              {/* Status Badge */}
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border mt-2 ${getStatusColor(book.calculated_status || book.status)}`}>
                {tabs.find(tab => tab.id === (book.calculated_status || book.status))?.emoji} {tabs.find(tab => tab.id === (book.calculated_status || book.status))?.name}
              </span>
            </div>
            
            {/* Rating */}
            {(book.average_rating && parseFloat(book.average_rating) > 0) && (
              <div className="flex items-center ml-2">
                {[...Array(5)].map((_, i) => (
                  <StarSolid 
                    key={i}
                    className={`w-4 h-4 ${i < Math.floor(parseFloat(book.average_rating)) ? 'text-yellow-400' : 'text-gray-300'}`}
                  />
                ))}
                <span className="ml-1 text-sm text-gray-600">
                  {parseFloat(book.average_rating).toFixed(1)}
                </span>
              </div>
            )}
          </div>
          
          {/* Progress Bar */}
          {book.calculated_status === 'currently_reading' && (
            <div className="mt-3">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Tiến độ: {book.progress_percentage}%</span>
                <span>Chương {book.current_page}/{book.chapter_count || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${book.progress_percentage}%` }}
                ></div>
              </div>
              {book.debug_info && (
                <div className="text-xs text-gray-400 mt-1">
                  Debug: Ch {book.debug_info.current_chapter}/{book.debug_info.total_chapters} = {book.debug_info.calculated_progress}%
                </div>
              )}
            </div>
          )}
          
          {/* Reading Stats */}
          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
            {book.total_reading_time_minutes > 0 && (
              <div className="flex items-center">
                <ClockIcon className="w-4 h-4 mr-1" />
                <span>{formatReadingTime(book.total_reading_time_minutes)}</span>
              </div>
            )}
            
            {book.bookmark_count > 0 && (
              <div className="flex items-center">
                <BookmarkSolid className="w-4 h-4 mr-1 text-yellow-500" />
                <span>{book.bookmark_count} đánh dấu</span>
              </div>
            )}
            
            {book.last_reading_date && (
              <div className="flex items-center">
                <span>Đọc lần cuối: {new Date(book.last_reading_date).toLocaleDateString('vi-VN')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Action Buttons */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 rounded-b-lg">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {/* Continue Reading */}
            {book.calculated_status === 'currently_reading' && (
              <button 
                onClick={() => continueReading(book)}
                className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
              >
                <BookOpenIcon className="w-4 h-4 mr-1" />
                Tiếp tục từ trang {book.current_page || 1}
              </button>
            )}
            
            {/* Start Reading */}
            {book.calculated_status === 'want_to_read' && (
              <button 
                onClick={() => startReading(book)}
                className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
              >
                <BookOpenIcon className="w-4 h-4 mr-1" />
                Bắt đầu đọc
              </button>
            )}
            
            {/* Mark as Complete */}
            {book.calculated_status === 'currently_reading' && (
              <button 
                onClick={() => updateBookStatus(book.book_id, 'completed')}
                className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
              >
                <TrophyIcon className="w-4 h-4 mr-1" />
                Hoàn thành
              </button>
            )}
          </div>
          
          {/* Secondary Actions */}
          <div className="flex gap-1">
            {/* Status Change Dropdown */}
            <select 
              value={book.status}
              onChange={(e) => updateBookStatus(book.book_id, e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
            >
              <option value="want_to_read">Muốn đọc</option>
              <option value="currently_reading">Đang đọc</option>
              <option value="completed">Hoàn thành</option>
              <option value="bookmarked">Danh sách yêu thích</option>
            </select>
            
            {/* View Bookmarks */}
            <button 
              onClick={() => {setSelectedBook(book); setShowBookmarkModal(true);}}
              className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
              title="Xem đánh dấu"
            >
              <BookmarkIcon className="w-4 h-4" />
            </button>
            
            {/* Notes */}
            <button 
              className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
              title="Ghi chú"
            >
              <PencilIcon className="w-4 h-4" />
            </button>

            {/* Remove from Library - Show when in bookmarked tab */}
            {activeTab === 'bookmarked' && (
              <button 
                onClick={() => removeFromLibrary(book.book_id, book.title)}
                className="p-1.5 text-red-400 hover:text-red-600 transition-colors"
                title="Xóa khỏi yêu thích"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-playfair text-3xl font-bold text-gray-900 mb-2">
            Thư viện của tôi
          </h1>
          <p className="text-gray-600 font-lora">
            Quản lý trạng thái đọc sách và theo dõi tiến độ cá nhân
          </p>
        </div>

        {/* Tabs Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-white p-1 rounded-lg shadow-sm border border-gray-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  <span>{tab.emoji}</span>
                  <span className="ml-1">{tab.name}</span>
                  {tab.count > 0 && (
                    <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                      activeTab === tab.id 
                        ? 'bg-blue-200 text-blue-800' 
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpenIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Tổng sách</p>
                <p className="text-xl font-semibold text-gray-900">{stats.all || 0}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrophyIcon className="w-5 h-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Đã hoàn thành</p>
                <p className="text-xl font-semibold text-gray-900">{stats.completed || 0}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <ClockIcon className="w-5 h-5 text-yellow-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Thời gian đọc</p>
                <p className="text-xl font-semibold text-gray-900">
                  {formatReadingTime(stats.total_reading_time || 0)}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <ChartBarIcon className="w-5 h-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Đang đọc</p>
                <p className="text-xl font-semibold text-gray-900">{stats.currently_reading || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Books Grid */}
        {books.length === 0 ? (
          <div className="text-center py-12">
            <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Chưa có sách nào
            </h3>
            <p className="text-gray-500 mb-4">
              {activeTab === 'all' 
                ? 'Bạn chưa thêm sách nào vào thư viện' 
                : `Không có sách nào ở trạng thái "${tabs.find(t => t.id === activeTab)?.name}"`
              }
            </p>
            <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700">
              <PlusIcon className="w-4 h-4 mr-2" />
              Thêm sách mới
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {books.map(renderBookCard)}
          </div>
        )}
        
        {/* Bookmark Manager Modal */}
        <BookmarkManager
          isOpen={showBookmarkModal}
          onClose={() => setShowBookmarkModal(false)}
          book={selectedBook}
          userId={userId}
          onBookmarkCreated={() => fetchLibrary(activeTab)}
        />
      </div>
    </div>
  );
};

export default MyLibrary;