import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserIcon,
  EnvelopeIcon,
  KeyIcon,
  BookmarkIcon,
  ClockIcon,
  ChartBarIcon,
  CogIcon,
  PencilIcon,
  EyeIcon,
  EyeSlashIcon,
  StarIcon,
  SparklesIcon,
  HeartIcon,
  FireIcon,
  TrophyIcon,
  CalendarIcon,
  BookOpenIcon,
  ShieldCheckIcon,
  BellIcon,
  PaintBrushIcon,
  CameraIcon,
  PhotoIcon,
  ArrowUpIcon,
  FaceSmileIcon
} from "@heroicons/react/24/outline";
import MyBooksAndHistory from "../../components/MyBooksAndHistory";
import { useAuthStore, useBooksStore, useReadingStore } from "../../store";
import { toast } from "react-hot-toast";
import { apiGet } from "../../utils/api";

const Profile = () => {
  const navigate = useNavigate();
  const { user, updateUser, token } = useAuthStore();
  const { books } = useBooksStore();
  const { fetchBookmarks } = useReadingStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    username: user?.username || "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Settings state
  // User stats state
  const [userStats, setUserStats] = useState({
    total_books: 0,
    completed_books: 0,
    currently_reading: 0,
    total_reading_time: 0
  });

  const [settings, setSettings] = useState({
    notifications: {
      new_books: true,
      daily_reminder: true,
      weekly_email: false,
    },
    reading_interface: {
      theme: 'light',
      font_size: 'medium',
    },
    privacy: {
      show_activity: true,
      allow_friend_suggestions: false,
    }
  });

  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [isSavingSettings, setIsSavingSettings] = useState(false);
  
  // Temporary settings for UI controls (only applied after save)
  const [tempSettings, setTempSettings] = useState({
    notifications: {
      new_books: true,
      daily_reminder: true,
      weekly_email: false,
    },
    reading_interface: {
      theme: 'light',
      font_size: 'medium',
    },
    privacy: {
      show_activity: true,
      allow_friend_suggestions: false,
    }
  });

  // Admin management stats state
  const [adminStats, setAdminStats] = useState({
    books: { total: 0, today: 0, pending: 0 },
    users: { total: 0, active_today: 0, new_today: 0 },
    comments: { total: 0, today: 0 },
    system: { database_status: 'unknown', server_status: 'unknown', uptime: '0%' },
    recent_activities: []
  });

  // Fetch user stats
  const fetchUserStats = async () => {
    if (!user?.id) return;
    
    try {
      const userId = user.id;
      const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-user-library.php?user_id=${userId}&status=all`);
      const result = await response.json();
      
      if (result.success && result.data.stats) {
        const stats = result.data.stats;
        setUserStats({
          total_books: stats.all || 0,
          completed_books: stats.completed || 0,
          currently_reading: stats.currently_reading || 0,
          total_reading_time: stats.total_reading_time || 0
        });
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  useEffect(() => {
    fetchUserStats();
    // Fetch bookmarks khi profile load
    console.log('📌 Profile mounted, fetching bookmarks');
    if (user?.id) {
      fetchBookmarks(user.id);
    }
  }, [user?.id, fetchBookmarks]);

  // Fetch admin management stats
  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAdminStats();
    }
  }, [user]);

  // Load user settings  
  useEffect(() => {
    if (user?.id) {
      // Load user settings with delay to ensure user is loaded
      setTimeout(() => {
        loadUserSettings();
      }, 100);
    }
  }, [user]);

  // Debug: Log settings changes
  useEffect(() => {
    console.log('🔄 Settings state changed:', settings);
  }, [settings]);

  // Force reload settings when switching to settings tab
  useEffect(() => {
    if (activeTab === 'settings' && user?.id) {
      console.log('🔄 Switching to Settings tab - reloading settings');
      loadUserSettings();
    }
  }, [activeTab, user]);

  // Handle URL hash to set active tab
  useEffect(() => {
    const hash = window.location.hash.substring(1);
    if (hash && ['personal', 'library', 'settings'].includes(hash)) {
      setActiveTab(hash);
      // Only refresh if coming from Reader (has specific query params)
      if (hash === 'library' && document.referrer.includes('/reader/')) {
        setTimeout(() => refreshLibraryData(), 100);
      }
    }
  }, []);

  // Refresh library data when tab becomes visible or window gets focus
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && activeTab === 'library') {
        // Only refresh if tab was hidden for more than 30 seconds
        const now = Date.now();
        const lastRefresh = sessionStorage.getItem('lastLibraryRefresh');
        if (!lastRefresh || now - parseInt(lastRefresh) > 30000) {
          console.log('🔄 Auto-refreshing library due to visibility change');
          refreshLibraryData();
          sessionStorage.setItem('lastLibraryRefresh', now.toString());
        }
      }
    };

    // Remove window focus handler to reduce auto-refresh
    // const handleWindowFocus = () => { ... };

    // Listen for messages from Reader window (only)
    const handleMessage = (event) => {
      console.log('📨 Profile received message:', event.data, 'from origin:', event.origin);
      
      if (event.origin !== window.location.origin) {
        console.log('❌ Message rejected - wrong origin');
        return;
      }
      
      if (event.data.type === 'LIBRARY_UPDATE') {
        console.log('📨 Profile received LIBRARY_UPDATE message from Reader');
        // Only refresh if last refresh was more than 5 seconds ago
        const now = Date.now();
        const lastRefresh = sessionStorage.getItem('lastLibraryRefresh');
        if (!lastRefresh || now - parseInt(lastRefresh) > 5000) {
          refreshLibraryData();
          // Also dispatch event for MyBooksAndHistory component
          window.dispatchEvent(new Event('refreshLibrary'));
          console.log('🔄 Dispatched refreshLibrary event');
          sessionStorage.setItem('lastLibraryRefresh', now.toString());
        } else {
          console.log('⏸️ Skipping refresh - too recent');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    // window.addEventListener('focus', handleWindowFocus); // Removed to reduce auto-refresh
    window.addEventListener('message', handleMessage);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      // window.removeEventListener('focus', handleWindowFocus); // Already removed
      window.removeEventListener('message', handleMessage);
    };
  }, [activeTab]);

  // Function to trigger library data refresh
  const refreshLibraryData = () => {
    // Add throttling to prevent too many refreshes
    const now = Date.now();
    const lastRefresh = sessionStorage.getItem('lastLibraryRefresh');
    if (lastRefresh && now - parseInt(lastRefresh) < 2000) {
      // Don't refresh if last refresh was less than 2 seconds ago
      return;
    }
    
    sessionStorage.setItem('lastLibraryRefresh', now.toString());
    // Send refresh signal to MyBooksAndHistory component
    window.dispatchEvent(new Event('refreshLibrary'));
  };

  // Handle tab change with refresh for library tab
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'library') {
      // Only refresh when manually switching to library tab
      setTimeout(() => refreshLibraryData(), 100);
    }
  };

  const fetchAdminStats = async () => {
    try {
      const data = await apiGet('http://localhost/webdocsach/backend/api/stats/admin-management.php');
      if (data.success) {
        setAdminStats(data.data);
      } else {
        console.error('AI Bulee Error: API returned error:', data.message);
      }
    } catch (error) {
      console.error('AI Bulee Error:', error);
    }
  };

  const getMoodIcon = (rating) => {
    if (!rating) return null;
    const moodIcons = ['😢', '😕', '😐', '😊', '😍'];
    return moodIcons[rating - 1] || '😐';
  };

  // Note: Reading history and library data are now handled by MyBooksAndHistory component

  // Define tabs based on user role
  const tabs = user?.role === 'admin' ? [
    { id: "profile", name: "Thông tin cá nhân", icon: UserIcon },
    { id: "management", name: "Quản lý hệ thống", icon: ShieldCheckIcon },
    { id: "settings", name: "Cài đặt", icon: CogIcon },
  ] : [
    { id: "profile", name: "Thông tin cá nhân", icon: UserIcon },
    { id: "library", name: "Thư viện", icon: BookmarkIcon },
    { id: "settings", name: "Cài đặt", icon: CogIcon },
  ];

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    
    // 🔍 DEBUG: Check authentication state
    console.log('🔍 Profile Update Debug:', {
      hasUser: !!user,
      hasToken: !!token,
      userId: user?.id,
      tokenLength: token?.length,
      profileData
    });
    
    if (!user || !token) {
      toast.error("Bạn cần đăng nhập để cập nhật thông tin!");
      return;
    }
    
    try {
      await updateUser(profileData);
      toast.success("Cập nhật thông tin thành công!", {
        duration: 4000,
        style: {
          background: '#10b981',
          color: 'white',
        },
      });
      setIsEditing(false);
      
      // 🔄 Dispatch event để các components khác refresh data
      console.log('🔄 Dispatching profileUpdated event');
      window.dispatchEvent(new CustomEvent('profileUpdated', {
        detail: { 
          userId: user.id,
          newName: profileData.full_name,
          timestamp: Date.now()
        }
      }));
      
      // Trigger immediate refresh for reviews and comments
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('refreshUserData', { 
          detail: { immediate: true } 
        }));
      }, 100);
      
    } catch (error) {
      console.error('❌ Profile update failed:', error);
      toast.error("Cập nhật thất bại: " + error.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }

    try {
      // Call change password API
      console.log('🔐 Changing password for user:', user.id);
      
      const response = await fetch('http://localhost/webdocsach/backend/api/users/change-password.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: user.id,
          current_password: passwordData.currentPassword,
          new_password: passwordData.newPassword
        })
      });

      const result = await response.json();
      console.log('📥 Change password response:', result);

      if (result.success) {
        toast.success("Đổi mật khẩu thành công!");
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        setShowPasswordForm(false);
      } else {
        toast.error(result.message || "Đổi mật khẩu thất bại!");
      }
    } catch (error) {
      console.error('❌ Change password error:', error);
      toast.error("Đổi mật khẩu thất bại: " + error.message);
    }
  };

  // Handle avatar file selection
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Vui lòng chọn file ảnh!');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Kích thước file không được vượt quá 5MB!');
        return;
      }
      
      setAvatarFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload avatar
  const handleAvatarUpload = async () => {
    if (!avatarFile) return;
    
    if (!user || !user.id) {
      toast.error('User not authenticated');
      return;
    }
    
    setIsUploadingAvatar(true);
    try {
      console.log('📤 Uploading avatar for user:', user.id);
      
      const formData = new FormData();
      formData.append('file', avatarFile);
      formData.append('file_type', 'avatar');
      formData.append('user_id', user.id);
      
      const response = await fetch('http://localhost/webdocsach/backend/api/upload/file.php', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      
      const result = await response.json();
      console.log('📥 Upload response:', result);
      
      if (result.success) {
        // Update user profile with new avatar URL
        const avatarUrl = `http://localhost/webdocsach/backend/${result.data.file_path}`;
        console.log('🔄 Updating user avatar with URL:', avatarUrl);
        
        // Call backend API to update avatar in database
        const updateResponse = await fetch('http://localhost/webdocsach/backend/api/users/update-avatar.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_id: user.id,
            avatar_url: avatarUrl
          })
        });
        
        const updateResult = await updateResponse.json();
        console.log('📥 Update response:', updateResult);
        
        if (updateResult.success) {
          // Update local state with new avatar
          await updateUser({ avatar_url: avatarUrl });
          
          // Force reload user data from server to ensure sync
          const reloadResponse = await fetch(`http://localhost/webdocsach/backend/api/users/profile.php?user_id=${user.id}`);
          if (reloadResponse.ok) {
            const reloadData = await reloadResponse.json();
            if (reloadData.success && reloadData.data && reloadData.data.user) {
              // Update with fresh data from server
              await updateUser(reloadData.data.user);
              console.log('✅ User data reloaded from server:', reloadData.data.user);
            }
          }
          
          toast.success('Cập nhật ảnh đại diện thành công!');
          setAvatarFile(null);
          setAvatarPreview(null);
          
          // Force page refresh to ensure all components update
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          console.error('❌ Update failed:', updateResult.message);
          toast.error(updateResult.message || 'Cập nhật avatar thất bại!');
        }
      } else {
        toast.error(result.message || 'Upload thất bại!');
      }
    } catch (error) {
      toast.error('Lỗi upload: ' + error.message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Cancel avatar change
  const handleAvatarCancel = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }
  };

  // Load user settings
  const loadUserSettings = async () => {
    // Development mode fallback - always use user_id=1 on localhost for development
    const userId = window.location.hostname === 'localhost' ? 1 : (user?.id || null);
    
    if (!userId) {
      console.log('⚠️ No user ID available, skipping settings load');
      return;
    }

    if (window.location.hostname === 'localhost') {
      console.log('🛠️ Development mode: Using default user_id = 1 for settings');
    }

    console.log('🔄 Loading settings for user:', userId);
    try {
      const response = await fetch(`http://localhost/webdocsach/backend/api/users/settings-get.php?user_id=${userId}`, {
        method: 'GET',
        headers: {
          'Origin': 'http://localhost:5177',
          'Content-Type': 'application/json'
        }
      });
      
      const result = await response.json();
      console.log('📋 API Response:', result);
      
      if (result.success && result.data) {
        setSettings(result.data);
        setTempSettings(result.data); // Sync temp settings with loaded settings
        setSettingsLoaded(true);
        console.log('✅ Settings loaded and set to state:', result.data);
      } else {
        console.error('❌ Failed to load settings:', result.message);
        
        // If it's a "User not found" error in development, use default settings
        if (window.location.hostname === 'localhost' && result.message.includes('User not found')) {
          console.log('🛠️ Development mode: User not found in database, using default settings');
          const defaultSettings = {
            notifications: {
              new_books: true,
              daily_reminder: true,
              weekly_email: false
            },
            reading_interface: {
              theme: 'light',
              font_size: 'medium'
            },
            privacy: {
              show_activity: true,
              allow_friend_suggestions: false
            }
          };
          setSettings(defaultSettings);
          setTempSettings(defaultSettings);
        }
        
        setSettingsLoaded(true); // Still mark as loaded even if failed
      }
    } catch (error) {
      console.error('❌ Error loading settings:', error);
      setSettingsLoaded(true);
    }
  };

  // Save user settings
  const handleSaveSettings = async () => {
    console.log('💾 Saving temp settings:', tempSettings);
    setIsSavingSettings(true);
    
    // Development mode fallback - always use user_id=1 on localhost for development
    const userId = window.location.hostname === 'localhost' ? 1 : (user?.id || null);
    
    if (!userId) {
      console.error('❌ No user ID available for saving settings');
      setIsSavingSettings(false);
      return;
    }

    if (window.location.hostname === 'localhost') {
      console.log('🛠️ Development mode: Using default user_id = 1 for saving settings');
    }
    
    try {
      const payload = {
        user_id: userId,
        settings: tempSettings
      };
      
      console.log('📤 Payload being sent:', payload);
      
      const response = await fetch('http://localhost/webdocsach/backend/api/save-user-settings.php', {
        method: 'POST',
        headers: {
          'Origin': 'http://localhost:5177',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      console.log('📥 Save response:', result);
      
      if (result.success) {
        // Update saved settings with temp settings (this applies the theme change)
        setSettings(tempSettings);
        toast.success('Cài đặt đã được lưu thành công!');
        console.log('✅ Settings saved successfully and applied');
        
        // Reload settings to confirm they were saved
        setTimeout(() => {
          console.log('🔄 Reloading settings to confirm...');
          loadUserSettings();
        }, 500);
      } else {
        console.error('❌ Save failed:', result.message);
        toast.error('Lỗi khi lưu cài đặt: ' + (result.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('❌ Error saving settings:', error);
      toast.error('Lỗi kết nối khi lưu cài đặt');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Update temporary settings helper (only for UI, not applied until save)
  const updateTempSettings = (section, key, value) => {
    console.log('🔧 Updating temp setting:', { section, key, value });
    
    setTempSettings(prev => {
      const newTempSettings = {
        ...prev,
        [section]: {
          ...prev[section],
          [key]: value
        }
      };
      
      console.log('📝 Updated temp settings state:', newTempSettings);
      return newTempSettings;
    });
  };

  // Theme helper functions - ONLY use saved settings, not temp settings
  const isDarkTheme = settings.reading_interface.theme === 'dark';
  const isAutoTheme = settings.reading_interface.theme === 'auto';
  const shouldUseDarkTheme = isDarkTheme || (isAutoTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Get theme-aware classes
  const getThemeClasses = () => {
    if (shouldUseDarkTheme) {
      return {
        background: 'bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900',
        card: 'bg-gray-800/90 backdrop-blur-sm border border-gray-700/40',
        text: {
          primary: 'text-white',
          secondary: 'text-gray-300',
          muted: 'text-gray-400'
        },
        button: {
          primary: 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700',
          secondary: 'bg-gray-700 hover:bg-gray-600 text-white'
        }
      };
    } else {
      return {
        background: 'bg-gradient-to-br from-blue-50 via-white to-purple-50',
        card: 'bg-white/80 backdrop-blur-sm border border-white/40',
        text: {
          primary: 'text-gray-900',
          secondary: 'text-gray-600',
          muted: 'text-gray-500'
        },
        button: {
          primary: 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700',
          secondary: 'bg-gray-600 hover:bg-gray-700 text-white'
        }
      };
    }
  };

  const themeClasses = getThemeClasses();
  
  // Helper variable for isDarkMode
  const isDarkMode = shouldUseDarkTheme;
  
  // Get font size classes
  const getFontSizeClasses = () => {
    const fontSize = settings?.reading_interface?.font_size || 'medium';
    switch(fontSize) {
      case 'small': return 'text-sm';
      case 'large': return 'text-lg';
      default: return 'text-base';
    }
  };
  
  // Get temp font size classes for preview
  const getTempFontSizeClasses = () => {
    const fontSize = tempSettings?.reading_interface?.font_size || 'medium';
    switch(fontSize) {
      case 'small': return 'text-sm';
      case 'large': return 'text-lg';
      default: return 'text-base';
    }
  };
  
  const fontSizeClass = getFontSizeClasses();

  // Check if there are unsaved changes
  const hasUnsavedChanges = JSON.stringify(settings) !== JSON.stringify(tempSettings);

  // Note: Reading stats are now handled by MyBooksAndHistory component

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
    <div className={`min-h-screen ${themeClasses.background} ${fontSizeClass} transition-all duration-500`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className={`${themeClasses.card} rounded-3xl p-8 mb-8 shadow-xl transition-all duration-500`}>
          
          {/* Header content */}
          <div className="relative flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
            {/* Avatar */}
            <div className="relative group">
              <div className="w-32 h-32 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-500 rounded-3xl flex items-center justify-center shadow-2xl transform rotate-3 hover:rotate-0 transition-transform duration-500 overflow-hidden">
                {avatarPreview || user?.avatar_url ? (
                  <img 
                    src={avatarPreview || user.avatar_url} 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-16 h-16 text-white" />
                )}
              </div>
              
              {/* Upload overlay */}
              <div className="absolute inset-0 bg-black/50 rounded-3xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                   onClick={() => avatarInputRef.current?.click()}>
                <div className="text-center">
                  <CameraIcon className="w-8 h-8 text-white mx-auto mb-1" />
                  <span className="text-white text-sm font-medium">Đổi ảnh</span>
                </div>
              </div>
              
              {/* Hidden file input */}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              
              {/* Preview actions */}
              {avatarFile && (
                <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  <button
                    onClick={handleAvatarUpload}
                    disabled={isUploadingAvatar}
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-lg text-sm font-medium flex items-center space-x-1 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isUploadingAvatar ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <PhotoIcon className="w-3 h-3" />
                        <span>Lưu</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleAvatarCancel}
                    className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded-lg text-sm font-medium shadow-lg transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              )}
              
              {/* Floating mini icons */}
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center animate-bounce">
                <StarIcon className="w-4 h-4 text-white" />
              </div>
              <div className="absolute -bottom-2 -left-2 w-8 h-8 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full flex items-center justify-center animate-pulse">
                <HeartIcon className="w-4 h-4 text-white" />
              </div>
            </div>
            
            {/* User info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className={`text-4xl font-bold ${shouldUseDarkTheme ? 'bg-gradient-to-r from-white via-blue-200 to-purple-200 bg-clip-text text-transparent' : 'bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 bg-clip-text text-transparent'} mb-2 transition-all duration-500`}>
                {user?.full_name}
              </h1>
              <div className="flex flex-col md:flex-row items-center md:items-start space-y-2 md:space-y-0 md:space-x-6 mb-4">
                <p className={`text-lg font-semibold flex items-center ${shouldUseDarkTheme ? 'text-blue-400' : 'text-blue-600'} transition-colors duration-500`}>
                  <span className="mr-2">💫</span>
                  @{user?.username}
                </p>
                <p className={`${themeClasses.text.secondary} flex items-center transition-colors duration-500`}>
                  <EnvelopeIcon className="w-4 h-4 mr-2" />
                  {user?.email}
                </p>
              </div>
              
              {/* Quick stats - Admin vs User */}
              <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                {user?.role === 'admin' ? (
                  // Admin management stats
                  <>
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                        <BookOpenIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900">{adminStats.books.total}</div>
                        <div className="text-xs text-gray-600">Sách quản lý</div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-green-500 rounded-lg flex items-center justify-center">
                        <UserIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900">{adminStats.users.total}</div>
                        <div className="text-xs text-gray-600">Người dùng</div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                        <ShieldCheckIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900">Full</div>
                        <div className="text-xs text-gray-600">Quyền quản lý</div>
                      </div>
                    </div>
                  </>
                ) : (
                  // Regular user reading stats
                  <>
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                        <BookOpenIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900" id="profile-total-books">Loading...</div>
                        <div className="text-xs text-gray-600">Sách trong thư viện</div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-green-500 rounded-lg flex items-center justify-center">
                        <TrophyIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900" id="profile-completed-books">Loading...</div>
                        <div className="text-xs text-gray-600">Hoàn thành</div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl px-4 py-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                        <ClockIcon className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-gray-900" id="profile-reading-time">Loading...</div>
                        <div className="text-xs text-gray-600">Thời gian đọc</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={`${shouldUseDarkTheme ? 'bg-gray-800/60 backdrop-blur-sm border border-gray-700/40' : 'bg-white/60 backdrop-blur-sm border border-white/40'} rounded-2xl p-2 mb-8 shadow-lg transition-all duration-500`}>
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                    activeTab === tab.id
                      ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg transform scale-105"
                      : shouldUseDarkTheme 
                        ? "text-gray-300 hover:bg-gray-700/80 hover:text-white" 
                        : "text-gray-600 hover:bg-white/80 hover:text-gray-900"
                  }`}
                >
                  <IconComponent className="w-5 h-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-8">
          {/* Profile Tab */}
          {activeTab === "profile" && (
            <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Thông tin cá nhân
                </h2>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <PencilIcon className="w-4 h-4" />
                  <span>{isEditing ? "Hủy" : "Chỉnh sửa"}</span>
                </button>
              </div>

              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Họ và tên
                    </label>
                    <input
                      type="text"
                      value={profileData.full_name}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          full_name: e.target.value,
                        })
                      }
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tên đăng nhập
                    </label>
                    <input
                      type="text"
                      value={profileData.username}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          username: e.target.value,
                        })
                      }
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={profileData.email}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          email: e.target.value,
                        })
                      }
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="flex space-x-4">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Lưu thay đổi
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </form>

              {/* Password Change Section */}
              <div className="mt-8 pt-8 border-t border-gray-200">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    Đổi mật khẩu
                  </h3>
                  <button
                    onClick={() => setShowPasswordForm(!showPasswordForm)}
                    className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    <KeyIcon className="w-4 h-4" />
                    <span>
                      {showPasswordForm ? "Ẩn form" : "Đổi mật khẩu"}
                    </span>
                  </button>
                </div>

                {showPasswordForm && (
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mật khẩu hiện tại
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.current ? "text" : "password"}
                            value={passwordData.currentPassword}
                            onChange={(e) =>
                              setPasswordData({
                                ...passwordData,
                                currentPassword: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            required
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords({
                                ...showPasswords,
                                current: !showPasswords.current,
                              })
                            }
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          >
                            {showPasswords.current ? (
                              <EyeSlashIcon className="w-4 h-4 text-gray-400" />
                            ) : (
                              <EyeIcon className="w-4 h-4 text-gray-400" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mật khẩu mới
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.new ? "text" : "password"}
                            value={passwordData.newPassword}
                            onChange={(e) =>
                              setPasswordData({
                                ...passwordData,
                                newPassword: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            required
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords({
                                ...showPasswords,
                                new: !showPasswords.new,
                              })
                            }
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          >
                            {showPasswords.new ? (
                              <EyeSlashIcon className="w-4 h-4 text-gray-400" />
                            ) : (
                              <EyeIcon className="w-4 h-4 text-gray-400" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Xác nhận mật khẩu
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.confirm ? "text" : "password"}
                            value={passwordData.confirmPassword}
                            onChange={(e) =>
                              setPasswordData({
                                ...passwordData,
                                confirmPassword: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            required
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords({
                                ...showPasswords,
                                confirm: !showPasswords.confirm,
                              })
                            }
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          >
                            {showPasswords.confirm ? (
                              <EyeSlashIcon className="w-4 h-4 text-gray-400" />
                            ) : (
                              <EyeIcon className="w-4 h-4 text-gray-400" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Cập nhật mật khẩu
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Library & Reading History Tab */}
          {activeTab === "library" && (
            <MyBooksAndHistory />
          )}

          {/* Management Tab for Admin */}
          {activeTab === "management" && user?.role === 'admin' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Quick Actions */}
                <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center mr-3">
                      <BookOpenIcon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Quản lý Sách</h3>
                  </div>
                  <p className="text-gray-600 mb-4">Thêm, sửa, xóa sách trong hệ thống</p>
                  <div className="space-y-2">
                    <div className="text-sm text-gray-500">• Tổng số sách: {adminStats.books.total}</div>
                    <div className="text-sm text-gray-500">• Sách mới hôm nay: {adminStats.books.today}</div>
                    <div className="text-sm text-gray-500">• Đang chờ duyệt: {adminStats.books.pending}</div>
                  </div>
                </div>

                {/* User Management */}
                <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mr-3">
                      <UserIcon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Quản lý User</h3>
                  </div>
                  <p className="text-gray-600 mb-4">Quản lý tài khoản người dùng</p>
                  <div className="space-y-2">
                    <div className="text-sm text-gray-500">• Tổng người dùng: {adminStats.users.total}</div>
                    <div className="text-sm text-gray-500">• Hoạt động hôm nay: {adminStats.users.active_today}</div>
                    <div className="text-sm text-gray-500">• Tài khoản mới: {adminStats.users.new_today}</div>
                  </div>
                </div>

                {/* System Status */}
                <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
                      <ShieldCheckIcon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Tình trạng Hệ thống</h3>
                  </div>
                  <p className="text-gray-600 mb-4">Giám sát hoạt động hệ thống</p>
                  <div className="space-y-2">
                    <div className={`text-sm ${adminStats.system.server_status === 'online' ? 'text-green-600' : 'text-red-600'}`}>
                      • Server: {adminStats.system.server_status === 'online' ? 'Hoạt động bình thường' : 'Có vấn đề'}
                    </div>
                    <div className={`text-sm ${adminStats.system.database_status === 'connected' ? 'text-green-600' : 'text-red-600'}`}>
                      • Database: {adminStats.system.database_status === 'connected' ? 'Kết nối ổn định' : 'Mất kết nối'}
                    </div>
                    <div className="text-sm text-blue-600">• Uptime: {adminStats.system.uptime}</div>
                  </div>
                </div>
              </div>

              {/* Recent Activities */}
              <div className="bg-white/80 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-xl">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Hoạt động Gần đây</h3>
                <div className="space-y-4">
                  {adminStats.recent_activities.map((activity, index) => (
                    <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${
                        activity.type === 'book' ? 'bg-blue-100 text-blue-600' :
                        activity.type === 'user' ? 'bg-green-100 text-green-600' :
                        activity.type === 'system' ? 'bg-purple-100 text-purple-600' :
                        activity.type === 'comment' ? 'bg-orange-100 text-orange-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {activity.type === 'book' ? '📚' :
                         activity.type === 'user' ? '👤' :
                         activity.type === 'system' ? '⚙️' : 
                         activity.type === 'comment' ? '💬' : '🛡️'}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">{activity.action}</div>
                        <div className="text-sm text-gray-500">{activity.detail}</div>
                      </div>
                      <div className="text-xs text-gray-400">{activity.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === "settings" && (
            <div className={`${themeClasses.card} rounded-2xl p-6 shadow-xl transition-all duration-500`}>
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-2xl font-bold ${themeClasses.text.primary} transition-colors duration-500`}>Cài đặt</h2>
                <div className="flex items-center space-x-2">
                  <BellIcon className={`w-5 h-5 ${shouldUseDarkTheme ? 'text-blue-400' : 'text-blue-600'} transition-colors duration-500`} />
                  <span className={`text-sm ${themeClasses.text.secondary} transition-colors duration-500`}>Cá nhân hóa trải nghiệm của bạn</span>
                  {!settingsLoaded && (
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  )}
                </div>
              </div>

              {!settingsLoaded ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className={`${themeClasses.text.secondary} transition-colors duration-500`}>Đang tải cài đặt...</p>
                </div>
              ) : (
              
              <div className="space-y-8">
                <div>
                  <div className="flex items-center mb-4">
                    <BellIcon className="w-5 h-5 text-blue-600 mr-2" />
                    <h3 className={`text-lg font-medium ${themeClasses.text.primary} transition-colors duration-500`}>
                      Thông báo
                    </h3>
                  </div>
                  <div className="space-y-4">
                    <label className={`flex items-center p-3 rounded-lg transition-colors cursor-pointer ${themeClasses.background.card} ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-blue-100'}`}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={tempSettings.notifications.new_books}
                        onChange={(e) => updateTempSettings('notifications', 'new_books', e.target.checked)}
                      />
                      <span className={`ml-3 ${themeClasses.text.primary} font-medium transition-colors duration-500`}>
                        Nhận thông báo khi có sách mới
                      </span>
                    </label>
                    <label className={`flex items-center p-3 rounded-lg transition-colors cursor-pointer ${themeClasses.background.card} ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-green-100'}`}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                        checked={tempSettings.notifications.daily_reminder}
                        onChange={(e) => updateTempSettings('notifications', 'daily_reminder', e.target.checked)}
                      />
                      <span className={`ml-3 ${themeClasses.text.primary} font-medium transition-colors duration-500`}>
                        Nhắc nhở đọc sách hàng ngày
                      </span>
                    </label>
                    <label className={`flex items-center p-3 rounded-lg transition-colors cursor-pointer ${themeClasses.background.card} ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-purple-100'}`}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                        checked={tempSettings.notifications.weekly_email}
                        onChange={(e) => updateTempSettings('notifications', 'weekly_email', e.target.checked)}
                      />
                      <span className={`ml-3 ${themeClasses.text.primary} font-medium transition-colors duration-500`}>
                        Thông báo email hàng tuần
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center mb-4">
                    <PaintBrushIcon className="w-5 h-5 text-purple-600 mr-2" />
                    <h3 className={`text-lg font-medium ${themeClasses.text.primary} transition-colors duration-500`}>
                      Giao diện
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={`${shouldUseDarkTheme ? 'bg-gray-700/50' : 'bg-gray-50'} p-4 rounded-lg transition-colors duration-500`}>
                      <label className={`block text-sm font-medium ${themeClasses.text.primary} mb-3 transition-colors duration-500`}>
                        Chế độ màn hình
                      </label>
                      <select 
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-500 ${
                          shouldUseDarkTheme 
                            ? 'border-gray-600 bg-gray-800 text-white' 
                            : 'border-gray-300 bg-white text-gray-900'
                        }`}
                        value={tempSettings.reading_interface.theme}
                        onChange={(e) => updateTempSettings('reading_interface', 'theme', e.target.value)}
                      >
                        <option value="light">🌞 Sáng</option>
                        <option value="dark">🌙 Tối</option>
                        <option value="auto">🔄 Tự động</option>
                      </select>
                    </div>
                    <div className={`${shouldUseDarkTheme ? 'bg-gray-700/50' : 'bg-gray-50'} p-4 rounded-lg transition-colors duration-500`}>
                      <label className={`block text-sm font-medium ${themeClasses.text.primary} mb-3 transition-colors duration-500`}>
                        Kích thước chữ
                      </label>
                      <select 
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-500 ${
                          shouldUseDarkTheme 
                            ? 'border-gray-600 bg-gray-800 text-white' 
                            : 'border-gray-300 bg-white text-gray-900'
                        }`}
                        value={tempSettings.reading_interface.font_size}
                        onChange={(e) => updateTempSettings('reading_interface', 'font_size', e.target.value)}
                      >
                        <option value="small">📝 Nhỏ</option>
                        <option value="medium">📖 Trung bình</option>
                        <option value="large">📚 Lớn</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center mb-4">
                    <ShieldCheckIcon className="w-5 h-5 text-green-600 mr-2" />
                    <h3 className={`text-lg font-medium ${themeClasses.text.primary} transition-colors duration-500`}>
                      Quyền riêng tư
                    </h3>
                  </div>
                  <div className="space-y-4">
                    <label className={`flex items-center p-3 rounded-lg transition-colors cursor-pointer ${themeClasses.background.card} ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-green-100'}`}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                        checked={tempSettings.privacy.show_activity}
                        onChange={(e) => updateTempSettings('privacy', 'show_activity', e.target.checked)}
                      />
                      <span className={`ml-3 ${themeClasses.text.primary} font-medium transition-colors duration-500`}>
                        Hiển thị hoạt động đọc
                      </span>
                      <span className={`ml-auto text-xs ${themeClasses.text.muted} transition-colors duration-500`}>Cho phép người khác xem tiến độ đọc của bạn</span>
                    </label>
                    <label className={`flex items-center p-3 rounded-lg transition-colors cursor-pointer ${themeClasses.background.card} ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-blue-100'}`}>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={tempSettings.privacy.allow_friend_suggestions}
                        onChange={(e) => updateTempSettings('privacy', 'allow_friend_suggestions', e.target.checked)}
                      />
                      <span className={`ml-3 ${themeClasses.text.primary} font-medium transition-colors duration-500`}>
                        Cho phép gợi ý bạn bè
                      </span>
                      <span className={`ml-auto text-xs ${themeClasses.text.muted} transition-colors duration-500`}>Hệ thống có thể gợi ý bạn bè dựa trên sở thích</span>
                    </label>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className={`text-sm ${themeClasses.text.secondary} transition-colors duration-500`}>
                      {hasUnsavedChanges ? (
                        <span className="text-orange-500 font-medium">⚠️ Có thay đổi chưa được lưu</span>
                      ) : (
                        <span>Các thay đổi sẽ được áp dụng ngay lập tức sau khi lưu</span>
                      )}
                    </div>
                    <button 
                      onClick={handleSaveSettings}
                      disabled={isSavingSettings || !hasUnsavedChanges}
                      className={`flex items-center space-x-2 px-6 py-3 rounded-lg transition-all duration-300 shadow-lg ${
                        hasUnsavedChanges 
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white transform hover:scale-105' 
                          : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                      } disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none`}
                    >
                      {isSavingSettings ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Đang lưu...</span>
                        </>
                      ) : (
                        <>
                          <CogIcon className="w-4 h-4" />
                          <span>{hasUnsavedChanges ? 'Lưu cài đặt' : 'Đã lưu'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;