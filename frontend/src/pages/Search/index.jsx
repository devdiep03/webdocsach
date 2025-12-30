import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  BookOpenIcon,
  StarIcon,
  AdjustmentsHorizontalIcon,
  XMarkIcon,
  ClockIcon,
  FireIcon,
  TagIcon,
  SparklesIcon,
  HeartIcon,
  TrophyIcon,
  LightBulbIcon,
  EyeIcon,
  CubeIcon,
  ListBulletIcon
} from "@heroicons/react/24/outline";
import { useBooksStore } from "../../store";
import StarRating from "../../components/common/StarRating";

// Function to get category name from database field
const getCategoryForBook = (book) => {
  // Handle both array and string formats
  if (Array.isArray(book.categories)) {
    return book.categories.join(', ');
  }
  return book.categories || "Chưa phân loại";
};

const Search = () => {
  const { books, categories, fetchBooks, fetchCategories } =
    useBooksStore(); // REMOVED isLoading
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [popularSearches] = useState([
    "JavaScript",
    "React",
    "Python",
    "Văn học Việt Nam",
    "Kinh tế",
    "Lịch sử",
    "Khoa học",
    "Tiểu thuyết",
    "Truyện ngắn",
    "Học ngoại ngữ",
  ]);
  const searchInputRef = useRef(null);
  const [filters, setFilters] = useState({
    category: "",
    author: "",
    difficulty: "",
    language: "",
    rating: "",
    year: "",
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");

  useEffect(() => {
    // Force reload books with fresh data
    fetchBooks({ forceRefresh: true });
    fetchCategories();
    // Load recent searches from localStorage
    const savedRecentSearches = localStorage.getItem("recentSearches");
    if (savedRecentSearches) {
      setRecentSearches(JSON.parse(savedRecentSearches));
    }
  }, [fetchBooks, fetchCategories]);

  // Generate search suggestions based on input
  useEffect(() => {
    if (searchTerm.length > 0) {
      const bookSuggestions = books
        .filter(
          (book) =>
            book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
            getCategoryForBook(book)
              .toLowerCase()
              .includes(searchTerm.toLowerCase())
        )
        .slice(0, 5)
        .map((book) => ({
          type: "book",
          value: book.title,
          book: book,
        }));

      const authorSuggestions = [
        ...new Set(
          books
            .filter((book) =>
              book.author.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map((book) => book.author)
        ),
      ]
        .slice(0, 3)
        .map((author) => ({
          type: "author",
          value: author,
        }));

      const categorySuggestions = categories
        .filter((category) =>
          category.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .slice(0, 3)
        .map((category) => ({
          type: "category",
          value: category.name,
        }));

      setSuggestions([
        ...bookSuggestions,
        ...authorSuggestions,
        ...categorySuggestions,
      ]);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchTerm, books, categories]);

  const handleSearch = (term) => {
    if (term.trim()) {
      setSearchTerm(term);

      // Save to recent searches
      const updatedRecentSearches = [
        term,
        ...recentSearches.filter((search) => search !== term),
      ].slice(0, 10); // Keep only 10 recent searches

      setRecentSearches(updatedRecentSearches);
      localStorage.setItem(
        "recentSearches",
        JSON.stringify(updatedRecentSearches)
      );
    }
    setShowSuggestions(false);
  };

  const handleSuggestionClick = (suggestion) => {
    if (suggestion.type === "book") {
      handleSearch(suggestion.value);
    } else if (suggestion.type === "author") {
      setFilters((prev) => ({ ...prev, author: suggestion.value }));
      setSearchTerm("");
    } else if (suggestion.type === "category") {
      setFilters((prev) => ({ ...prev, category: suggestion.value }));
      setSearchTerm("");
    }
    setShowSuggestions(false);
  };

  // Get unique values for filters
  const uniqueAuthors = [...new Set(books.map((book) => book.author))].sort();
  const uniqueCategories = categories; // Use categories from store like Library
  
  const uniqueYears = [
    ...new Set(books.map((book) => book.publish_year).filter(Boolean)),
  ].sort((a, b) => b - a);

  // 🔍 DEBUG: Log filters state before computing filteredBooks
  console.log('🎨 Current filters state:', filters);
  console.log('🎨 Category filter:', filters.category);

  // Advanced search logic
  const filteredBooks = books
    .filter((book) => {
      try {
        // Text search với safe checks
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch =
          !searchTerm ||
          (book.title || "").toLowerCase().includes(searchLower) ||
          (book.author || "").toLowerCase().includes(searchLower) ||
          (book.description || "").toLowerCase().includes(searchLower) ||
          getCategoryForBook(book).toLowerCase().includes(searchLower);

        // Filter checks - Category với logic cải thiện
        const matchesCategory = (() => {
          if (!filters.category || filters.category === "") {
            return true; // Không có filter
          }
          
          const filterLower = filters.category.toLowerCase().trim();
          
          // Handle array format
          if (Array.isArray(book.categories)) {
            return book.categories.some(cat => 
              (cat || "").toLowerCase().trim() === filterLower
            );
          }
          
          // Handle string format (comma-separated or single)
          const bookCategoryStr = book.categories || "";
          
          // Split by comma and check each part
          if (bookCategoryStr.includes(',')) {
            const cats = bookCategoryStr.split(',').map(c => c.toLowerCase().trim());
            return cats.includes(filterLower);
          }
          
          // Single category - exact match
          return bookCategoryStr.toLowerCase().trim() === filterLower;
        })();
        
        const matchesAuthor = !filters.author || book.author === filters.author;
        const matchesDifficulty =
          !filters.difficulty || book.difficulty_level === filters.difficulty;
        const matchesLanguage =
          !filters.language || book.language === filters.language;
        const matchesRating =
          !filters.rating ||
          parseFloat(book.average_rating || 0) >= parseFloat(filters.rating);
        const matchesYear = !filters.year || book.publish_year === filters.year;

        // Debug log khi có category filter
        if (filters.category && matchesCategory) {
          console.log('✅ Match found:', book.title, '| categories:', book.categories);
        }

        return (
          matchesSearch &&
          matchesCategory &&
          matchesAuthor &&
          matchesDifficulty &&
          matchesLanguage &&
          matchesRating &&
          matchesYear
        );
      } catch (error) {
        console.error('Error filtering book:', book.title, error);
        return false; // Exclude books that cause errors
      }
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "title":
          return a.title.localeCompare(b.title);
        case "author":
          return a.author.localeCompare(b.author);
        case "rating":
          return (
            (parseFloat(b.average_rating) || 0) -
            (parseFloat(a.average_rating) || 0)
          );
        case "views":
          return (b.total_views || 0) - (a.total_views || 0);
        case "year":
          return (b.publish_year || 0) - (a.publish_year || 0);
        case "recent":
          return new Date(b.created_at) - new Date(a.created_at);
        default: // relevance
          return 0;
      }
    });

  // Debug: Log when filter changes
  useEffect(() => {
    if (filters.category) {
      console.log('🔍 Filter changed:', filters.category);
      console.log('📚 Total books:', books.length);
      console.log('🎯 Filtered books:', filteredBooks.length);
      
      // Debug: Log first book's categories
      if (books.length > 0) {
        console.log('📖 Sample book:', books[0].title);
        console.log('   Categories:', books[0].categories);
        console.log('   Type:', typeof books[0].categories);
        console.log('   IsArray:', Array.isArray(books[0].categories));
      }
    }
  }, [filters.category, books.length, filteredBooks.length]);

  const handleFilterChange = (filterType, value) => {
    console.log('🎯 handleFilterChange called:', filterType, '=', value);
    // Don't trim for category since we need exact match with option values
    const finalValue = value;
    console.log('✅ Setting filter:', filterType, '=', finalValue);
    setFilters((prev) => ({
      ...prev,
      [filterType]: finalValue,
    }));
    
    // Debug: Log updated filters after setState
    setTimeout(() => {
      console.log('📋 Filters after update:', filters);
    }, 100);
  };

  const clearFilters = () => {
    setFilters({
      category: "",
      author: "",
      difficulty: "",
      language: "",
      rating: "",
      year: "",
    });
    setSearchTerm("");
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 relative">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-20 right-20 w-32 h-32 bg-blue-400/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-32 h-32 bg-purple-400/10 rounded-full blur-3xl"></div>
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-10 text-center relative z-20">
          <div className="relative inline-block mb-6">
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4">
              Tìm kiếm sách
            </h1>
            {/* Floating mini icons around title */}
            <div className="absolute -top-1 -right-4 w-5 h-5 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center animate-bounce">
              <SparklesIcon className="w-2.5 h-2.5 text-white" />
            </div>
            <div className="absolute -bottom-0 -left-4 w-5 h-5 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full flex items-center justify-center animate-pulse">
              <HeartIcon className="w-2.5 h-2.5 text-white" />
            </div>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Khám phá thư viện với hàng nghìn cuốn sách hay và tìm kiếm những câu chuyện tuyệt vời
          </p>
        </div>

        {/* Search Box */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 p-8 mb-8 hover:shadow-3xl transition-all duration-500 relative z-10 hover:bg-white">
          <div className="relative mb-6 z-50">
            {/* Enhanced search input */}
            <div className="relative">
              <div className="absolute left-6 top-1/2 transform -translate-y-1/2 z-10">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300">
                  <MagnifyingGlassIcon className="h-6 w-6 text-white" />
                </div>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Tìm kiếm theo tên sách, tác giả, mô tả..."
                className="w-full pl-24 pr-6 py-5 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 text-lg bg-white transition-all duration-300 shadow-lg hover:shadow-xl placeholder:text-gray-400 z-50 relative font-medium"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleSearch(searchTerm);
                    setShowSuggestions(false);
                  }
                }}
                onFocus={() => {
                  setShowSuggestions(true);
                }}
              />
              
              {/* Search button */}
              {searchTerm && (
                <button
                  onClick={() => handleSearch(searchTerm)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 hover:from-blue-600 hover:via-purple-600 hover:to-indigo-600 text-white px-8 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl font-semibold"
                >
                  Tìm kiếm
                </button>
              )}
            </div>

            {/* Enhanced Search Suggestions */}
            {showSuggestions &&
              (suggestions.length > 0 ||
                recentSearches.length > 0 ||
                !searchTerm) && (
                <>
                  {/* Backdrop */}
                  <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
                    onClick={() => setShowSuggestions(false)}
                  ></div>
                  
                  {/* Suggestions Panel */}
                  <div className="suggestions-dropdown absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 mt-2 overflow-hidden max-h-[400px] overflow-y-auto animate-slide-up">
                  {searchTerm && suggestions.length > 0 && (
                    <div className="p-6 border-b border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                        <LightBulbIcon className="h-4 w-4 mr-2 text-yellow-500" />
                        Gợi ý tìm kiếm
                      </h4>
                      <div className="space-y-2">
                        {suggestions.map((suggestion, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              handleSuggestionClick(suggestion);
                              setShowSuggestions(false);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-blue-50 rounded-xl flex items-center transition-all duration-200 group"
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 transition-all duration-300 ${
                              suggestion.type === "book" ? "bg-blue-100 group-hover:bg-blue-200" :
                              suggestion.type === "author" ? "bg-green-100 group-hover:bg-green-200" :
                              "bg-purple-100 group-hover:bg-purple-200"
                            }`}>
                              {suggestion.type === "book" && (
                                <BookOpenIcon className="h-4 w-4 text-blue-600" />
                              )}
                              {suggestion.type === "author" && (
                                <StarIcon className="h-4 w-4 text-green-600" />
                              )}
                              {suggestion.type === "category" && (
                                <TagIcon className="h-4 w-4 text-purple-600" />
                              )}
                            </div>
                            <div className="flex-1">
                              <span className="text-gray-900 font-medium">
                                {suggestion.value}
                              </span>
                              {suggestion.type !== "book" && (
                                <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full capitalize">
                                  {suggestion.type === "author" ? "Tác giả" : "Thể loại"}
                                </span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!searchTerm && recentSearches.length > 0 && (
                    <div className="p-6 border-b border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                        <ClockIcon className="h-4 w-4 mr-2 text-blue-500" />
                        Tìm kiếm gần đây
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {recentSearches.slice(0, 5).map((search, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              handleSearch(search);
                              setShowSuggestions(false);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-50 rounded-xl text-gray-700 transition-all duration-200 group flex items-center"
                          >
                            <div className="w-6 h-6 bg-gray-100 group-hover:bg-blue-100 rounded-lg flex items-center justify-center mr-3 transition-all duration-300">
                              <ClockIcon className="h-3 w-3 text-gray-500 group-hover:text-blue-500" />
                            </div>
                            {search}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!searchTerm && (
                    <div className="p-6">
                      <h4 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                        <FireIcon className="h-4 w-4 mr-2 text-orange-500" />
                        Tìm kiếm phổ biến
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {popularSearches.slice(0, 8).map((search, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              handleSearch(search);
                              setShowSuggestions(false);
                            }}
                            className="px-4 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md"
                          >
                            {search}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                </>
              )}
          </div>

          {/* Enhanced Quick Filters */}
          <div className="flex flex-wrap gap-4 items-center mb-6">
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center px-6 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg ${
                showAdvancedFilters
                  ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                  : "bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200 hover:border-blue-300"
              }`}
            >
              <AdjustmentsHorizontalIcon className="h-5 w-5 mr-2" />
              Bộ lọc nâng cao
              {activeFiltersCount > 0 && (
                <span className="ml-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-bold animate-pulse">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Sort Options */}
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <ListBulletIcon className="h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Sắp xếp:</span>
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-gray-700 font-medium transition-all duration-300 hover:border-blue-300"
              >
                <option value="relevance">Liên quan nhất</option>
                <option value="title">Tên A-Z</option>
                <option value="author">Tác giả A-Z</option>
                <option value="rating">Đánh giá cao nhất</option>
                <option value="views">Xem nhiều nhất</option>
                <option value="year">Năm xuất bản mới nhất</option>
                <option value="recent">Mới thêm</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(searchTerm || activeFiltersCount > 0) && (
              <button
                onClick={clearFilters}
                className="flex items-center px-6 py-3 text-red-600 hover:text-white bg-red-50 hover:bg-gradient-to-r hover:from-red-500 hover:to-pink-500 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
              >
                <XMarkIcon className="h-5 w-5 mr-2" />
                Xóa bộ lọc
              </button>
            )}
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200 relative z-10">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Thể loại
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.category}
                    onChange={(e) =>
                      handleFilterChange("category", e.target.value)
                    }
                  >
                    <option value="">Tất cả thể loại</option>
                    {uniqueCategories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Author Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tác giả
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.author}
                    onChange={(e) =>
                      handleFilterChange("author", e.target.value)
                    }
                  >
                    <option value="">Tất cả tác giả</option>
                    {uniqueAuthors.map((author) => (
                      <option key={author} value={author}>
                        {author}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Difficulty Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Độ khó
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.difficulty}
                    onChange={(e) =>
                      handleFilterChange("difficulty", e.target.value)
                    }
                  >
                    <option value="">Tất cả cấp độ</option>
                    <option value="beginner">Dễ</option>
                    <option value="intermediate">Trung bình</option>
                    <option value="advanced">Khó</option>
                  </select>
                </div>

                {/* Language Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ngôn ngữ
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.language}
                    onChange={(e) =>
                      handleFilterChange("language", e.target.value)
                    }
                  >
                    <option value="">Tất cả ngôn ngữ</option>
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">Tiếng Anh</option>
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Đánh giá tối thiểu
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.rating}
                    onChange={(e) =>
                      handleFilterChange("rating", e.target.value)
                    }
                  >
                    <option value="">Tất cả đánh giá</option>
                    <option value="4">4+ sao</option>
                    <option value="4.5">4.5+ sao</option>
                    <option value="5">5 sao</option>
                  </select>
                </div>

                {/* Year Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Năm xuất bản
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.year}
                    onChange={(e) => handleFilterChange("year", e.target.value)}
                  >
                    <option value="">Tất cả năm</option>
                    {uniqueYears.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Results Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-white/90 via-blue-50/80 to-purple-50/80 backdrop-blur-lg rounded-3xl shadow-lg border border-white/30 p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-xl">
                  <TrophyIcon className="h-8 w-8 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">
                    Tìm thấy{" "}
                    <span className="text-3xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                      {filteredBooks.length}
                    </span>{" "}
                    cuốn sách
                  </p>
                  {searchTerm && (
                    <p className="text-sm text-gray-600">
                      Kết quả cho từ khóa "
                      <span className="font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full ml-1">
                        {searchTerm}
                      </span>
                      "
                    </p>
                  )}
                </div>
              </div>
              
              {/* Quick stats */}
              <div className="hidden md:flex items-center space-x-8">
                <div className="text-center bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-lg">
                  <div className="text-2xl font-black text-purple-600">{categories.length}</div>
                  <div className="text-xs text-gray-600 font-semibold">Thể loại</div>
                </div>
                <div className="text-center bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-lg">
                  <div className="text-2xl font-black text-blue-600">{books.length}</div>
                  <div className="text-xs text-gray-600 font-semibold">Tổng sách</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Books Grid - Always show, no loading */}
        {filteredBooks.length === 0 ? (
          <div className="text-center py-20">
            <div className="relative mb-10">
              <div className="w-32 h-32 bg-gradient-to-br from-gray-100 via-blue-50 to-purple-50 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
                <BookOpenIcon className="h-16 w-16 text-gray-400" />
              </div>
              <div className="absolute -top-3 -right-3 w-10 h-10 bg-red-400 rounded-full flex items-center justify-center shadow-lg">
                <XMarkIcon className="h-5 w-5 text-white" />
              </div>
              <div className="absolute -bottom-3 -left-3 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce shadow-lg">
                <LightBulbIcon className="h-4 w-4 text-white" />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              Không tìm thấy sách phù hợp
            </h3>
            <p className="text-gray-600 mb-8 max-w-lg mx-auto text-lg leading-relaxed">
              Thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc để tìm thấy những cuốn sách tuyệt vời
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={clearFilters}
                className="px-8 py-4 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 hover:from-blue-600 hover:via-purple-600 hover:to-indigo-600 text-white rounded-2xl font-bold transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl"
              >
                Xóa tất cả bộ lọc
              </button>
              <button
                onClick={() => setSearchTerm("")}
                className="px-8 py-4 bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200 hover:border-blue-300 rounded-2xl font-bold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                Tìm kiếm mới
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks.map((book) => (
              <div
                key={book.id}
                className="group bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 hover:border-blue-200 backdrop-blur-sm"
              >
                <Link to={`/book/${book.id}`}>
                  <div className="w-full h-72 relative overflow-hidden">
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-700">
                        <div className="text-center p-6">
                          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                            <svg
                              className="w-8 h-8 text-white"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                              />
                            </svg>
                          </div>
                          <p className="text-sm text-blue-600 font-semibold">
                            Chưa có ảnh bìa
                          </p>
                        </div>
                      </div>
                    )}
                    {/* Gradient overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>
                </Link>

                <div className="p-6">
                  <Link to={`/book/${book.id}`}>
                    <h3 className="font-bold text-gray-900 mb-3 line-clamp-2 hover:text-blue-600 transition-colors duration-300 text-lg group-hover:text-blue-600">
                      {book.title}
                    </h3>
                  </Link>

                  <div className="flex items-center mb-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-3">
                      <span className="text-white text-xs font-bold">
                        {book.author.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 font-medium">{book.author}</p>
                  </div>



                  <p className="text-sm text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                    {book.description}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                    <span className="text-xs font-semibold text-white bg-gradient-to-r from-blue-500 to-purple-500 px-3 py-1.5 rounded-full shadow-sm">
                      {getCategoryForBook(book)}
                    </span>

                    <div className="flex items-center justify-center text-xs text-gray-500">
                      <div className="flex items-center">
                        <BookOpenIcon className="w-3 h-3 mr-1" />
                        <span>{book.page_count || 0} trang</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
