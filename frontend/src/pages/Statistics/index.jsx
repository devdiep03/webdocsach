import React, { useState, useEffect } from "react";
import {
  BookOpenIcon,
  ClockIcon,
  TrophyIcon,
  FireIcon,
  CalendarDaysIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";
import { toast } from "react-hot-toast";

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const headers = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(
          "http://localhost/webdocsach/backend/api/reading/statistics.php",
          { headers }
        );

        const data = await response.json();
        if (data.success) {
          setStats(data.data);
        } else {
          toast.error("Không thể tải thống kê");
        }
      } catch (error) {
        console.error("Error fetching statistics:", error);
        toast.error("Lỗi khi tải thống kê");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStatistics();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Thống kê đọc sách</h1>
          <p className="text-gray-600">Không thể tải dữ liệu thống kê</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Thống kê đọc sách
        </h1>
        <p className="text-gray-600">
          Theo dõi tiến độ và thành tích đọc sách của bạn
        </p>
      </div>

      {/* Overview Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BookOpenIcon className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Sách đã hoàn thành
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overview.books_completed}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ClockIcon className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Giờ đọc</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overview.total_reading_hours}h
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FireIcon className="h-8 w-8 text-yellow-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Streak (ngày)</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overview.reading_streak_days}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrophyIcon className="h-8 w-8 text-purple-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Tiến độ trung bình
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overview.average_progress}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Reading Activity */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <CalendarDaysIcon className="h-6 w-6 text-blue-500 mr-2" />
            <h2 className="text-xl font-semibold">Hoạt động 7 ngày qua</h2>
          </div>
          <div className="space-y-3">
            {stats.daily_activity.length > 0 ? (
              stats.daily_activity.map((day, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium">
                      {new Date(day.date).toLocaleDateString("vi-VN")}
                    </p>
                    <p className="text-sm text-gray-600">
                      {day.books_read} sách
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-blue-600">
                      {day.total_minutes}p
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">
                Chưa có hoạt động đọc nào
              </p>
            )}
          </div>
        </div>

        {/* Favorite Categories */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <ChartBarIcon className="h-6 w-6 text-green-500 mr-2" />
            <h2 className="text-xl font-semibold">Thể loại yêu thích</h2>
          </div>
          <div className="space-y-3">
            {stats.favorite_categories.length > 0 ? (
              stats.favorite_categories.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                    <span className="font-medium">{category.category}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">
                      {category.total_time} phút
                    </p>
                    <p className="text-xs text-gray-500">
                      {category.sessions_count} phiên
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">
                Chưa có dữ liệu thể loại
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Books */}
      {stats.recent_books.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold mb-4">Sách đọc gần đây</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.recent_books.map((book) => (
              <div key={book.id} className="bg-white rounded-lg shadow-md p-4">
                <div className="flex items-start space-x-4">
                  {book.cover_image_url ? (
                    <img
                      src={book.cover_image_url}
                      alt={book.title}
                      className="w-16 h-20 object-cover rounded"
                    />
                  ) : (
                    <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center">
                      <BookOpenIcon className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">
                      {book.title}
                    </h3>
                    <p className="text-xs text-gray-600 truncate">
                      {book.author}
                    </p>
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                        <span>
                          Trang {book.current_page}/{book.total_pages}
                        </span>
                        <span>{Math.round(book.progress_percentage)}%</span>
                      </div>
                      <div className="w-full h-1 bg-gray-200 rounded-full">
                        <div
                          className="h-1 bg-blue-500 rounded-full"
                          style={{ width: `${book.progress_percentage}%` }}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(book.last_read_at).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Statistics;
