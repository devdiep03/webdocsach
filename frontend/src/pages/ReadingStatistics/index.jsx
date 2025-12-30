// ReadingStatistics/index.jsx - Dashboard thống kê cá nhân với biểu đồ
import React, { useState, useEffect } from 'react';
import { 
  ChartBarIcon,
  CalendarIcon,
  ClockIcon,
  BookOpenIcon,
  TrophyIcon,
  FireIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';
import { 
  CalendarIcon as CalendarSolid,
  TrophyIcon as TrophySolid,
  FireIcon as FireSolid
} from '@heroicons/react/24/solid';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { useAuthStore } from '../../store';

const ReadingStatistics = () => {
  const { user } = useAuthStore();
  const [libraryStats, setLibraryStats] = useState({});
  const [historyStats, setHistoryStats] = useState({});
  const [periodData, setPeriodData] = useState([]);
  const [topBooks, setTopBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState(30);

  // Get user ID from auth store - require actual login
  const userId = user?.id;

  // Redirect to login if no user
  if (!user || !userId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Cần đăng nhập</h2>
          <p className="text-gray-600 mb-6">Vui lòng đăng nhập để xem thống kê đọc</p>
          <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    );
  }

  // Fetch all statistics data
  const fetchStatistics = async () => {
    setLoading(true);
    try {
      // Fetch library data
      const libraryResponse = await fetch(
        `http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${userId}&status=all`
      );
      const libraryResult = await libraryResponse.json();

      // Fetch history data
      const historyResponse = await fetch(
        `http://localhost/webdocsach/backend/api/library/get-reading-history.php?user_id=${userId}&days=${timeFilter}&group_by=date`
      );
      const historyResult = await historyResponse.json();

      if (libraryResult.success) {
        setLibraryStats(libraryResult.data.stats);
      }

      if (historyResult.success) {
        setHistoryStats(historyResult.data.overall_stats);
        setPeriodData(historyResult.data.period_stats);
        setTopBooks(historyResult.data.top_books);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, [timeFilter]);

  // Prepare data for charts
  const bookStatusData = [
    { name: 'Đang đọc', value: libraryStats.currently_reading || 0, color: '#3B82F6' },
    { name: 'Muốn đọc', value: libraryStats.want_to_read || 0, color: '#F59E0B' },
    { name: 'Hoàn thành', value: libraryStats.completed || 0, color: '#10B981' },
    { name: 'Danh sách yêu thích', value: libraryStats.bookmarked || 0, color: '#8B5CF6' }
  ].filter(item => item.value > 0);

  const readingProgressData = periodData.map(period => ({
    date: new Date(period.session_date).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' }),
    time: period.total_reading_time,
    pages: period.total_pages_read,
    sessions: period.total_sessions
  }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value} {entry.name === 'time' ? 'phút' : entry.name === 'pages' ? 'trang' : 'phiên'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins > 0 ? ` ${mins}m` : ''}`;
  };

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
            Thống kê đọc sách
          </h1>
          <p className="text-gray-600 font-lora">
            Phân tích tiến độ và thói quen đọc sách của bạn
          </p>
        </div>

        {/* Time Filter */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700">Khoảng thời gian:</label>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={7}>7 ngày qua</option>
              <option value={30}>30 ngày qua</option>
              <option value={90}>3 tháng qua</option>
              <option value={365}>1 năm qua</option>
            </select>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <BookOpenIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Tổng sách</p>
                <p className="text-2xl font-bold text-gray-900">{libraryStats.all || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <TrophySolid className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Hoàn thành</p>
                <p className="text-2xl font-bold text-gray-900">{libraryStats.completed || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <ClockIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Thời gian đọc</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatDuration(historyStats.total_reading_time || 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="p-3 bg-red-100 rounded-lg">
                <FireSolid className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Streak hiện tại</p>
                <p className="text-2xl font-bold text-gray-900">{historyStats.current_streak_days || 0} ngày</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Book Status Distribution */}
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
              Phân bố trạng thái sách
            </h3>
            {bookStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={bookStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(1)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {bookStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Chưa có dữ liệu sách
              </div>
            )}
          </div>

          {/* Reading Trend */}
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
              xu hướng đọc (phút)
            </h3>
            {readingProgressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={readingProgressData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Area 
                    type="monotone" 
                    dataKey="time" 
                    stroke="#3B82F6" 
                    fill="#3B82F6" 
                    fillOpacity={0.3}
                    name="Thời gian đọc"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Chưa có dữ liệu đọc sách
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Reading Activity */}
          <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
              Hoạt động đọc hàng ngày
            </h3>
            {readingProgressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={readingProgressData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="sessions" fill="#8B5CF6" name="Phiên đọc" />
                  <Bar dataKey="pages" fill="#10B981" name="Trang đọc" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Chưa có dữ liệu hoạt động
              </div>
            )}
          </div>

          {/* Top Books */}
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <h3 className="font-playfair text-lg font-semibold text-gray-900 mb-4">
              Sách đọc nhiều nhất
            </h3>
            {topBooks.length > 0 ? (
              <div className="space-y-4">
                {topBooks.slice(0, 5).map((book, index) => (
                  <div key={book.id} className="flex items-center">
                    <div className="flex-shrink-0 mr-3">
                      <img 
                        src={book.cover_image_url || '/placeholder-book.png'} 
                        alt={book.title}
                        className="w-12 h-16 object-cover rounded border"
                      />
                    </div>
                    <div className="flex-grow min-w-0">
                      <h4 className="font-medium text-gray-900 text-sm truncate">
                        {book.title}
                      </h4>
                      <p className="text-xs text-gray-600">{book.author}</p>
                      <div className="flex items-center text-xs text-gray-500 mt-1">
                        <ClockIcon className="w-3 h-3 mr-1" />
                        <span>{formatDuration(book.total_time)}</span>
                      </div>
                    </div>
                    <div className="flex-shrink-0 ml-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                        {index + 1}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Chưa có dữ liệu sách
              </div>
            )}
          </div>
        </div>

        {/* Additional Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 text-center">
            <ArrowTrendingUpIcon className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {historyStats.reading_speed_pages_per_hour || 0}
            </p>
            <p className="text-sm text-gray-600">Trang/giờ trung bình</p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 text-center">
            <CalendarSolid className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {historyStats.total_sessions || 0}
            </p>
            <p className="text-sm text-gray-600">Tổng phiên đọc</p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 text-center">
            <BookOpenIcon className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {historyStats.total_pages_read || 0}
            </p>
            <p className="text-sm text-gray-600">Tổng trang đã đọc</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReadingStatistics;