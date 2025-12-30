import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore, useNotificationsStore } from "../../store";
import { 
  BellIcon,
  ChatBubbleLeftRightIcon,
  BookOpenIcon,
  StarIcon,
  HeartIcon,
  SparklesIcon,
  CheckCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  UserIcon,
  GiftIcon,
  ExclamationTriangleIcon,
  ArrowLeftIcon,
  EyeIcon,
  TrashIcon
} from "@heroicons/react/24/outline";

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  // Try using store selectors individually to debug
  const notifications = useNotificationsStore(state => state.notifications);
  const unreadCount = useNotificationsStore(state => state.unreadCount);
  const readCount = useNotificationsStore(state => state.readCount);
  const totalCount = useNotificationsStore(state => state.totalCount);
  const isLoading = useNotificationsStore(state => state.isLoading);
  const error = useNotificationsStore(state => state.error);
  const fetchNotifications = useNotificationsStore(state => state.fetchNotifications);
  const markAsRead = useNotificationsStore(state => state.markAsRead);
  const markAllAsRead = useNotificationsStore(state => state.markAllAsRead);

  const [processingNotifications, setProcessingNotifications] = useState(new Set());
  const hasInitialFetch = useRef(false); // Track if we've done initial fetch

  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'read'

  // Fetch notifications when component mounts
  useEffect(() => {
    // ENABLE INITIAL FETCH ONLY - WITH PROTECTION
    
    // Check global block first
    if (window.blockNotificationRefresh || window.disableAllFetch) {
      return;
    }
    
    // Only do initial fetch once
    if (window.hasInitialFetch) {
      return;
    }
    
    if (user && user.id) {
      window.hasInitialFetch = true;
      fetchNotifications(user.id, user.role);
      
      // SET NUCLEAR FLAG AFTER INITIAL LOAD TO PREVENT ANY MORE FETCH
      setTimeout(() => {
        window.noMoreFetch = true;
      }, 2000);
    }
  }, []); // EMPTY DEPENDENCIES - only run once

  const formatRelativeTime = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) {
      return "Vừa xong";
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} phút trước`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} giờ trước`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} ngày trước`;
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "book":
      case "book_update":
      case "lesson":
        return { icon: BookOpenIcon, color: "from-blue-500 to-indigo-500", emoji: "📚" };
      case "comment":
        return { icon: ChatBubbleLeftRightIcon, color: "from-green-500 to-emerald-500", emoji: "💬" };
      case "review":
      case "rating":
        return { icon: StarIcon, color: "from-yellow-500 to-orange-500", emoji: "⭐" };
      case "like":
      case "favorite":
        return { icon: HeartIcon, color: "from-pink-500 to-red-500", emoji: "❤️" };
      case "system":
        return { icon: SparklesIcon, color: "from-purple-500 to-violet-500", emoji: "⚙️" };
      case "gift":
      case "reward":
        return { icon: GiftIcon, color: "from-emerald-500 to-teal-500", emoji: "🎁" };
      default:
        return { icon: BellIcon, color: "from-gray-500 to-slate-500", emoji: "🔔" };
    }
  };

  // Filter notifications based on selected filter
  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'unread') return notification.status === 'unread';
    if (filter === 'read') return notification.status === 'completed'; // Sử dụng completed cho "đã đọc"
    return true; // 'all'
  });

  const handleMarkAsRead = async (notificationId) => {
    try {
      // Add to processing set
      setProcessingNotifications(prev => new Set(prev).add(notificationId));
      
      await markAsRead(notificationId, user?.id);
      
      // Remove from processing set after completion
      setTimeout(() => {
        setProcessingNotifications(prev => {
          const newSet = new Set(prev);
          newSet.delete(notificationId);
          return newSet;
        });
      }, 1000); // Keep processing state for 1 second for visual feedback
    } catch (error) {
      console.error("Error marking notification as read:", error);
      // Remove from processing set on error
      setProcessingNotifications(prev => {
        const newSet = new Set(prev);
        newSet.delete(notificationId);
        return newSet;
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setProcessingNotifications(new Set(notifications.map(n => n.id))); // Mark all as processing
      await markAllAsRead();
      // Clear processing state after delay
      setTimeout(() => {
        setProcessingNotifications(new Set());
      }, 2000);
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      setProcessingNotifications(new Set()); // Clear on error
    }
  };

  const handleRefresh = () => {
    // DISABLE MANUAL REFRESH TO PREVENT OVERRIDE
    console.log('🚫 MANUAL REFRESH DISABLED TO PREVENT MARK-AS-READ CONFLICTS');
    return;
    
    if (user && user.id) {
      fetchNotifications(user.id, user.role, false); // Force no skip
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Bạn cần đăng nhập để xem trang này
          </h2>
          <button
            onClick={() => navigate("/login")}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Đăng nhập
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-3xl p-6 mb-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center">
                  <BellIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Thông báo {user?.role === 'admin' && <span className="text-orange-600">(Admin)</span>}
                  </h1>
                  <p className="text-gray-600">
                    {user?.role === 'admin' 
                      ? 'Quản lý tất cả thông báo hệ thống' 
                      : 'Quản lý thông báo cá nhân của bạn'
                    }
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleRefresh}
                className="p-2 bg-blue-100 hover:bg-blue-200 rounded-xl transition-colors"
                disabled={isLoading}
              >
                <ArrowPathIcon className={`w-5 h-5 text-blue-600 ${isLoading ? "animate-spin" : ""}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={processingNotifications.size > 0}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processingNotifications.size > 0 ? (
                    <ArrowPathIcon className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircleIcon className="w-4 h-4" />
                  )}
                  <span>Đánh dấu tất cả đã đọc</span>
                </button>
              )}
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{totalCount}</div>
              <div className="text-sm text-gray-600">Tổng số</div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">{unreadCount}</div>
              <div className="text-sm text-gray-600">Chưa đọc</div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{readCount}</div>
              <div className="text-sm text-gray-600">Đã đọc</div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-2 mb-6 shadow-xl">
          <div className="flex space-x-2">
            {[
              { id: 'all', label: 'Tất cả', count: totalCount },
              { id: 'unread', label: 'Chưa đọc', count: unreadCount },
              { id: 'read', label: 'Đã đọc', count: readCount }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                  filter === tab.id
                    ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg"
                    : "text-gray-600 hover:bg-white/80 hover:text-gray-900"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                    filter === tab.id ? "bg-white/20" : "bg-gray-200 text-gray-600"
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl shadow-xl overflow-hidden">
          {error && (
            <div className="p-6 text-center border-b border-gray-200">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ExclamationTriangleIcon className="w-8 h-8 text-red-500" />
              </div>
              <p className="text-red-600 text-sm font-medium mb-3">{error}</p>
              <button
                onClick={handleRefresh}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-300"
              >
                Thử lại
              </button>
            </div>
          )}

          {isLoading && notifications.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowPathIcon className="w-8 h-8 text-blue-500 animate-spin" />
              </div>
              <p className="text-gray-600 font-medium">Đang tải thông báo...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <BellIcon className="w-10 h-10 text-gray-400" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">
                {filter === 'unread' ? 'Không có thông báo chưa đọc' : 
                 filter === 'read' ? 'Không có thông báo đã đọc' : 
                 'Chưa có thông báo'}
              </h4>
              <p className="text-gray-500 text-sm mb-4">
                {filter === 'all' ? 'Bạn sẽ nhận được thông báo khi có hoạt động mới' : 
                 `Không có thông báo nào trong danh mục "${
                   filter === 'unread' ? 'chưa đọc' : 
                   filter === 'read' ? 'đã đọc' : filter
                 }"`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredNotifications.map((notification) => {
                const iconData = getNotificationIcon(notification.type);
                const IconComponent = iconData.icon;
                
                return (
                  <div
                    key={notification.id}
                    className={`group relative p-6 transition-all duration-300 hover:bg-gray-50 ${
                      notification.status === 'unread' ? "bg-blue-50/50" : ""
                    }`}
                  >
                    <div className="flex items-start space-x-4">
                      {/* Icon */}
                      <div className="relative flex-shrink-0">
                        <div className={`w-12 h-12 bg-gradient-to-br ${iconData.color} rounded-xl flex items-center justify-center shadow-lg`}>
                          <IconComponent className="w-6 h-6 text-white" />
                        </div>
                        {notification.status === 'unread' && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-orange-400 to-red-400 rounded-full border-2 border-white animate-pulse"></div>
                        )}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {notification.title && (
                          <h4 className="text-base font-semibold text-gray-900 mb-1">
                            {notification.title}
                          </h4>
                        )}
                        <p className="text-gray-700 text-sm leading-relaxed mb-3">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                            {formatRelativeTime(notification.created_at)}
                          </span>
                          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {notification.status === 'unread' && (
                              <button
                                onClick={() => handleMarkAsRead(notification.id)}
                                disabled={processingNotifications.has(notification.id)}
                                className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-all duration-300 transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Đánh dấu đã đọc"
                              >
                                {processingNotifications.has(notification.id) ? (
                                  <ArrowPathIcon className="w-4 h-4 animate-spin" />
                                ) : (
                                  <EyeIcon className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;