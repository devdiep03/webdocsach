import React, { useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import { Sun, Moon, Type, AlignLeft, RotateCcw, Settings } from "lucide-react";
import "./ThemeSettings.css";

const ThemeSettings = () => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    theme,
    fontSize,
    lineHeight,
    toggleTheme,
    changeFontSize,
    changeLineHeight,
    resetSettings,
  } = useTheme();

  const fontSizeOptions = [
    { value: "small", label: "Nhỏ", description: "14px" },
    { value: "medium", label: "Vừa", description: "16px" },
    { value: "large", label: "Lớn", description: "18px" },
    { value: "extra-large", label: "Rất lớn", description: "20px" },
  ];

  const lineHeightOptions = [
    { value: "tight", label: "Sát", description: "1.25" },
    { value: "normal", label: "Bình thường", description: "1.5" },
    { value: "relaxed", label: "Rộng", description: "1.75" },
    { value: "loose", label: "Rất rộng", description: "2.0" },
  ];

  return (
    <div className="theme-settings">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="theme-settings-trigger"
        title="Cài đặt giao diện"
      >
        <Settings size={20} />
      </button>

      {isOpen && (
        <div className="theme-settings-dropdown">
          <div className="theme-settings-header">
            <h3>Cài đặt giao diện</h3>
            <button onClick={() => setIsOpen(false)} className="close-btn">
              ×
            </button>
          </div>

          <div className="theme-settings-content">
            {/* Theme Toggle */}
            <div className="setting-group">
              <label className="setting-label">
                <span>Chế độ hiển thị</span>
              </label>
              <div className="theme-toggle">
                <button
                  onClick={toggleTheme}
                  className={`theme-option ${
                    theme === "light" ? "active" : ""
                  }`}
                >
                  <Sun size={16} />
                  <span>Sáng</span>
                </button>
                <button
                  onClick={toggleTheme}
                  className={`theme-option ${theme === "dark" ? "active" : ""}`}
                >
                  <Moon size={16} />
                  <span>Tối</span>
                </button>
              </div>
            </div>

            {/* Font Size */}
            <div className="setting-group">
              <label className="setting-label">
                <Type size={16} />
                <span>Kích thước chữ</span>
              </label>
              <div className="font-size-options">
                {fontSizeOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => changeFontSize(option.value)}
                    className={`font-size-option ${
                      fontSize === option.value ? "active" : ""
                    }`}
                  >
                    <span className="option-label">{option.label}</span>
                    <span className="option-description">
                      {option.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Line Height */}
            <div className="setting-group">
              <label className="setting-label">
                <AlignLeft size={16} />
                <span>Khoảng cách dòng</span>
              </label>
              <div className="line-height-options">
                {lineHeightOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => changeLineHeight(option.value)}
                    className={`line-height-option ${
                      lineHeight === option.value ? "active" : ""
                    }`}
                  >
                    <span className="option-label">{option.label}</span>
                    <span className="option-description">
                      {option.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="setting-group">
              <label className="setting-label">
                <span>Xem trước</span>
              </label>
              <div className="theme-preview">
                <p>
                  Đây là đoạn văn mẫu để xem trước cài đặt hiện tại. Bạn có thể
                  thấy được kích thước chữ và khoảng cách dòng mà bạn đã chọn sẽ
                  hiển thị như thế nào khi đọc sách.
                </p>
              </div>
            </div>

            {/* Reset */}
            <div className="setting-group">
              <button onClick={resetSettings} className="reset-btn">
                <RotateCcw size={16} />
                <span>Đặt lại mặc định</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeSettings;
