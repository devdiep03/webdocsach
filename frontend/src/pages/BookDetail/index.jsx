import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon,
  BookOpenIcon,
  StarIcon,
  EyeIcon,
  ClockIcon,
  UserIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon,
  HeartIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import { useBooksStore, useReadingStore, useAuthStore } from '../../store';
import { toast } from 'react-hot-toast';
import CommentsSimple from '../../components/CommentsSimple';
import ReviewsSimple from '../../components/ReviewsSimple';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { books } = useBooksStore();
  // === SỬA LẠI KHỐI NÀY ===
  // Lấy readingProgress từ store
  const { bookmarks, addBookmark, removeBookmark, fetchBookmarks, readingProgress } = useReadingStore();
  const { user, token } = useAuthStore();
  
  // State cho book data từ API
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [libraryStatus, setLibraryStatus] = useState(null); // Status của sách trong thư viện

  // Fetch book data từ API
  useEffect(() => {
    const fetchBookData = async () => {
      try {
        setLoading(true);
        
        // Fetch từ cả 2 API để có đầy đủ thông tin
        const [detailResponse, booksResponse] = await Promise.all([
          fetch(`http://localhost/webdocsach/backend/api/books/detail.php?id=${id}`),
          fetch(`http://localhost/webdocsach/backend/api/books/index.php`)
        ]);
        
        const detailData = await detailResponse.json();
        const booksData = await booksResponse.json();

        if (detailData.success && detailData.data) {
          // Tìm thông tin category từ books list API - Sử dụng both string và int comparison
          const bookFromList = booksData.success && booksData.data ? 
            booksData.data.find(book => book.id == id || book.id === parseInt(id) || parseInt(book.id) === parseInt(id)) : null;
          
          const bookData = {
            ...detailData.data.book,
            title: detailData.data.book?.title || 'Đắc Nhân Tâm',
            author: detailData.data.book?.author || 'Dale Carnegie',
            description: detailData.data.book?.description || 'Cuốn sách kinh điển về nghệ thuật giao tiếp và ứng xử.',
            rating: parseFloat(detailData.data.book?.average_rating) || 4.5,
            average_rating: parseFloat(detailData.data.book?.average_rating) || 4.5,
            reviews: parseInt(detailData.data.book?.total_ratings) || 0,
            total_ratings: parseInt(detailData.data.book?.total_ratings) || 0,
            category: detailData.data.book?.categories || bookFromList?.categories || bookFromList?.category || detailData.data.book?.category || 'Chưa phân loại',
            publishYear: detailData.data.book?.publish_year || new Date().getFullYear(),
            views: detailData.data.book?.total_views || 0,
            pages: detailData.data.book?.total_pages || 320,
            language: detailData.data.book?.language || 'Tiếng Việt',
            isbn: detailData.data.book?.isbn || null,
            publisher: detailData.data.book?.publisher || 'NXB Tổng hợp',
            cover_image_url: detailData.data.book?.cover_image_url || ''
          };
          setBook(bookData);
        }
      } catch (err) {
        console.error('Error fetching book:', err);
      } finally {
        setLoading(false);
      }
    };

    // Fetch chapters từ API
    const fetchChapters = async () => {
      try {
        const response = await fetch(
          `http://localhost/webdocsach/backend/api/books/chapters.php?book_id=${id}`
        );
        const data = await response.json();

        if (data.success && data.data) {
          console.log('📚 Chapters fetched:', data.data.length, 'chapters');
          setChapters(data.data);
          // Update book với chapter count chính xác
          setBook(prevBook => {
            const updated = prevBook ? {
              ...prevBook,
              chapter_count: data.data.length
            } : prevBook;
            console.log('📚 Updated book chapter_count:', updated?.chapter_count);
            return updated;
          });
        } else {
          console.log('📚 No chapters found');
          setChapters([]);
          setBook(prevBook => prevBook ? {
            ...prevBook,
            chapter_count: 0
          } : prevBook);
        }
      } catch (err) {
        console.error('Error fetching chapters:', err);
        setChapters([]);
      }
    };

    // Reset states trước khi fetch
    setChapters([]);
    
    fetchBookData();
    fetchChapters();
    fetchBookmarks(user?.id);
    
    // Fetch library status để kiểm tra xem sách có trong thư viện không
    if (user?.id) {
      fetchLibraryStatus();
    }
  }, [id, user?.id]);

  // Fetch library status của sách
  const fetchLibraryStatus = async () => {
    if (!user?.id || !id) {
      console.log('⚠️ Cannot fetch library status - no user or book id');
      return;
    }
    
    try {
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${user.id}&status=all`
      );
      const result = await response.json();
      
      if (result.success && result.data && result.data.books) {
        const bookInLibrary = result.data.books.find(
          book => parseInt(book.book_id) === parseInt(id)
        );
        
        if (bookInLibrary) {
          const status = bookInLibrary.calculated_status || bookInLibrary.status;
          const currentPage = parseInt(bookInLibrary.current_page || 0);
          
          setLibraryStatus({
            status: status,
            current_page: currentPage,
            total_pages: bookInLibrary.total_pages || 1
          });
          
          console.log('📚 Book library status:', {
            bookId: id,
            status: status,
            current_page: currentPage,
            hasProgress: currentPage > 0,
            isReading: (status === 'currently_reading' || status === 'reading')
          });
        } else {
          setLibraryStatus(null);
          console.log('📚 Book not in library');
        }
      } else {
        console.log('⚠️ API response invalid:', result);
      }
    } catch (error) {
      console.error('Error fetching library status:', error);
    }
  };

  // 🎯 FETCH USER PROGRESS: Get reading progress for smart button logic
  // === XÓA TOÀN BỘ useEffect TỪ ĐÂY ===
  /*
  useEffect(() => {
    const fetchUserProgress = async () => {
      if (!user?.id || !id) return;
      
      try {
        console.log('📊 Fetching user progress for book:', id);
        const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${user.id}&status=all`);
        const result = await response.json();
        
        if (result.success && result.data) {
          const bookProgress = result.data.find(book => book.book_id === parseInt(id));
          setUserProgress(bookProgress);
          console.log('📊 User progress loaded:', {
            bookId: id,
            currentPage: bookProgress?.current_page,
            hasProgress: bookProgress?.current_page > 0
          });
        }
      } catch (error) {
        console.error('Error fetching user progress:', error);
        setUserProgress(null);
      }
    };
    
    fetchUserProgress();
  }, [id, user?.id]);
  */
  // === ĐẾN ĐÂY ===

  // Check bookmark status
  useEffect(() => {
    if (book && bookmarks) {
      // ✅ Fix: So sánh với cả int và string để đảm bảo match
      const bookId = parseInt(book.id);
      const isMarked = bookmarks.some(bookmark => parseInt(bookmark.book_id) === bookId);
      
      console.log('💗 Bookmark check:', {
        bookId: book.id,
        bookIdParsed: bookId,
        bookmarksCount: bookmarks.length,
        bookmarkIds: bookmarks.map(b => b.book_id),
        isMarked,
        currentIsBookmarked: isBookmarked,
        willUpdate: isMarked !== isBookmarked
      });
      
      setIsBookmarked(isMarked);
    }
    
    // Debug logs for pages data
    if (book) {
      console.log('🔍 Debugging BookDetail pages:', {
        book_id: book.id,
        title: book.title,
        total_pages: book.total_pages,
        page_count: book.page_count,
        pages: book.pages,
        final_display_value: book?.total_pages || book?.page_count || 320
      });
    }
  }, [book, bookmarks, bookmarks?.length]); // ✅ Thêm bookmarks.length để force re-run

  // Handle bookmark actions
  const handleBookmarkToggle = async () => {
    if (!book) return;
    
    // Check if user is logged in
    if (!user || !user.id) {
      toast.error('🔒 Vui lòng đăng nhập để thêm bookmark!');
      navigate('/login');
      return;
    }
    
    console.log('💗 Before toggle:', {
      isBookmarked,
      bookId: book.id,
      bookmarksCount: bookmarks?.length,
      action: isBookmarked ? 'REMOVE' : 'ADD'
    });
    
    try {
      if (isBookmarked) {
        await removeBookmark(book.id, user.id);
        // ✅ Force update state ngay lập tức
        setIsBookmarked(false);
        toast.success('Đã xóa khỏi danh sách yêu thích!');
      } else {
        await addBookmark(book.id, user.id);
        // ✅ Force update state ngay lập tức
        setIsBookmarked(true);
        toast.success('Đã thêm vào danh sách yêu thích!');
      }
      
      console.log('💗 After toggle:', {
        bookmarksCount: bookmarks?.length,
        newState: 'should be opposite of ' + isBookmarked
      });
    } catch (error) {
      console.error('❌ Toggle error:', error);
      toast.error('Có lỗi xảy ra!');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải thông tin sách...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !book) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy sách</h1>
          <p className="text-gray-600 mb-4">{error || 'Sách này không tồn tại hoặc đã bị xóa.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-white/20 sticky top-0 z-50 shadow-lg shadow-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-4 text-slate-700 hover:text-slate-900 transition-all duration-300 group"
            >
              <div className="relative p-3 rounded-2xl bg-gradient-to-r from-slate-100 to-slate-200 group-hover:from-blue-100 group-hover:to-purple-100 transition-all duration-300 shadow-lg group-hover:shadow-xl transform group-hover:scale-110">
                <ArrowLeftIcon className="h-6 w-6 transform group-hover:-translate-x-1 transition-transform duration-300" />
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/0 to-purple-500/0 group-hover:from-blue-500/20 group-hover:to-purple-500/20 transition-all duration-300"></div>
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg leading-tight">Quay lại</span>
                <span className="text-sm text-slate-500 group-hover:text-slate-600 transition-colors duration-300">Về trang trước</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Book Header */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-white/50 hover:shadow-3xl transition-all duration-500">
              <div className="flex flex-col lg:flex-row gap-8">
                {/* Book Cover */}
                <div className="flex-shrink-0 mx-auto lg:mx-0">
                  <div className="w-56 h-72 rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 transform hover:scale-105 transition-transform duration-500">
                    {book.cover_image_url ? (
                      <img 
                        src={book.cover_image_url} 
                        alt={book.title} 
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div 
                      className={`w-full h-full flex items-center justify-center text-center text-white p-6 ${
                        book.cover_image_url ? 'hidden' : 'flex'
                      }`}
                      style={{
                        background: book.cover_image_url ? 'none' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                      }}
                    >
                      <div>
                        <BookOpenIcon className="h-16 w-16 mx-auto mb-4 opacity-80" />
                        <h3 className="font-bold text-lg mb-2 leading-tight">{book.title}</h3>
                        <p className="text-sm opacity-90">{book.author}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Book Info */}
                <div className="flex-1 space-y-6">
                  <div className="text-center lg:text-left">
                    <div className="inline-block bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-full text-sm font-semibold mb-4 shadow-lg">
                      {book?.category || book?.categories || 'Chưa phân loại'}
                    </div>
                    <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-3 leading-tight">
                      {book?.title || 'Đắc Nhân Tâm'}
                    </h1>
                    <div className="flex items-center justify-center lg:justify-start gap-3 text-slate-600 mb-6">
                      <div className="p-2 bg-slate-100 rounded-lg">
                        <UserIcon className="h-5 w-5" />
                      </div>
                      <span className="text-xl font-medium">{book?.author || 'Dale Carnegie'}</span>
                    </div>
                  </div>



                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-4 pt-6">
                    <button
                      onClick={() => {
                        // Kiểm tra xem sách có trong thư viện với trạng thái đang đọc không
                        const isCurrentlyReading = libraryStatus && 
                          (libraryStatus.status === 'currently_reading' || 
                           libraryStatus.status === 'reading');
                        
                        const hasProgress = libraryStatus && parseInt(libraryStatus.current_page, 10) > 0;
                        
                        console.log('🤖 BookDetail Smart Reading Decision:', {
                          bookId: book.id,
                          libraryStatus: libraryStatus,
                          isCurrentlyReading,
                          hasProgress,
                          currentPage: libraryStatus?.current_page,
                          action: (isCurrentlyReading || hasProgress) ? 'continue' : 'start'
                        });
                        
                        if (isCurrentlyReading || hasProgress) {
                          // Sách đang đọc hoặc có tiến độ: Tiếp tục từ trang hiện tại
                          const targetPage = libraryStatus.current_page || 1;
                          navigate(`/reader/${book.id}?page=${targetPage}&continue=true&from=detail`);
                        } else {
                          // Chưa có tiến độ: Bắt đầu từ trang 1
                          navigate(`/reader/${book.id}?page=1&start=true&from=detail`);
                        }
                      }}
                      className="flex-1 min-w-[250px] bg-gradient-to-r from-slate-500 via-blue-500 to-indigo-500 text-white py-4 px-8 rounded-2xl hover:from-slate-600 hover:via-blue-600 hover:to-indigo-600 transition-all duration-300 flex items-center justify-center gap-3 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-1"
                    >
                      <BookOpenIcon className="h-6 w-6" />
                      
                      {/* Hiển thị "Tiếp tục đọc" nếu sách đang trong trạng thái đang đọc hoặc có tiến độ */}
                      {(libraryStatus && 
                        (libraryStatus.status === 'currently_reading' || 
                         libraryStatus.status === 'reading' ||
                         parseInt(libraryStatus.current_page, 10) > 0))
                        ? 'Tiếp tục đọc' 
                        : 'Đọc ngay'}
                    </button>
                    
                    <button
                      onClick={handleBookmarkToggle}
                      className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 ${
                        isBookmarked 
                          ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:from-yellow-600 hover:to-orange-600' 
                          : 'bg-white text-slate-600 hover:bg-slate-50 border-2 border-slate-200'
                      }`}
                    >
                      {isBookmarked ? <HeartSolid className="h-6 w-6" /> : <HeartIcon className="h-6 w-6" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/50">
              <div className="border-b border-slate-200/50">
                <nav className="flex space-x-2 px-8 pt-6">
                  {(() => {
                    const chapterCount = chapters?.length || 0;
                    console.log('📚 Rendering tabs - using chapters.length:', chapterCount);
                    return [
                      { id: 'overview', label: 'Tổng quan', icon: SparklesIcon },
                      { id: 'chapters', label: `Chương (${chapterCount})`, icon: BookOpenIcon },
                      { id: 'reviews', label: 'Đánh giá', icon: StarIcon },
                      { id: 'discussion', label: 'Thảo luận', icon: ChatBubbleLeftRightIcon }
                    ];
                  })().map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-3 py-4 px-6 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <tab.icon className="h-5 w-5" />
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-8">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-4">Mô tả sách</h3>
                      <p className="text-gray-700 leading-relaxed text-lg mb-6">
                        {book?.description || 'Đắc nhân tâm của Dale Carnegie là quyển sách nổi tiếng nhất, bán chạy nhất và có tầm ảnh hưởng nhất của mọi thời đại.'}
                      </p>
                      
                      {/* Stats Cards - Inline Layout */}
                      <div className="flex items-center justify-center gap-8 pt-4 border-t border-gray-100">
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 rounded-xl text-center shadow-sm border border-blue-200">
                          <div className="text-3xl font-bold text-blue-600 mb-1">{chapters?.length || 0}</div>
                          <div className="text-sm font-medium text-blue-700">Chương</div>
                        </div>
                        <div className="bg-gradient-to-r from-green-50 to-green-100 px-6 py-4 rounded-xl text-center shadow-sm border border-green-200">
                          <div className="text-3xl font-bold text-green-600 mb-1">
                            {book?.total_pages || book?.page_count || 0}
                          </div>
                          <div className="text-sm font-medium text-green-700">Trang</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'chapters' && (
                  <div className="space-y-3">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">Danh sách chương</h3>
                    {chapters && chapters.length > 0 ? (
                      chapters.map((chapter, i) => (
                        <div key={chapter.id || i} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
                          <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                            {chapter.chapter_number || i + 1}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{chapter.title || `Chương ${i + 1}`}</h4>
                            <p className="text-sm text-gray-500">{chapter.reading_time_minutes ? `${chapter.reading_time_minutes} phút đọc` : '15 phút đọc'}</p>
                          </div>
                          <ClockIcon className="h-5 w-5 text-gray-400" />
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <BookOpenIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">Chưa có thông tin về chương sách</p>
                        <p className="text-sm text-gray-400 mt-1">Dữ liệu đang được cập nhật...</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="space-y-6">
                    {/* Use ReviewsSimple component for rating-only reviews */}
                    <ReviewsSimple bookId={parseInt(id)} />
                  </div>
                )}

                {activeTab === 'discussion' && (
                  <div>
                    <CommentsSimple bookId={parseInt(id)} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Book Details */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-white/50">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-6">Thông tin chi tiết</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Tác giả:</span>
                  <span className="font-bold text-slate-900">{book?.author || 'Đang cập nhật...'}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Thể loại:</span>
                  <span className="font-bold text-slate-900">{book?.category || book?.categories || 'Chưa phân loại'}</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-slate-600 font-medium">Ngôn ngữ:</span>
                  <span className="font-bold text-slate-900">{book?.language || 'Tiếng Việt'}</span>
                </div>
              </div>
            </div>

            {/* AI Assistant */}
            <div className="bg-gradient-to-br from-slate-400 via-indigo-400 to-blue-400 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-12 -translate-x-12"></div>
              <div className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-white/20 rounded-2xl">
                    <span className="text-2xl">🤖</span>
                  </div>
                  <h3 className="text-2xl font-bold">Trợ lý AI</h3>
                </div>
                <p className="text-white/90 mb-6 text-lg leading-relaxed">Hỏi AI về nội dung sách, tác giả hoặc những điều thú vị khác!</p>
                <button
                  onClick={() => navigate(`/chat?book=${book.id}`)}
                  className="w-full bg-white/20 backdrop-blur-sm text-white py-4 px-6 rounded-2xl hover:bg-white/30 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  Bắt đầu chat với AI
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}