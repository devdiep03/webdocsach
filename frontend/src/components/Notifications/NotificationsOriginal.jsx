import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore, useNotificationsStore } from "../../store";
import { Bell, CheckCheck, X, RefreshCw } from "lucide-react";
import "./Notifications.css";

const Notifications = () => {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const { user } = useAuthStore();
  const {
    notifications,
    unreadCount,
    readCount,
    totalCount,
    isLoading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotificationsStore();

  // ✅ SIMPLE FETCH - Chỉ cần fetch khi component mount và auto-refresh
  useEffect(() => {
    if (user && user.id) {
      console.log('🔔 Fetching notifications for user:', user.id);
      fetchNotifications(user.id, user.role);
    }
  }, [user?.id]);

  // ✅ Auto-refresh mỗi 2 phút (120 giây) thay vì 30 giây
  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      console.log('⏰ Auto-refresh notifications (2 minutes interval)');
      fetchNotifications(user.id, user.role);
    }, 120000); // 2 phút thay vì 30 giây

    return () => clearInterval(interval);
  }, [user?.id]);

  // ✅ Listen for refresh events từ comment system
  useEffect(() => {
    const handleRefresh = () => {
      if (user?.id) {
        console.log('📬 Refresh notification event received');
        fetchNotifications(user.id, user.role);
      }
    };

    window.addEventListener("refreshNotifications", handleRefresh);
    return () => window.removeEventListener("refreshNotifications", handleRefresh);
  }, [user?.id]);

  // Toggle dropdown
  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    
    try {
      await markAllAsRead(user.id);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Handle notification click
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id, user.id);
    }
    
    // Navigate based on notification type
    if (notification.related_book_id) {
      navigate(`/book/${notification.related_book_id}`);
    } else if (notification.type === 'comment') {
      navigate('/dashboard');
    }
    
    setShowDropdown(false);
  };

  return (
    <div className="relative">
      {/* Notification Bell - IMPROVED DESIGN */}
      <button
        onClick={toggleDropdown}
        className="notification-bell relative p-3 text-gray-600 hover:text-blue-600 transition-all duration-300 hover:bg-blue-50 rounded-full group"
      >
        <Bell className={`bell-icon h-6 w-6 transition-all duration-300 ${unreadCount > 0 ? 'animate-bounce' : ''} group-hover:scale-110`} />
        {/* Enhanced Badge with Animation */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold animate-pulse shadow-lg border-2 border-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
        {/* Glow Effect */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-400 rounded-full h-6 w-6 animate-ping opacity-75"></span>
        )}
      </button>

      {/* Dropdown - GIỮ NGUYÊN GIAO DIỆN CŨ */}
      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />
          
          <div className="absolute right-0 mt-3 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 max-h-[32rem] overflow-hidden notification-dropdown-enter">
            {/* Enhanced Header with Gradient */}
            <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-full">
                    <Bell className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Thông báo</h3>
                    <p className="text-blue-100 text-sm">{totalCount} thông báo</p>
                  </div>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 backdrop-blur-sm border border-white/20"
                  >
                    <CheckCheck className="h-4 w-4 inline mr-1" />
                    Đọc tất cả ({unreadCount})
                  </button>
                )}
              </div>
            </div>

            {/* Enhanced Loading State */}
            {isLoading && (
              <div className="p-8 text-center">
                <div className="relative">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500" />
                  <div className="absolute inset-0 w-8 h-8 mx-auto border-2 border-blue-200 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <p className="mt-4 text-sm text-gray-600 font-medium">Đang tải thông báo...</p>
                <div className="mt-2 flex justify-center gap-1">
                  <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            )}

            {/* Enhanced Error State */}
            {error && (
              <div className="p-6 text-center">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <X className="h-6 w-6 text-red-500" />
                </div>
                <p className="text-sm text-red-600 font-medium">Có lỗi xảy ra</p>
                <p className="text-xs text-gray-500 mt-1">{error}</p>
              </div>
            )}

            {/* Enhanced Empty State */}
            {!isLoading && !error && notifications.length === 0 && (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-8 h-8 text-gray-400" />
                </div>
                <h4 className="text-gray-900 font-semibold mb-1">Chưa có thông báo</h4>
                <p className="text-sm text-gray-500">Bạn sẽ nhận được thông báo khi có hoạt động mới</p>
              </div>
            )}

            {/* Enhanced Notifications List */}
            {!isLoading && notifications.length > 0 && (
              <div className="max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                {notifications.slice(0, 6).map((notification, index) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`group relative p-4 border-b border-gray-50 cursor-pointer notification-item-enhanced transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 ${
                      !notification.is_read 
                        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-l-blue-500 shadow-sm' 
                        : 'hover:shadow-sm'
                    }`}
                    style={{
                      animationDelay: `${index * 100}ms`,
                    }}
                  >
                    {/* Notification Icon */}
                    <div className="flex items-start gap-3">
                      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                        !notification.is_read 
                          ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg' 
                          : 'bg-gray-100 text-gray-500'
                      } transition-all duration-200 group-hover:scale-105`}>
                        {notification.type === 'comment' && <Bell className="h-5 w-5" />}
                        {notification.type === 'like' && <span className="text-sm">❤️</span>}
                        {notification.type === 'system' && <span className="text-sm">🔔</span>}
                        {!['comment', 'like', 'system'].includes(notification.type) && <Bell className="h-5 w-5" />}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <h4 className={`text-sm leading-5 ${
                          !notification.is_read ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'
                        } group-hover:text-blue-700 transition-colors`}>
                          {notification.title}
                        </h4>
                        
                        {notification.message && (
                          <p className="text-sm text-gray-600 mt-1 leading-5 line-clamp-2">
                            {notification.message.length > 90 
                              ? notification.message.substring(0, 90) + "..." 
                              : notification.message}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-blue-600 font-medium bg-blue-100 px-2 py-1 rounded-full">
                            {new Date(notification.created_at).toLocaleDateString('vi-VN')} • {' '}
                            {new Date(notification.created_at).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})}
                          </span>
                          
                          {!notification.is_read && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-blue-600 font-semibold">MỚI</span>
                              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse shadow-sm"></div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Hover Effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                ))}
              </div>
            )}

            {/* Enhanced Footer */}
            {notifications.length > 0 && (
              <div className="p-4 border-t border-gray-100 bg-gradient-to-r from-gray-50 to-blue-50">
                <button
                  onClick={() => {
                    navigate('/notifications');
                    setShowDropdown(false);
                  }}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-[1.02] flex items-center justify-center gap-2"
                >
                  <Bell className="h-4 w-4" />
                  Xem tất cả thông báo ({totalCount})
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Notifications;