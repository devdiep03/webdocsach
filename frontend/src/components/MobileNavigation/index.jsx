import React, { useState, useEffect } from "react";
import { Home, BookOpen, Search, User, Bell, Menu, X, BookmarkIcon, Clock, BarChart3 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store";
import Notifications from "../Notifications";
import "./MobileNavigation.css";

const MobileNavigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location]);

  const navigationItems = [
    { icon: Home, label: "Trang chủ", path: "/", auth: false },
    { icon: BookOpen, label: "Thư viện", path: "/library", auth: false },
    { icon: Search, label: "Tìm kiếm", path: "/search", auth: false },
  ];

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <>
      {/* Mobile Header with hamburger menu */}
      <div className="mobile-header-bar">
        <div className="mobile-header-content">
          <Link to="/" className="mobile-logo">
            <BookOpen className="mobile-logo-icon" />
            <span>BookMind AI</span>
          </Link>

          <div className="mobile-header-actions">
            {user && <Notifications />}
            <button
              className="mobile-menu-trigger"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div
          className="mobile-menu-overlay"
          onClick={() => setIsMenuOpen(false)}
        >
          <div
            className="mobile-menu-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-menu-header">
              <h3>Menu</h3>
              <button onClick={() => setIsMenuOpen(false)}>
                <X />
              </button>
            </div>

            <nav className="mobile-menu-nav">
              {navigationItems.map((item) => {
                const Icon = item.icon;

                if (item.auth && !user) return null;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`mobile-menu-item ${
                      isActive(item.path) ? "active" : ""
                    }`}
                  >
                    <Icon className="mobile-menu-icon" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {!user && (
                <>
                  <Link to="/login" className="mobile-menu-item">
                    <User className="mobile-menu-icon" />
                    <span>Đăng nhập</span>
                  </Link>
                  <Link to="/register" className="mobile-menu-item">
                    <User className="mobile-menu-icon" />
                    <span>Đăng ký</span>
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <div className="mobile-nav-items">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            if (item.auth && !user) return null;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`mobile-nav-item ${
                  isActive(item.path) ? "active" : ""
                }`}
              >
                <Icon className="mobile-nav-icon" />
                <span className="mobile-nav-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default MobileNavigation;
