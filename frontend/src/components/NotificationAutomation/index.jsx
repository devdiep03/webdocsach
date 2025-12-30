import React, { useState, useEffect } from 'react';
import { 
  BellIcon, 
  ClockIcon, 
  PlayIcon, 
  ChartBarIcon,
  EyeIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

const NotificationAutomation = () => {
  const [stats, setStats] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTriggering, setIsTriggering] = useState(false);
  const [message, setMessage] = useState('');

  // Fetch automation stats
  const fetchStats = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost/webdocsach/backend/api/notifications/automation.php?action=stats');
      const data = await response.json();
      
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch preview
  const fetchPreview = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/automation-notifications.php?action=preview');
      const data = await response.json();
      
      if (data.success) {
        setPreview(data.data);
      }
    } catch (error) {
      console.error('Error fetching preview:', error);
    }
  };

  // Trigger automation
  const triggerAutomation = async () => {
    try {
      setIsTriggering(true);
      setMessage('');
      
      const response = await fetch('http://localhost/webdocsach/backend/api/automation-notifications.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'trigger_daily_notifications'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setMessage(`✅ Thành công! Đã tạo ${data.data.notifications_created} thông báo cho ${data.data.users_processed} người dùng.`);
        fetchStats(); // Refresh stats
      } else {
        setMessage(`❌ Lỗi: ${data.error || 'Không thể tạo thông báo'}`);
      }
    } catch (error) {
      setMessage(`❌ Lỗi: ${error.message}`);
    } finally {
      setIsTriggering(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchPreview();
    
    // Auto refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const getTypeColor = (type) => {
    switch (type) {
      case 'system': return 'bg-blue-500';
      case 'reading_reminder': return 'bg-orange-500';
      case 'achievement': return 'bg-green-500';
      case 'new_book': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'system': return 'Hệ thống';
      case 'reading_reminder': return 'Nhắc đọc';
      case 'achievement': return 'Thành tích';
      case 'new_book': return 'Sách mới';
      default: return type;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
            <BellIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Automation Thông Báo</h2>
            <p className="text-sm text-gray-600">Tự động tạo thông báo hàng ngày</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchStats}
            disabled={isLoading}
            className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowPathIcon className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          
          <button
            onClick={triggerAutomation}
            disabled={isTriggering}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-4 py-2 rounded-lg transition-all disabled:opacity-50"
          >
            {isTriggering ? (
              <ArrowPathIcon className="w-4 h-4 animate-spin" />
            ) : (
              <PlayIcon className="w-4 h-4" />
            )}
            <span>{isTriggering ? 'Đang tạo...' : 'Tạo ngay'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg mb-6 ${
          message.includes('✅') 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stats Panel */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <ChartBarIcon className="w-5 h-5" />
            <span>Thống kê hôm nay</span>
          </h3>
          
          {stats ? (
            <>
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-600">{stats.today.total}</div>
                <div className="text-sm text-gray-600">Tổng thông báo đã tạo</div>
                <div className="text-xs text-gray-500">{stats.today.date}</div>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium text-gray-700">Theo loại:</h4>
                {stats.today.by_type.map((item) => (
                  <div key={item.type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${getTypeColor(item.type)}`}></div>
                      <span className="text-sm font-medium">{getTypeLabel(item.type)}</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">{item.count}</span>
                  </div>
                ))}
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium text-gray-700">Xu hướng 7 ngày:</h4>
                <div className="space-y-1">
                  {stats.week_trend.map((item) => (
                    <div key={item.date} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{item.date}</span>
                      <span className="font-medium">{item.count} thông báo</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <ArrowPathIcon className="w-8 h-8 animate-spin mx-auto text-gray-400 mb-2" />
              <p className="text-gray-500">Đang tải thống kê...</p>
            </div>
          )}
        </div>

        {/* Preview Panel */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <EyeIcon className="w-5 h-5" />
            <span>Preview hôm nay</span>
          </h3>
          
          {preview ? (
            <>
              <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4">
                <div className="text-lg font-bold text-green-600">{preview.day}</div>
                <div className="text-sm text-gray-600">{preview.date}</div>
                <div className="text-xs text-gray-500">{preview.user_count} người dùng hoạt động</div>
              </div>
              
              <div className="space-y-3">
                {preview.preview_notifications.map((notification, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start space-x-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getTypeColor(notification.type)}`}>
                        <BellIcon className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900">{notification.title}</h5>
                        <p className="text-sm text-gray-600 mt-1">{notification.description}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${getTypeColor(notification.type)} text-white`}>
                            {getTypeLabel(notification.type)}
                          </span>
                          <span className="text-xs text-gray-500">
                            ~{notification.estimated_count} thông báo
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <ArrowPathIcon className="w-8 h-8 animate-spin mx-auto text-gray-400 mb-2" />
              <p className="text-gray-500">Đang tải preview...</p>
            </div>
          )}
        </div>
      </div>

      {/* Logs Section */}
      {stats?.logs && stats.logs.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center space-x-2">
            <ClockIcon className="w-5 h-5" />
            <span>Logs gần đây</span>
          </h3>
          <div className="bg-gray-50 rounded-lg p-4 max-h-40 overflow-y-auto">
            <div className="space-y-1 text-xs font-mono">
              {stats.logs.map((log, index) => (
                <div key={index} className={`${
                  log.includes('ERROR') ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Setup Instructions */}
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-yellow-800">Setup Automation</h4>
            <p className="text-sm text-yellow-700 mt-1">
              Để automation chạy tự động hàng ngày, chạy file <code>setup-daily-notifications.bat</code> với quyền Administrator.
            </p>
            <p className="text-xs text-yellow-600 mt-1">
              Hoặc thiết lập Windows Task Scheduler để chạy <code>daily-notifications.php</code> lúc 8:00 AM hàng ngày.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationAutomation;