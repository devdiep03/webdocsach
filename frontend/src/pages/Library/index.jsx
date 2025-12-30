import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  StarIcon,
  BookOpenIcon,
  ClockIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { useBooksStore, useReadingStore, useAuthStore } from "../../store";
import StarRating from "../../components/common/StarRating";
import BookPreview from "../../components/BookPreview";

const Library = () => {
  const navigate = useNavigate();
  const { books, categories, fetchBooks, fetchCategories } = useBooksStore(); // REMOVED isLoading
  const { recentBooks, readingProgress, fetchReadingProgress } = useReadingStore();
  const { user } = useAuthStore(); // Get logged in user

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortBy, setSortBy] = useState("id"); // Sắp xếp theo ID mặc định
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const booksPerPage = 15;
  
  const [readLaterList, setReadLaterList] = useState(() => {
    // Load từ localStorage
    const saved = localStorage.getItem("readLaterList");
    return saved ? JSON.parse(saved) : [];
  });
  
  // Books đang đọc từ MyLibrary (personal_library)
  const [myLibraryBooks, setMyLibraryBooks] = useState(new Set());
  
  // Preview modal state
  const [previewBook, setPreviewBook] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Get category from database only
  const getCategoryForBook = (book) => {
    // Handle both array and string formats
    if (Array.isArray(book.categories)) {
      return book.categories.join(', ');
    }
    // Chỉ sử dụng categories từ database (string)
    if (book.categories && typeof book.categories === 'string' && book.categories.trim() !== "") {
      return book.categories;
    }
    // Không có fallback, trả về empty string
    return "";
  };

  // Toggle read later
  const toggleReadLater = (bookId) => {
    const book = books.find((b) => b.id === bookId);
    const isCurrentlyInList = readLaterList.includes(bookId);

    const newList = isCurrentlyInList
      ? readLaterList.filter((id) => id !== bookId)
      : [...readLaterList, bookId];

    setReadLaterList(newList);
    localStorage.setItem("readLaterList", JSON.stringify(newList));

    // Show notification
    const message = isCurrentlyInList
      ? `Đã xóa "${book?.title}" khỏi danh sách đọc sau`
      : `Đã thêm "${book?.title}" vào danh sách đọc sau`;

    // Simple alert for now (can be replaced with toast)
    alert(message);
  };

  // Check if book is in read later list
  const isInReadLater = (bookId) => {
    return readLaterList.includes(bookId);
  };

  // Preview handlers
  const openPreview = (book) => {
    setPreviewBook(book);
    setIsPreviewOpen(true);
  };

  const closePreview = () => {
    setIsPreviewOpen(false);
    setPreviewBook(null);
  };

  const handleStartReading = (book) => {
    closePreview();
    // ⚠️ SỬA LẠI HÀM NÀY ĐỂ CŨNG "THÔNG MINH"
    navigateToReader(book);
    // navigate(`/reader/${book.id}`); // Xóa dòng cũ
  };

  // === 1. HÀM KIỂM TRA PROGRESS ===
  // Check xem book có trong MyLibrary tab "Đang đọc" không
  const hasReadingProgress = (book) => {
    // Convert book.id to integer vì Set chứa integers
    const bookId = parseInt(book.id);
    const inMyLibrary = myLibraryBooks.has(bookId);
    return inMyLibrary;
  };
  
  // Fetch books đang đọc từ MyLibrary
  const fetchMyLibraryBooks = async () => {
    try {
      const userId = user?.id; // Get from auth store
      if (!userId) {
        console.log('⚠️ No user logged in, skipping MyLibrary fetch');
        return;
      }
      
      // Fetch tất cả sách trong thư viện
      const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${userId}&status=all`);
      const result = await response.json();
      
      if (result.success && result.data.books) {
        // Filter các sách đang đọc (có current_page > 0 hoặc status là currently_reading/reading)
        const readingBooks = result.data.books.filter(book => {
          const hasProgress = parseInt(book.current_page || 0) > 0;
          const isReadingStatus = book.calculated_status === 'currently_reading' || 
                                 book.calculated_status === 'reading' ||
                                 book.status === 'currently_reading' || 
                                 book.status === 'reading';
          return hasProgress || isReadingStatus;
        });
        
        const bookIds = new Set(readingBooks.map(b => parseInt(b.book_id)));
        setMyLibraryBooks(bookIds);
        console.log('📚 MyLibrary books (đang đọc):', bookIds.size, 'sách', 'User ID:', userId);
        console.log('📚 Reading book IDs:', Array.from(bookIds));
      }
    } catch (error) {
      console.error('Error fetching my library:', error);
    }
  };

  // === 2. HÀM ĐIỀU HƯỚNG THÔNG MINH ===
  const navigateToReader = (book) => {
    const isInMyLibrary = hasReadingProgress(book);
    
    if (isInMyLibrary) {
      // Có trong MyLibrary đang đọc: điều hướng với progress
      const progress = readingProgress[book.id];
      const currentPage = progress?.current_page || 1;
      console.log('📚 Library: Tiếp tục đọc từ trang:', currentPage);
      navigate(`/reader/${book.id}?page=${currentPage}&continue=true`);
    } else {
      // Không có trong MyLibrary: bắt đầu từ đầu
      console.log('📚 Library: Đọc ngay từ trang 1');
      navigate(`/reader/${book.id}?page=1&start=true`);
    }
  };
  // === KẾT THÚC HÀM MỚI ===

  useEffect(() => {
    console.log("📚 Library component mounted - fetching books...");
    fetchBooks();
    fetchCategories();
    fetchReadingProgress();
    fetchMyLibraryBooks(); // Fetch books đang đọc từ MyLibrary
    
    setTimeout(() => {
      console.log("📊 Reading progress:", Object.keys(readingProgress).length);
      console.log("📊 MyLibrary books:", myLibraryBooks.size);
      console.log("📊 MyLibrary book IDs:", Array.from(myLibraryBooks));
      
      // Count how many books in Library have "Tiếp tục đọc" button
      const booksWithProgress = books.filter(book => myLibraryBooks.has(parseInt(book.id)));
      console.log("✅ Books với nút 'Tiếp tục đọc':", booksWithProgress.length, "sách");
      console.log("📝 Chi tiết:", booksWithProgress.map(b => `${b.id}:${b.title}`));
      
      // Debug categories
      console.log("🏷️ Categories from API:", categories);
      console.log("📚 Sample books categories:", books.slice(0, 5).map(b => ({
        id: b.id,
        title: b.title,
        categories: b.categories,
        type: typeof b.categories
      })));
    }, 1000);
  }, [fetchBooks, fetchCategories, fetchReadingProgress]);

  // Listen for reading progress updates
  useEffect(() => {
    const handleReadingUpdate = () => {
      console.log("🔄 Library: Received reading progress update, refreshing...");
      fetchReadingProgress();
    };

    // Listen for custom events
    window.addEventListener('readingProgressUpdated', handleReadingUpdate);
    window.addEventListener('refreshLibrary', handleReadingUpdate);

    // Listen for storage changes (from other tabs)
    window.addEventListener('storage', (e) => {
      if (e.key === 'webdocsach_reading_progress') {
        handleReadingUpdate();
      }
    });

    return () => {
      window.removeEventListener('readingProgressUpdated', handleReadingUpdate);
      window.removeEventListener('refreshLibrary', handleReadingUpdate);
      window.removeEventListener('storage', handleReadingUpdate);
    };
  }, [fetchReadingProgress]);

  // Manual refresh function
  const handleManualRefresh = () => {
    console.log("🔄 Manual refresh triggered");

    // Clear all cache
    localStorage.clear();
    sessionStorage.clear();

    // Force fresh fetch
    fetchBooks({
      forceRefresh: true,
      timestamp: Date.now(),
      nocache: true,
    });

    // Reload page as backup
    setTimeout(() => window.location.reload(), 1000);
  };

  // Filter and sort books
  const filteredBooks = books
    .filter((book) => {
      const matchesSearch =
        book.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.description?.toLowerCase().includes(searchTerm.toLowerCase());

      // Enhanced category matching
      let matchesCategory = false;
      
      if (!selectedCategory || selectedCategory === "") {
        // No category filter selected - show all books
        matchesCategory = true;
      } else {
        // Check if book has categories
        if (Array.isArray(book.categories)) {
          // If categories is an array, check each category
          matchesCategory = book.categories.some(cat => 
            cat && cat.toLowerCase().trim().includes(selectedCategory.toLowerCase().trim())
          );
        } else if (typeof book.categories === 'string' && book.categories.trim() !== "") {
          // If categories is a string, do direct comparison
          matchesCategory = book.categories.toLowerCase().trim().includes(selectedCategory.toLowerCase().trim());
        } else {
          // No categories - don't match
          matchesCategory = false;
        }
      }

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "id":
          return a.id - b.id; // Sắp xếp theo ID tăng dần
        case "title":
          return a.title.localeCompare(b.title);
        case "author":
          return a.author.localeCompare(b.author);
        case "rating":
          return (b.average_rating || 0) - (a.average_rating || 0);
        case "recent":
          return new Date(b.created_at) - new Date(a.created_at);
        case "views":
          return (b.total_views || 0) - (a.total_views || 0);
        default:
          return a.id - b.id; // Mặc định sắp xếp theo ID
      }
    });

  // Pagination calculations
  const totalPages = Math.ceil(filteredBooks.length / booksPerPage);
  const startIndex = (currentPage - 1) * booksPerPage;
  const endIndex = startIndex + booksPerPage;
  const currentBooks = filteredBooks.slice(startIndex, endIndex);
  
  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
    
    // Debug filtering
    if (selectedCategory) {
      console.log("🔍 Filtering by category:", selectedCategory);
      console.log("📚 Total books:", books.length);
      console.log("✅ Filtered books:", filteredBooks.length);
      
      // Show sample of what's being filtered
      const matchingBooks = books.filter(book => {
        if (Array.isArray(book.categories)) {
          return book.categories.some(cat => 
            cat && cat.toLowerCase().trim().includes(selectedCategory.toLowerCase().trim())
          );
        } else if (typeof book.categories === 'string') {
          return book.categories.toLowerCase().trim().includes(selectedCategory.toLowerCase().trim());
        }
        return false;
      });
      
      console.log("🎯 Books matching category:", matchingBooks.map(b => ({
        id: b.id,
        title: b.title,
        categories: b.categories
      })));
    }
  }, [searchTerm, selectedCategory, sortBy]);

  const getReadingProgress = (bookId) => {
    const progress = readingProgress[bookId];
    return progress?.progress_percentage || 0;
  };

  // Always show content - no loading screen

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900 bg-clip-text text-transparent mb-2">
                Thư viện sách
              </h1>
              <p className="text-gray-600">Khám phá hàng nghìn đầu sách từ nhiều thể loại khác nhau</p>
            </div>
            <div className="flex items-center gap-4">
              {readLaterList.length > 0 && (
                <div className="bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 px-4 py-2 rounded-xl text-sm font-semibold shadow-md backdrop-blur-lg border border-orange-200">
                  📖 {readLaterList.length} sách đọc sau
                </div>
              )}
            </div>
          </div>

          {/* Search and filters */}
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm sách, tác giả..."
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-gray-50/50 focus:bg-white shadow-sm hover:shadow-md placeholder:text-gray-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {/* Filter toggle button (mobile) */}
              <button
                className="lg:hidden flex items-center px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-300 shadow-sm hover:shadow-md"
                onClick={() => setShowFilters(!showFilters)}
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Bộ lọc
              </button>

              {/* Filters (desktop) */}
              <div
                className={`lg:flex gap-4 ${
                  showFilters ? "block" : "hidden"
                } lg:block`}
              >
                <select
                  className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-gray-50/50 focus:bg-white shadow-sm hover:shadow-md"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="">Tất cả thể loại</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <select
                  className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-gray-50/50 focus:bg-white shadow-sm hover:shadow-md"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="id">Sắp xếp theo thứ tự</option>
                  <option value="title">Sắp xếp theo tên</option>
                  <option value="author">Sắp xếp theo tác giả</option>
                  <option value="rating">Đánh giá cao nhất</option>
                  <option value="recent">Mới nhất</option>
                  <option value="views">Xem nhiều nhất</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <p className="text-gray-600 font-medium">
              Tìm thấy <span className="text-blue-600 font-bold">{filteredBooks.length}</span> cuốn sách
            </p>
            <div className="text-sm text-gray-500">
              {searchTerm && `Kết quả cho "${searchTerm}"`}
            </div>
          </div>
        </div>

        {/* Books grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-8">
          {currentBooks.map((book) => {

            // === 2. SỬA LẠI LOGIC LẤY TIẾN ĐỘ ===
            // const progress = getReadingProgress(book.id); // Xóa dòng cũ
            
            // Lấy toàn bộ object tiến độ
            const bookProgress = readingProgress[book.id]; 
            // Kiểm tra xem có tiến độ thực sự không
            const hasProgress = bookProgress && parseInt(bookProgress.current_page, 10) > 0;
            // === KẾT THÚC SỬA ===

            return (
              <div
                key={book.id}
                className="group bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border border-white/20"
              >
                <Link to={`/book/${book.id}`}>
                  <div className="p-4">
                    <div className="relative mx-auto w-full aspect-[3/4] max-w-[200px]">
                      {book.cover_image_url ? (
                        <img
                          src={book.cover_image_url}
                          alt={book.title}
                          className="w-full h-full object-cover rounded-xl shadow-lg group-hover:shadow-xl transition-all duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-100 via-purple-100 to-cyan-100 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                          <div className="text-center p-4">
                            <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                              <BookOpenIcon className="w-8 h-8 text-white" />
                            </div>
                            <p className="text-xs text-blue-600 font-semibold">
                              Chưa có ảnh
                            </p>
                          </div>
                        </div>
                      )}
                      {/* Enhanced hover overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-xl flex items-end justify-center pb-4">
                        <div className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
                          Xem chi tiết
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>

                <div className="p-5">
                  <Link to={`/book/${book.id}`}>
                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300 text-lg">
                      {book.title}
                    </h3>
                  </Link>

                  <p className="text-sm text-gray-600 mb-3 font-medium">{book.author}</p>

                  {/* Enhanced Category */}
                  <div className="mb-3">
                    <span className="inline-block px-3 py-1 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-700 text-xs font-semibold rounded-full border border-blue-200">
                      {getCategoryForBook(book)}
                    </span>
                  </div>



                  {/* Enhanced Actions - Now with 3 buttons */}
                  <div className="flex gap-2">
                    {/* Preview Button */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openPreview(book);
                      }}
                      className="group flex-1 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 py-3 px-3 rounded-xl hover:from-gray-200 hover:to-gray-300 transition-all duration-300 text-center text-sm font-semibold inline-flex items-center justify-center shadow-md hover:shadow-lg transform hover:scale-105"
                      style={{fontFamily: 'Inter, sans-serif'}}
                    >
                      <EyeIcon className="h-4 w-4 mr-1 group-hover:scale-110 transition-transform duration-300" />
                      Preview
                    </button>

                    {/* === 3. THAY THẾ NÚT <Link> BẰNG <button> === */}
                    {/* Read Button - ĐÃ SỬA (thông minh) */}
                    <button
                      onClick={() => navigateToReader(book)}
                      className="group flex-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white py-3 px-3 rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all duration-300 text-center text-sm font-semibold inline-flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105"
                      style={{fontFamily: 'Inter, sans-serif'}}
                    >
                      <BookOpenIcon className="h-4 w-4 mr-1 group-hover:rotate-12 transition-transform duration-300" />
                      
                      {/* Tự động đổi chữ - ĐÃ FIX hasProgress */}
                      {hasReadingProgress(book) ? 'Tiếp tục đọc' : 'Đọc ngay'}

                    </button>
                    {/* === KẾT THÚC SỬA === */}

                    {/* Read Later Button */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        toggleReadLater(book.id);
                      }}
                      className={`group px-3 py-3 border rounded-xl transition-all duration-300 text-sm font-medium inline-flex items-center justify-center shadow-md hover:shadow-lg transform hover:scale-105 ${
                        isInReadLater(book.id)
                          ? "bg-gradient-to-r from-orange-100 to-red-100 border-orange-300 text-orange-700 hover:from-orange-200 hover:to-red-200"
                          : "border-gray-200 hover:bg-gray-50 text-gray-600 hover:text-gray-800 bg-white/50"
                      }`}
                      title={
                        isInReadLater(book.id)
                          ? "Xóa khỏi đọc sau"
                          : "Thêm vào đọc sau"
                      }
                    >
                      <ClockIcon className={`h-4 w-4 transition-transform duration-300 ${isInReadLater(book.id) ? 'group-hover:rotate-12' : 'group-hover:scale-110'}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        {filteredBooks.length > booksPerPage && (
          <div className="flex justify-center items-center gap-2 mt-8">
            {/* Previous button */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 shadow-sm'
              }`}
            >
              ← Trước
            </button>

            {/* Page numbers */}
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, index) => {
                const pageNumber = index + 1;
                
                // Show first page, last page, current page, and pages around current
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`w-10 h-10 rounded-lg font-medium transition-all ${
                        currentPage === pageNumber
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                          : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 shadow-sm'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                }
                
                // Show ellipsis
                if (
                  pageNumber === currentPage - 2 ||
                  pageNumber === currentPage + 2
                ) {
                  return (
                    <span key={pageNumber} className="w-10 h-10 flex items-center justify-center text-gray-400">
                      ...
                    </span>
                  );
                }
                
                return null;
              })}
            </div>

            {/* Next button */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 shadow-sm'
              }`}
            >
              Sau →
            </button>
          </div>
        )}

        {/* Results info */}
        {filteredBooks.length > 0 && (
          <div className="text-center mt-4 text-sm text-gray-600">
            Hiển thị {startIndex + 1}-{Math.min(endIndex, filteredBooks.length)} trong tổng số {filteredBooks.length} sách
          </div>
        )}

        {/* Empty state */}
        {filteredBooks.length === 0 && (
          <div className="text-center py-16">
            <BookOpenIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Không tìm thấy sách nào
            </h3>
            <p className="text-gray-600 mb-4">
              Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("");
                setSortBy("title");
              }}
              className="text-primary-600 hover:text-primary-500 font-medium"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>

      {/* Book Preview Modal */}
      <BookPreview
        book={previewBook}
        isOpen={isPreviewOpen}
        onClose={closePreview}
        onStartReading={handleStartReading}
      />
      
      {/* CSS to hide HÌNH 2 overlay */}
      <div style={{position: 'fixed', bottom: 0, left: 0, zIndex: 9999}}>
        <style dangerouslySetInnerHTML={{__html: `
          /* Hide elements that might contain HÌNH 2 */
          body *[data-testid*="watermark"],
          body *[class*="watermark"],
          body *[class*="debug"],
          body div:contains("HÌNH 2") {
            display: none !important;
            visibility: hidden !important;
          }
          
          /* Specific selectors for bottom-left positioned elements */
          body > div[style*="position: fixed"][style*="bottom: 0"][style*="left: 0"],
          body > div[style*="position: absolute"][style*="bottom"][style*="left"] {
            display: none !important;
          }
        `}} />
      </div>
    </div>
  );
};

export default Library;
