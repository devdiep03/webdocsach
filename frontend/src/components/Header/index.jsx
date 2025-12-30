import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store";
import { useTheme } from "../../context/ThemeContext";
import Notifications from "../Notifications";
import ThemeSettings from "../ThemeSettings";
import { 
  BookOpen, 
  User, 
  LogOut, 
  Search, 
  Home, 
  Sparkles,
  Library,
  TrendingUp,
  BookmarkIcon,
  Clock,
  BarChart3,
  Sun,
  Moon,
  Users,
  Info,
  Phone
} from "lucide-react";
import "./Header.css";

const Header = () => {
  const { user, logout } = useAuthStore();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Get user initials for avatar fallback
  const getUserInitials = (user) => {
    if (!user) return 'U';
    if (user.full_name) {
      const names = user.full_name.trim().split(' ');
      if (names.length >= 2) {
        return (names[0][0] + names[names.length - 1][0]).toUpperCase();
      }
      return names[0][0].toUpperCase();
    }
    return user.username ? user.username[0].toUpperCase() : 'U';
  };



  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserDropdown && !event.target.closest(".user-menu")) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showUserDropdown]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <Link to="/" className="logo">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition-opacity duration-300"></div>
              <div className="relative bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-2 transform group-hover:scale-110 transition-all duration-300">
                <BookOpen className="logo-icon text-white" />
              </div>
              <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-400 animate-pulse" />
            </div>
            <span className="logo-text bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent font-black">BookMind AI</span>
          </Link>

          <nav className="main-nav">
            <Link to="/" className="nav-link group">
              <Home size={18} className="transition-transform duration-200 group-hover:scale-110" />
              <span>Trang chủ</span>
            </Link>
            
            {/* Navigation cho user thường */}
            {user?.role !== "admin" && (
              <>
                <Link to="/library" className="nav-link group">
                  <Library size={18} className="transition-transform duration-200 group-hover:scale-110" />
                  <span>Thư viện</span>
                </Link>
                
                <Link to="/search" className="nav-link group">
                  <Search size={18} className="transition-transform duration-200 group-hover:scale-110" />
                  <span>Tìm kiếm</span>
                </Link>
              </>
            )}
            
            <Link to="/about" className="nav-link group">
              <Info size={18} className="transition-transform duration-200 group-hover:scale-110" />
              <span>Giới thiệu</span>
            </Link>
            
            <Link to="/contact" className="nav-link group">
              <Phone size={18} className="transition-transform duration-200 group-hover:scale-110" />
              <span>Liên hệ</span>
            </Link>
          </nav>
        </div>

        <div className="header-right">
          {/* Dark/Light Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="theme-toggle p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 group"
            title={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          >
            {isDark ? (
              <Sun size={20} className="text-yellow-500 group-hover:rotate-180 transition-transform duration-500" />
            ) : (
              <Moon size={20} className="text-blue-600 group-hover:rotate-12 transition-transform duration-300" />
            )}
          </button>
          
          {user ? (
            <div className="user-section">
              <Notifications />

              <div className="user-menu">
                <button
                  className="user-info"
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                >
                  {/* Custom Avatar */}
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                      {user?.avatar_url ? (
                        <img 
                          src={user.avatar_url} 
                          alt="Avatar" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white font-bold text-lg">
                          {getUserInitials(user)}
                        </span>
                      )}
                    </div>
                    
                    {/* Admin badge */}
                    {user.role === "admin" && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white">
                        A
                      </span>
                    )}
                  </div>
                  
                  <span className="username">
                    {user.full_name || user.username}
                  </span>
                </button>

                {showUserDropdown && (
                  <div className="user-dropdown">
                    {/* Chỉ hiển thị link Dashboard cho admin */}
                    {user && user.role === "admin" && (
                      <Link
                        to="/dashboard"
                        className="dropdown-item"
                        onClick={() => setShowUserDropdown(false)}
                      >
                        <TrendingUp size={16} />
                        <span>Quản lý</span>
                      </Link>
                    )}
                    <Link
                      to="/profile"
                      className="dropdown-item"
                      onClick={() => setShowUserDropdown(false)}
                    >
                      <User size={16} />
                      <span>Hồ sơ</span>
                    </Link>
                    <div className="dropdown-divider"></div>
                    <button
                      onClick={() => {
                        handleLogout();
                        setShowUserDropdown(false);
                      }}
                      className="dropdown-item logout"
                    >
                      <LogOut size={16} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="login-btn">
                Đăng nhập
              </Link>
              <Link to="/register" className="register-btn">
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
