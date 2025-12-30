import React, { useEffect, useState } from "react";
import {
  BookOpenIcon,
  PlayIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
  SparklesIcon,
  HeartIcon,
  UserGroupIcon,
  ChartBarIcon,
  LightBulbIcon,
  ClockIcon,
  FireIcon,
  TrophyIcon,
  EyeIcon,
  MagnifyingGlassIcon as Search,
  ArrowLeftIcon,
  ArrowRightIcon
} from "@heroicons/react/24/outline";
import { Link, useNavigate } from "react-router-dom";
import { useBooksStore, useReadingStore } from "../../store";
import BookPreview from "../../components/BookPreview";
const Home = () => {
  const { books, fetchBooks } = useBooksStore(); // REMOVED isLoading
  const { recentBooks } = useReadingStore();
  const navigate = useNavigate();

  // Preview modal state
  const [previewBook, setPreviewBook] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // ULTRA INSTANT LOAD - No delays, show instant content
  useEffect(() => {
    console.log("⚡ ULTRA INSTANT Home - zero delay startup!");
    
    // Force fetch real data from API
    console.log("📦 Force fetching real books from API...");
    fetchBooks({ forceRefresh: true });
  }, []); // Run once on mount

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
    navigate(`/reader/${book.id}`);
  };

  // Recommended books for carousel
  const recommendedBooks = books && books.length > 0 ? books.slice(0, 8) : [];
  
  // Carousel navigation
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % Math.max(1, Math.ceil(recommendedBooks.length / 4)));
  };
  
  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + Math.ceil(recommendedBooks.length / 4)) % Math.max(1, Math.ceil(recommendedBooks.length / 4)));
  };

  console.log("📚 Home books data:", books?.length, "books");

  // Always show content - no loading check

  // Get recent books from reading history
  const recentReadingBooks =
    books
      ?.filter((book) =>
        recentBooks?.some((recent) => recent.book_id === book.id)
      )
      .slice(0, 4) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-600 via-purple-600 to-cyan-600 text-white overflow-hidden">
        {/* Enhanced animated background elements with particles */}
        <div className="absolute inset-0">
          {/* Large floating orbs */}
          <div className="absolute top-0 left-0 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-300/20 rounded-full blur-3xl animate-float" style={{animationDelay: '2s'}}></div>
          <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-cyan-300/20 rounded-full blur-3xl animate-float" style={{animationDelay: '4s'}}></div>
          
          {/* Floating particles */}
          <div className="absolute top-1/4 left-1/4 w-3 h-3 bg-white/30 rounded-full animate-bounce" style={{animationDelay: '0s', animationDuration: '3s'}}></div>
          <div className="absolute top-3/4 right-1/4 w-2 h-2 bg-cyan-300/40 rounded-full animate-bounce" style={{animationDelay: '1s', animationDuration: '4s'}}></div>
          <div className="absolute bottom-1/4 left-1/3 w-4 h-4 bg-purple-300/30 rounded-full animate-bounce" style={{animationDelay: '2s', animationDuration: '5s'}}></div>
          <div className="absolute top-1/3 right-1/3 w-2 h-2 bg-blue-300/50 rounded-full animate-bounce" style={{animationDelay: '3s', animationDuration: '3.5s'}}></div>
          <div className="absolute bottom-1/3 right-1/5 w-3 h-3 bg-pink-300/40 rounded-full animate-bounce" style={{animationDelay: '1.5s', animationDuration: '4.5s'}}></div>
          
          {/* Twinkling stars */}
          <div className="absolute top-1/5 left-1/5 w-1 h-1 bg-white rounded-full animate-ping" style={{animationDelay: '0.5s'}}></div>
          <div className="absolute top-2/3 right-1/6 w-1 h-1 bg-yellow-300 rounded-full animate-ping" style={{animationDelay: '2.5s'}}></div>
          <div className="absolute bottom-1/5 left-2/3 w-1 h-1 bg-cyan-200 rounded-full animate-ping" style={{animationDelay: '4.5s'}}></div>
          <div className="absolute top-1/6 right-2/5 w-1 h-1 bg-pink-200 rounded-full animate-ping" style={{animationDelay: '6s'}}></div>
          
          {/* Geometric shapes */}
          <div className="absolute top-1/4 right-1/4 w-6 h-6 border border-white/20 rotate-45 animate-spin" style={{animationDuration: '8s'}}></div>
          <div className="absolute bottom-1/4 left-1/5 w-4 h-4 border border-purple-300/30 rotate-12 animate-spin" style={{animationDuration: '12s', animationDirection: 'reverse'}}></div>
          <div className="absolute top-2/3 left-3/4 w-5 h-5 border border-cyan-300/25 rounded-full animate-pulse" style={{animationDelay: '3s'}}></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <div className="mb-8 animate-slide-up">
              <div className="relative inline-flex items-center justify-center w-24 h-24 bg-white/20 backdrop-blur-lg rounded-full mb-6 animate-glow">
                <BookOpenIcon className="h-12 w-12 text-white" />
                {/* Floating decorative icons */}
                <div className="absolute -top-3 -right-3 w-8 h-8 bg-yellow-400/90 backdrop-blur-sm rounded-full flex items-center justify-center animate-pulse">
                  <StarIcon className="h-4 w-4 text-yellow-700" />
                </div>
                <div className="absolute -bottom-3 -left-3 w-8 h-8 bg-pink-400/90 backdrop-blur-sm rounded-full flex items-center justify-center animate-pulse" style={{animationDelay: '1s'}}>
                  <HeartIcon className="h-4 w-4 text-pink-700" />
                </div>
                <div className="absolute top-2 -left-4 w-6 h-6 bg-cyan-400/90 backdrop-blur-sm rounded-full flex items-center justify-center animate-pulse" style={{animationDelay: '2s'}}>
                  <SparklesIcon className="h-3 w-3 text-cyan-700" />
                </div>
                <div className="absolute -top-1 left-6 w-5 h-5 bg-emerald-400/90 backdrop-blur-sm rounded-full flex items-center justify-center animate-pulse" style={{animationDelay: '3s'}}>
                  <LightBulbIcon className="h-2 w-2 text-emerald-700" />
                </div>
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-slide-up" style={{animationDelay: '0.2s', fontFamily: 'Playfair Display, serif'}}>
              <span className="block bg-gradient-to-r from-white via-blue-100 to-cyan-100 bg-clip-text text-transparent">
                BookMind AI
              </span>
              <span 
                className="block text-yellow-300 mt-2" 
                style={{
                  fontFamily: 'Lora, serif', 
                  fontWeight: '600',
                  textShadow: '0 2px 4px rgba(0, 0, 0, 0.3), 0 4px 8px rgba(0, 0, 0, 0.2), 0 8px 16px rgba(0, 0, 0, 0.1)'
                }}
              >
                Nền tảng đọc sách thông minh
              </span>
            </h1>
            <p className="text-xl md:text-2xl mb-12 text-blue-100 max-w-3xl mx-auto animate-slide-up" style={{animationDelay: '0.4s', fontFamily: 'Inter, sans-serif', fontWeight: '400', lineHeight: '1.6'}}>
              Trải nghiệm đọc sách hiện đại với công nghệ AI tiên tiến. Tìm kiếm, phân tích và học hỏi hiệu quả hơn bao giờ hết.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-20 animate-slide-up" style={{animationDelay: '0.6s'}}>
              <Link
                to="/library"
                className="group relative bg-white text-blue-600 px-8 py-4 rounded-2xl font-semibold transition-all duration-500 inline-flex items-center justify-center shadow-2xl transform hover:scale-110 hover:-translate-y-3 overflow-hidden"
                style={{fontFamily: 'Inter, sans-serif', fontWeight: '700'}}
              >
                {/* Animated background gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Glowing effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 blur-xl scale-125 opacity-0 group-hover:opacity-40 transition-all duration-700"></div>
                
                {/* Content */}
                <div className="relative z-10 flex items-center group-hover:text-white transition-colors duration-300">
                  <BookOpenIcon className="h-5 w-5 mr-3 group-hover:rotate-12 group-hover:scale-125 transition-transform duration-500" />
                  <span className="relative">
                    Khám phá thư viện
                    <FireIcon className="absolute -top-2 -right-6 h-4 w-4 text-orange-500 animate-bounce group-hover:text-orange-300" />
                  </span>
                </div>
                
                {/* Ripple effect */}
                <div className="absolute inset-0 scale-0 bg-white/20 rounded-2xl group-hover:scale-100 transition-transform duration-700"></div>
              </Link>
              
              <Link
                to="/chat"
                className="group relative border-2 border-white/50 backdrop-blur-lg bg-white/10 text-white px-8 py-4 rounded-2xl font-semibold transition-all duration-500 inline-flex items-center justify-center shadow-2xl transform hover:scale-110 hover:-translate-y-3 overflow-hidden"
                style={{fontFamily: 'Inter, sans-serif', fontWeight: '700'}}
              >
                {/* Animated background */}
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 opacity-0 group-hover:opacity-90 transition-opacity duration-500"></div>
                
                {/* Sparkle particles effect */}
                <div className="absolute inset-0">
                  <div className="absolute top-2 left-4 w-1 h-1 bg-white rounded-full opacity-0 group-hover:opacity-100 animate-ping" style={{animationDelay: '0.2s'}}></div>
                  <div className="absolute bottom-3 right-6 w-1 h-1 bg-cyan-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping" style={{animationDelay: '0.5s'}}></div>
                  <div className="absolute top-1/2 left-1/3 w-1 h-1 bg-purple-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping" style={{animationDelay: '0.8s'}}></div>
                </div>
                
                {/* Glowing border effect */}
                <div className="absolute inset-0 border-2 border-cyan-400 rounded-2xl scale-105 opacity-0 group-hover:opacity-60 transition-all duration-500 blur-sm"></div>
                
                {/* Content */}
                <div className="relative z-10 flex items-center">
                  <ChatBubbleLeftRightIcon className="h-5 w-5 mr-3 group-hover:rotate-12 group-hover:scale-125 transition-transform duration-500" />
                  <span className="relative">
                    Chat với AI
                    <SparklesIcon className="absolute -top-2 -right-6 h-4 w-4 text-cyan-300 animate-pulse group-hover:animate-spin group-hover:text-yellow-300" />
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>
        
        {/* Wave separator */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden">
          <svg className="relative block w-full h-20" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="rgb(248 250 252)"></path>
          </svg>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {/* Continue Reading Section */}
        {recentReadingBooks.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-900" style={{fontFamily: 'Playfair Display, serif'}}>Tiếp tục đọc</h2>
              <Link
                to="/library?filter=continue"
                className="text-primary-600 hover:text-primary-500 font-medium"
                style={{fontFamily: 'Inter, sans-serif', fontWeight: '600'}}
              >
                Xem tất cả
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentReadingBooks.map((book) => {
                const progress =
                  recentBooks?.find((r) => r.book_id === book.id)?.progress ||
                  0;
                return (
                  <div
                    key={book.id}
                    className="group bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border border-white/20"
                  >
                    <div className="aspect-w-3 aspect-h-4">
                      <div className="w-full h-48 relative overflow-hidden">
                        {book.cover_image_url ? (
                          <img
                            src={book.cover_image_url}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-100 via-purple-100 to-cyan-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                            <div className="text-center p-4">
                              <div className="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                                <BookOpenIcon className="w-6 h-6 text-white" />
                              </div>
                              <p className="text-xs text-blue-600 font-medium">
                                Chưa có ảnh
                              </p>
                            </div>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300" style={{fontFamily: 'Lora, serif', fontWeight: '700'}}>
                        {book.title}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4 font-medium" style={{fontFamily: 'Inter, sans-serif'}}>
                        {book.author}
                      </p>

                      {/* Progress bar with enhanced styling */}
                      <div className="mb-4">
                        <div className="flex justify-between text-sm text-gray-600 mb-2">
                          <span className="font-medium">Tiến độ</span>
                          <span className="font-bold text-blue-600">{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500 ease-out relative overflow-hidden"
                            style={{ width: `${progress}%` }}
                          >
                            <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
                          </div>
                        </div>
                      </div>

                      <Link
                        to={`/reader/${book.id}`}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 inline-flex items-center justify-center font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                      >
                        <PlayIcon className="h-4 w-4 mr-2" />
                        Tiếp tục đọc
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Personal Recommendations - Soft & Friendly Design */}
        {recommendedBooks.length > 0 && (
          <section className="relative mb-24 py-16 bg-white/50 overflow-hidden">
            {/* Gentle background decorations */}
            <div className="absolute inset-0"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-12">
                <div className="flex items-center gap-6">
                  <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-pink-400 via-rose-400 to-red-500 rounded-3xl shadow-2xl transform hover:scale-110 transition-transform duration-300">
                    <HeartIcon className="h-10 w-10 text-white animate-pulse drop-shadow-lg" />
                  </div>
                  <div>
                    <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-pink-600 via-rose-600 to-red-600 bg-clip-text text-transparent" style={{fontFamily: 'Playfair Display, serif'}}>
                      ❤️ Dành cho bạn
                    </h2>
                    <p className="text-pink-500 text-lg font-semibold mt-2 flex items-center gap-2" style={{fontFamily: 'Inter, sans-serif'}}>
                      <span className="text-xl">✨</span>
                      Khám phá sách phù hợp với sở thích của bạn
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={prevSlide}
                    className="p-3 bg-white/80 backdrop-blur-xl rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-125 group border border-pink-200/60 hover:bg-pink-50"
                  >
                    <ArrowLeftIcon className="h-6 w-6 text-pink-600 group-hover:text-red-600 transition-colors duration-300 font-bold" />
                  </button>
                  <button
                    onClick={nextSlide}
                    className="p-3 bg-gradient-to-br from-pink-500 via-rose-500 to-red-500 rounded-full shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-125 group hover:brightness-110"
                  >
                    <ArrowRightIcon className="h-6 w-6 text-white group-hover:translate-x-1 transition-transform duration-300 font-bold" />
                  </button>
                </div>
              </div>
              
              <div className="relative overflow-hidden p-8 mt-8">
                {/* Background decoration */}
                
                <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
                  {Array.from({ length: Math.ceil(recommendedBooks.length / 4) }).map((_, slideIndex) => (
                    <div key={slideIndex} className="w-full flex-shrink-0">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {recommendedBooks.slice(slideIndex * 4, slideIndex * 4 + 4).map((book) => (
                          <div key={book.id} className="group relative h-full">
                            
                            <Link to={`/book/${book.id}`} className="relative block h-full">
                              <div className="w-full h-72 overflow-hidden relative bg-gradient-to-br from-gray-100 to-gray-50 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:scale-105 hover:-translate-y-2"
                                style={{
                                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)'
                                }}>
                                
                                {book.cover_image_url ? (
                                  <img
                                    src={book.cover_image_url}
                                    alt={book.title}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-blue-100 via-purple-100 to-cyan-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                    <div className="text-center p-4">
                                      <div className="w-14 h-14 mx-auto mb-3 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-xl">
                                        <BookOpenIcon className="w-7 h-7 text-white" />
                                      </div>
                                      <p className="text-xs text-blue-600 font-bold">No Cover</p>
                                    </div>
                                  </div>
                                )}
                                {/* Overlay on hover */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                              </div>
                              
                              {/* Title below image */}
                              <div className="mt-3">
                                <h3 className="font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300 text-sm leading-snug">
                                  {book.title}
                                </h3>
                                <p className="text-xs text-gray-500 font-medium line-clamp-1 mt-1">{book.author}</p>
                              </div>
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              
                
                {/* Enhanced pagination dots */}
                <div className="flex justify-center mt-10 gap-3">
                  {Array.from({ length: Math.ceil(recommendedBooks.length / 4) }).map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentSlide(index)}
                      className={`transition-all duration-300 ${
                        index === currentSlide
                          ? 'w-8 h-3 bg-gradient-to-r from-pink-400 to-rose-500 rounded-full shadow-xl'
                          : 'w-3 h-3 bg-pink-200 hover:bg-pink-300 rounded-full'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Features Section - Ultra Enhanced */}
        <section className="relative mb-16">
          <div className="bg-gradient-to-br from-white via-blue-50/80 to-purple-50/80 rounded-3xl shadow-2xl border border-white/30 p-10 md:p-16 backdrop-blur-xl relative overflow-hidden">
            {/* Animated Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-10 left-10 w-20 h-20 bg-blue-500 rounded-full blur-xl animate-pulse"></div>
              <div className="absolute bottom-10 right-10 w-32 h-32 bg-purple-500 rounded-full blur-xl animate-pulse" style={{animationDelay: '1s'}}></div>
              <div className="absolute top-1/2 left-1/2 w-24 h-24 bg-cyan-500 rounded-full blur-xl animate-pulse" style={{animationDelay: '2s'}}></div>
              <div className="absolute top-20 right-20 w-16 h-16 bg-pink-500 rounded-full blur-xl animate-pulse" style={{animationDelay: '0.5s'}}></div>
              <div className="absolute bottom-20 left-20 w-28 h-28 bg-emerald-500 rounded-full blur-xl animate-pulse" style={{animationDelay: '1.5s'}}></div>
            </div>
            
            {/* Floating geometric shapes */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute top-16 left-1/4 w-4 h-4 bg-gradient-to-r from-blue-400 to-cyan-400 rotate-45 animate-bounce" style={{animationDelay: '0s', animationDuration: '3s'}}></div>
              <div className="absolute bottom-32 right-1/4 w-6 h-6 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full animate-bounce" style={{animationDelay: '1s', animationDuration: '4s'}}></div>
              <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-gradient-to-r from-emerald-400 to-teal-400 rotate-45 animate-bounce" style={{animationDelay: '2s', animationDuration: '3.5s'}}></div>
            </div>
            
            <div className="relative z-10">
              <div className="text-center mb-16">
                <div className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl px-6 py-3 mb-6 border border-purple-200/50 shadow-lg backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                  <SparklesIcon className="h-6 w-6 text-purple-600 animate-spin" style={{animationDuration: '3s'}} />
                  <span className="text-purple-700 font-semibold">Tính năng đặc biệt</span>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
                </div>
                <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 via-blue-700 to-purple-700 bg-clip-text text-transparent mb-4 hover:scale-105 transition-transform duration-300">
                  Tính năng nổi bật
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto text-lg leading-relaxed">
                  Khám phá những tính năng độc đáo giúp trải nghiệm đọc sách của bạn trở nên 
                  <span className="text-transparent bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text font-semibold"> tuyệt vời hơn</span>
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                {/* Feature 1 - Enhanced */}
                <div className="text-center group cursor-pointer">
                  <div className="relative bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl group-hover:shadow-blue-500/50 transition-all duration-700 transform group-hover:scale-110 group-hover:rotate-12 group-hover:-translate-y-2">
                    <BookOpenIcon className="h-14 w-14 text-white group-hover:scale-110 transition-transform duration-500" />
                    <div className="absolute -top-4 -right-4 w-10 h-10 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center animate-bounce shadow-xl group-hover:animate-pulse">
                      <TrophyIcon className="h-5 w-5 text-yellow-800" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-3xl group-hover:from-white/40 transition-colors duration-500"></div>
                    {/* Glow effect */}
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-400/50 to-cyan-400/50 blur-xl scale-150 opacity-0 group-hover:opacity-50 transition-opacity duration-700"></div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-blue-100/50 shadow-lg group-hover:shadow-xl group-hover:bg-white/90 transition-all duration-500 group-hover:-translate-y-1">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-blue-600 transition-colors duration-300">
                      Thư viện phong phú
                    </h3>
                    <p className="text-gray-600 leading-relaxed text-lg group-hover:text-gray-700 transition-colors duration-300">
                      Hàng nghìn đầu sách từ nhiều thể loại khác nhau, phù hợp với mọi
                      sở thích và độ tuổi
                    </p>
                    <div className="mt-4 w-full h-1 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                  </div>
                </div>

                {/* Feature 2 - Enhanced */}
                <div className="text-center group cursor-pointer">
                  <div className="relative bg-gradient-to-br from-purple-500 via-purple-600 to-pink-500 w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl group-hover:shadow-purple-500/50 transition-all duration-700 transform group-hover:scale-110 group-hover:rotate-12 group-hover:-translate-y-2">
                    <ChatBubbleLeftRightIcon className="h-14 w-14 text-white group-hover:scale-110 transition-transform duration-500" />
                    <div className="absolute -top-4 -right-4 w-10 h-10 bg-gradient-to-r from-cyan-400 to-teal-400 rounded-full flex items-center justify-center animate-pulse shadow-xl group-hover:animate-bounce">
                      <SparklesIcon className="h-5 w-5 text-cyan-800" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-3xl group-hover:from-white/40 transition-colors duration-500"></div>
                    {/* Glow effect */}
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-purple-400/50 to-pink-400/50 blur-xl scale-150 opacity-0 group-hover:opacity-50 transition-opacity duration-700"></div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-purple-100/50 shadow-lg group-hover:shadow-xl group-hover:bg-white/90 transition-all duration-500 group-hover:-translate-y-1">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-purple-600 transition-colors duration-300">
                      Trợ lý AI thông minh
                    </h3>
                    <p className="text-gray-600 leading-relaxed text-lg group-hover:text-gray-700 transition-colors duration-300">
                      AI giúp bạn tóm tắt nội dung, giải đáp thắc mắc và gợi ý sách
                      phù hợp với sở thích cá nhân
                    </p>
                    <div className="mt-4 w-full h-1 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                  </div>
                </div>

                {/* Feature 3 - Enhanced */}
                <div className="text-center group cursor-pointer">
                  <div className="relative bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-500 w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl group-hover:shadow-emerald-500/50 transition-all duration-700 transform group-hover:scale-110 group-hover:rotate-12 group-hover:-translate-y-2">
                    <ChartBarIcon className="h-14 w-14 text-white group-hover:scale-110 transition-transform duration-500" />
                    <div className="absolute -top-4 -right-4 w-10 h-10 bg-gradient-to-r from-orange-400 to-red-400 rounded-full flex items-center justify-center animate-pulse shadow-xl group-hover:animate-bounce">
                      <ClockIcon className="h-5 w-5 text-orange-800" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-3xl group-hover:from-white/40 transition-colors duration-500"></div>
                    {/* Glow effect */}
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-400/50 to-teal-400/50 blur-xl scale-150 opacity-0 group-hover:opacity-50 transition-opacity duration-700"></div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-emerald-100/50 shadow-lg group-hover:shadow-xl group-hover:bg-white/90 transition-all duration-500 group-hover:-translate-y-1">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-emerald-600 transition-colors duration-300">
                      Theo dõi tiến độ
                    </h3>
                    <p className="text-gray-600 leading-relaxed text-lg group-hover:text-gray-700 transition-colors duration-300">
                      Ghi nhớ vị trí đọc, thống kê thời gian và theo dõi mục tiêu đọc
                      sách một cách chi tiết
                    </p>
                    <div className="mt-4 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                  </div>
                </div>
              </div>
          </div>
        </div>
        </section>
      </div>
      
      {/* Book Preview Modal */}
      <BookPreview
        book={previewBook}
        isOpen={isPreviewOpen}
        onClose={closePreview}
        onStartReading={handleStartReading}
      />
    </div>
  );
};

export default Home;
