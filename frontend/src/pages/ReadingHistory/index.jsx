// ReadingHistory/index.jsx - Lịch sử đọc sách với timeline và thống kê
import React, { useState, useEffect } from 'react';
import { 
  CalendarIcon, 
  ClockIcon, 
  BookOpenIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  FaceSmileIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { 
  CalendarIcon as CalendarSolid,
  FireIcon
} from '@heroicons/react/24/solid';
import { useAuthStore } from '../../store';

const ReadingHistory = () => {
  const { user } = useAuthStore();
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({});
  const [topBooks, setTopBooks] = useState([]);
  const [periodStats, setPeriodStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    days: 30,
    group_by: 'date'
  });

  // Get user ID from auth store - require actual login
  const userId = user?.id;

  // Redirect to login if no user
  if (!user || !userId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Cần đăng nhập</h2>
          <p className="text-gray-600 mb-6">Vui lòng đăng nhập để xem lịch sử đọc</p>
          <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    );
  }

  // Fetch reading history
  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/library/get-reading-history.php?user_id=${userId}&days=${filter.days}&group_by=${filter.group_by}`
      );
      const result = await response.json();
      
      if (result.success) {
        setHistory(result.data.reading_sessions);
        setStats(result.data.overall_stats);
        setTopBooks(result.data.top_books);
        setPeriodStats(result.data.period_stats);
      } else {
        console.error('Failed to fetch history:', result.message);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    
    // ✅ Auto-refresh mỗi 30 giây để cập nhật real-time
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing reading history...');
      fetchHistory();
    }, 30000); // 30 seconds
    
    return () => clearInterval(interval);
  }, [filter]);

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes} phút`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours} giờ ${mins > 0 ? mins + ' phút' : ''}`;
  };

  const getMoodIcon = (rating) => {
    if (!rating) return null;
    const moodIcons = ['😢', '😕', '😐', '😊', '😍'];
    return moodIcons[rating - 1] || '😐';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Hôm nay';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Hôm qua';
    } else {
      return date.toLocaleDateString('vi-VN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    }
  };

  // Group sessions by date
  const groupedSessions = history.reduce((groups, session) => {
    const date = session.session_date;
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(session);
    return groups;
  }, {});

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
            Lịch sử đọc sách
          </h1>
          <p className="text-gray-600 font-lora">
            Theo dõi hoạt động đọc và thống kê tiến độ học tập
          </p>
        </div>

        {/* Filter Controls */}
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <select 
            value={filter.days}
            onChange={(e) => setFilter({...filter, days: parseInt(e.target.value)})}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm"
          >
            <option value={7}>7 ngày qua</option>
            <option value={30}>30 ngày qua</option>
            <option value={90}>3 tháng qua</option>
            <option value={365}>1 năm qua</option>
            <option value={0}>Tất cả</option>
          </select>
          
          <select 
            value={filter.group_by}
            onChange={(e) => setFilter({...filter, group_by: e.target.value})}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm"
          >
            <option value="date">Theo ngày</option>
            <option value="week">Theo tuần</option>
            <option value="month">Theo tháng</option>
          </select>
          
          {/* Refresh Button */}
          <button
            onClick={() => {
              console.log('🔄 Manual refresh reading history');
              fetchHistory();
            }}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-2"
          >
            <ArrowTrendingUpIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
          
          {/* Last updated time */}
          <span className="text-xs text-gray-500">
            Cập nhật lần cuối: {new Date().toLocaleTimeString('vi-VN')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Statistics Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Overall Stats */}
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
                Thống kê tổng quan
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <CalendarSolid className="w-5 h-5 text-blue-600 mr-2" />
                    <span className="text-sm text-gray-600">Tổng phiên đọc</span>
                  </div>
                  <span className="font-semibold text-gray-900">{stats.total_sessions || 0}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <ClockIcon className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-sm text-gray-600">Tổng thời gian</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {formatDuration(stats.total_reading_time || 0)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <BookOpenIcon className="w-5 h-5 text-purple-600 mr-2" />
                    <span className="text-sm text-gray-600">Tổng trang đọc</span>
                  </div>
                  <span className="font-semibold text-gray-900">{stats.total_pages_read || 0}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <ArrowTrendingUpIcon className="w-5 h-5 text-yellow-600 mr-2" />
                    <span className="text-sm text-gray-600">Tốc độ đọc</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {stats.reading_speed_pages_per_hour || 0} trang/giờ
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FireIcon className="w-5 h-5 text-red-600 mr-2" />
                    <span className="text-sm text-gray-600">Streak hiện tại</span>
                  </div>
                  <span className="font-semibold text-gray-900">{stats.current_streak_days || 0} ngày</span>
                </div>
                
                {stats.avg_mood_rating && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <FaceSmileIcon className="w-5 h-5 text-pink-600 mr-2" />
                      <span className="text-sm text-gray-600">Mood trung bình</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-gray-900 mr-1">
                        {stats.avg_mood_rating.toFixed(1)}
                      </span>
                      <span>{getMoodIcon(Math.round(stats.avg_mood_rating))}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Top Books */}
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
                Sách đọc nhiều nhất
              </h3>
              
              <div className="space-y-3">
                {topBooks.slice(0, 5).map((book, index) => (
                  <div key={book.id} className="flex items-center">
                    <div className="flex-shrink-0 mr-3">
                      <img 
                        src={book.cover_image_url || '/placeholder-book.png'} 
                        alt={book.title}
                        className="w-10 h-12 object-cover rounded border"
                      />
                    </div>
                    <div className="flex-grow min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-gray-500">{book.author}</p>
                      <p className="text-xs text-blue-600">
                        {formatDuration(book.total_time)} • {book.session_count} phiên
                      </p>
                    </div>
                    <div className="flex-shrink-0 ml-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                        {index + 1}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h3 className="font-playfair text-lg font-semibold text-gray-900">
                  Timeline hoạt động đọc
                </h3>
              </div>
              
              <div className="p-6">
                {Object.keys(groupedSessions).length === 0 ? (
                  <div className="text-center py-12">
                    <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Chưa có lịch sử đọc
                    </h3>
                    <p className="text-gray-500">
                      Bắt đầu đọc sách để xem lịch sử hoạt động của bạn
                    </p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {Object.entries(groupedSessions).map(([date, sessions]) => (
                      <div key={date} className="relative">
                        {/* Date Header */}
                        <div className="flex items-center mb-4">
                          <div className="flex items-center bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
                            <CalendarIcon className="w-4 h-4 mr-2" />
                            <span className="font-medium text-sm">{formatDate(date)}</span>
                          </div>
                          <div className="ml-4 text-sm text-gray-500">
                            {sessions.length} phiên đọc • {formatDuration(sessions.reduce((acc, s) => acc + s.reading_time_minutes, 0))}
                          </div>
                        </div>
                        
                        {/* Sessions */}
                        <div className="space-y-4 ml-6">
                          {sessions.map((session, sessionIndex) => (
                            <div key={session.id} className="relative bg-gray-50 rounded-lg p-4 border border-gray-200">
                              {/* Timeline dot */}
                              <div className="absolute -left-2 top-6 w-4 h-4 bg-blue-600 rounded-full border-2 border-white"></div>
                              
                              <div className="flex items-start">
                                <div className="flex-shrink-0 mr-4">
                                  <img 
                                    src={session.cover_image_url || '/placeholder-book.png'} 
                                    alt={session.book_title}
                                    className="w-12 h-16 object-cover rounded border"
                                  />
                                </div>
                                
                                <div className="flex-grow min-w-0">
                                  <h4 className="font-medium text-gray-900">{session.book_title}</h4>
                                  <p className="text-sm text-gray-600 mb-2">{session.book_author}</p>
                                  
                                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                                    <div className="flex items-center">
                                      <ClockIcon className="w-4 h-4 mr-1" />
                                      <span>{formatDuration(session.reading_time_minutes)}</span>
                                    </div>
                                    
                                    {session.pages_read > 0 && (
                                      <div className="flex items-center">
                                        <BookOpenIcon className="w-4 h-4 mr-1" />
                                        <span>{session.pages_read} trang</span>
                                      </div>
                                    )}
                                    
                                    {session.progress_change > 0 && (
                                      <div className="flex items-center">
                                        <ArrowTrendingUpIcon className="w-4 h-4 mr-1 text-green-600" />
                                        <span className="text-green-600">+{session.progress_change.toFixed(1)}%</span>
                                      </div>
                                    )}
                                    
                                    {session.mood_rating && (
                                      <div className="flex items-center">
                                        <span className="mr-1">{getMoodIcon(session.mood_rating)}</span>
                                        <span>Mood: {session.mood_rating}/5</span>
                                      </div>
                                    )}
                                  </div>
                                  
                                  {session.reading_location && (
                                    <p className="text-sm text-gray-600 mb-2">
                                      📍 <span className="italic">{session.reading_location}</span>
                                    </p>
                                  )}
                                  
                                  {session.notes && (
                                    <div className="mt-2 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                                      <div className="flex items-start">
                                        <DocumentTextIcon className="w-4 h-4 text-yellow-600 mr-2 mt-0.5 flex-shrink-0" />
                                        <p className="text-sm text-gray-700 italic">{session.notes}</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReadingHistory;