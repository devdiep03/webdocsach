import React, { useState } from "react";

function AddBookModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    author: "",
    description: "",
    publish_year: new Date().getFullYear(),
    publisher: "",
    language: "vi",
    category: "Văn học",
    cover_image_url: "",
    file_url: "",
    content: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.author.trim()) {
      setMessage("❌ Vui lòng nhập tên sách và tác giả");
      return;
    }

    setLoading(true);
    setMessage("⏳ Đang thêm sách...");

    try {
      const response = await fetch("/webdocsach/api/add-book.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        // Reset form
        setFormData({
          title: "",
          author: "",
          description: "",
          publish_year: new Date().getFullYear(),
          publisher: "",
          language: "vi",
          category: "Văn học",
          cover_image_url: "",
          file_url: "",
          content: "",
        });

        // Thông báo thành công và đóng modal sau 2 giây
        setTimeout(() => {
          onSuccess && onSuccess();
          onClose();
        }, 2000);
      } else {
        setMessage("❌ " + (result.message || "Có lỗi xảy ra"));
      }
    } catch (error) {
      console.error("Lỗi:", error);
      setMessage("❌ Lỗi kết nối: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "30px",
          maxWidth: "800px",
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "25px",
            borderBottom: "2px solid #e5e7eb",
            paddingBottom: "20px",
          }}
        >
          <h2
            style={{
              fontSize: "24px",
              color: "#1f2937",
              margin: 0,
              fontWeight: "bold",
            }}
          >
            📚 Thêm Sách Mới
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#6b7280",
              padding: "5px",
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Thông tin cơ bản */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                📖 Tên sách *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Nhập tên sách..."
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                ✍️ Tác giả *
              </label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                placeholder="Nhập tên tác giả..."
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Thông tin xuất bản */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                🏢 Nhà xuất bản
              </label>
              <input
                type="text"
                name="publisher"
                value={formData.publisher}
                onChange={handleChange}
                placeholder="Nhập nhà xuất bản..."
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                📅 Năm xuất bản
              </label>
              <input
                type="number"
                name="publish_year"
                value={formData.publish_year}
                onChange={handleChange}
                min="1900"
                max={new Date().getFullYear() + 5}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Thông tin phân loại */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                🌐 Ngôn ngữ
              </label>
              <select
                name="language"
                value={formData.language}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="zh">中文</option>
                <option value="ja">日本語</option>
                <option value="ko">한국어</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                � Thể loại
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              >
                <option value="Văn học">Văn học</option>
                <option value="Kinh tế">Kinh tế</option>
                <option value="Khoa học">Khoa học</option>
                <option value="Lịch sử">Lịch sử</option>
                <option value="Kỹ năng sống">Kỹ năng sống</option>
                <option value="Tiểu thuyết">Tiểu thuyết</option>
                <option value="Tâm lý học">Tâm lý học</option>
                <option value="Công nghệ">Công nghệ</option>
                <option value="Giáo dục">Giáo dục</option>
                <option value="Sức khỏe">Sức khỏe</option>
              </select>
            </div>
          </div>

          {/* Mô tả */}
          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                fontWeight: "600",
                marginBottom: "8px",
                color: "#374151",
              }}
            >
              📝 Mô tả sách
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Nhập mô tả về nội dung sách..."
              rows="4"
              style={{
                width: "100%",
                padding: "12px",
                border: "2px solid #e5e7eb",
                borderRadius: "8px",
                fontSize: "16px",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
          </div>

          {/* URLs */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                🖼️ Link ảnh bìa
              </label>
              <input
                type="url"
                name="cover_image_url"
                value={formData.cover_image_url}
                onChange={handleChange}
                placeholder="https://example.com/cover.jpg"
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#374151",
                }}
              >
                📎 Link file sách
              </label>
              <input
                type="url"
                name="file_url"
                value={formData.file_url}
                onChange={handleChange}
                placeholder="https://example.com/book.pdf"
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Nội dung sách */}
          <div style={{ marginBottom: "25px" }}>
            <label
              style={{
                display: "block",
                fontWeight: "600",
                marginBottom: "8px",
                color: "#374151",
              }}
            >
              📄 Nội dung sách (tùy chọn)
            </label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              placeholder="Nhập nội dung sách hoặc để trống nếu có file..."
              rows="6"
              style={{
                width: "100%",
                padding: "12px",
                border: "2px solid #e5e7eb",
                borderRadius: "8px",
                fontSize: "14px",
                boxSizing: "border-box",
                resize: "vertical",
                fontFamily: "monospace",
              }}
            />
          </div>

          {/* Message */}
          {message && (
            <div
              style={{
                padding: "15px 20px",
                marginBottom: "20px",
                borderRadius: "8px",
                backgroundColor: message.includes("✅")
                  ? "#d1fae5"
                  : message.includes("⏳")
                  ? "#fef3c7"
                  : "#fee2e2",
                color: message.includes("✅")
                  ? "#065f46"
                  : message.includes("⏳")
                  ? "#92400e"
                  : "#dc2626",
                border: `2px solid ${
                  message.includes("✅")
                    ? "#a7f3d0"
                    : message.includes("⏳")
                    ? "#fcd34d"
                    : "#fecaca"
                }`,
                fontSize: "16px",
                textAlign: "center",
                fontWeight: "500",
              }}
            >
              {message}
            </div>
          )}

          {/* Buttons */}
          <div
            style={{ display: "flex", gap: "15px", justifyContent: "flex-end" }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "12px 24px",
                backgroundColor: "#6b7280",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "12px 24px",
                backgroundColor: loading ? "#9ca3af" : "#10b981",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s",
              }}
            >
              {loading ? "⏳ Đang thêm..." : "🚀 Thêm Sách"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddBookModal;
