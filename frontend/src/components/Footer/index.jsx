import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  Heart,
} from "lucide-react";
import "./Footer.css";

const Footer = () => {
  const location = useLocation();
  const currentYear = new Date().getFullYear();

  // Ẩn footer trong dashboard
  if (location.pathname.includes('/dashboard') || location.pathname.includes('/admin')) {
    return null;
  }

  const footerLinks = {
    about: [
      { title: "Về chúng tôi", href: "/about" },
      { title: "Liên hệ", href: "/contact" },
      { title: "Điều khoản", href: "/terms" },
      { title: "Bảo mật", href: "/privacy" },
    ],
    services: [
      { title: "Thư viện sách", href: "/library" },
      { title: "Đọc sách online", href: "/reader" },
      { title: "Trợ lý AI", href: "/chat" },
      { title: "Thống kê đọc sách", href: "/statistics" },
    ],
    support: [
      { title: "Hướng dẫn sử dụng", href: "/help" },
      { title: "FAQ", href: "/faq" },
      { title: "Báo cáo lỗi", href: "/contact?type=bug" },
      { title: "Hỗ trợ kỹ thuật", href: "/support" },
    ],
  };

  const socialLinks = [
    {
      icon: Facebook,
      href: "https://facebook.com/webdocsach",
      label: "Facebook",
    },
    { icon: Twitter, href: "https://twitter.com/webdocsach", label: "Twitter" },
    {
      icon: Instagram,
      href: "https://instagram.com/webdocsach",
      label: "Instagram",
    },
    { icon: Youtube, href: "https://youtube.com/webdocsach", label: "Youtube" },
  ];

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Footer Top */}
        <div className="footer-top">
          <div className="footer-content">
            {/* Brand Section */}
            <div className="footer-section">
              <Link to="/" className="footer-logo">
                <BookOpen className="footer-logo-icon" />
                <span className="footer-logo-text">BookMind AI</span>
              </Link>
              <p className="footer-description">
                Nền tảng đọc sách thông minh với trợ lý AI, giúp bạn khám phá và
                tận hưởng thế giới tri thức một cách hiệu quả nhất.
              </p>

              {/* Contact Info */}
              <div className="footer-contact">
                <div className="contact-item">
                  <Mail size={16} />
                  <span>contact@webdocsach.com</span>
                </div>
                <div className="contact-item">
                  <Phone size={16} />
                  <span>+84 123 456 789</span>
                </div>
                <div className="contact-item">
                  <MapPin size={16} />
                  <span>123 Đường ABC, Quận 1, TP.HCM</span>
                </div>
              </div>
            </div>

            {/* Links Sections */}
            <div className="footer-section">
              <h3 className="footer-title">Về BookMind AI</h3>
              <ul className="footer-links">
                {footerLinks.about.map((link, index) => (
                  <li key={index}>
                    <Link to={link.href} className="footer-link">
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-section">
              <h3 className="footer-title">Dịch vụ</h3>
              <ul className="footer-links">
                {footerLinks.services.map((link, index) => (
                  <li key={index}>
                    <Link to={link.href} className="footer-link">
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-section">
              <h3 className="footer-title">Hỗ trợ</h3>
              <ul className="footer-links">
                {footerLinks.support.map((link, index) => (
                  <li key={index}>
                    <Link to={link.href} className="footer-link">
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter & Social */}
            <div className="footer-section">
              <h3 className="footer-title">Kết nối với chúng tôi</h3>

              {/* Newsletter */}
              <div className="newsletter">
                <p className="newsletter-text">
                  Đăng ký nhận thông tin sách mới và ưu đãi đặc biệt
                </p>
                <form className="newsletter-form">
                  <input
                    type="email"
                    placeholder="Nhập email của bạn"
                    className="newsletter-input"
                  />
                  <button type="submit" className="newsletter-button">
                    Đăng ký
                  </button>
                </form>
              </div>

              {/* Social Links */}
              <div className="social-links">
                <span className="social-title">Theo dõi chúng tôi:</span>
                <div className="social-icons">
                  {socialLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.href}
                      className="social-link"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                    >
                      <social.icon size={20} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <div className="footer-bottom-links">
              <Link to="/terms" className="footer-bottom-link">
                Điều khoản dịch vụ
              </Link>
              <span className="divider">•</span>
              <Link to="/privacy" className="footer-bottom-link">
                Chính sách bảo mật
              </Link>
              <span className="divider">•</span>
              <Link to="/cookies" className="footer-bottom-link">
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
