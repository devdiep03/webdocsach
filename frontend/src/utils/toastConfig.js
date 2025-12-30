import { toast } from "react-hot-toast";

// Custom toast configurations
export const toastConfig = {
  success: {
    duration: 4000,
    position: 'top-center',
    style: {
      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      color: '#fff',
      fontSize: '14px',
      fontWeight: '500',
      padding: '16px 20px',
      borderRadius: '12px',
      boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
      border: 'none',
      maxWidth: '400px',
    },
    iconTheme: {
      primary: '#fff',
      secondary: '#10b981',
    },
  },
  error: {
    duration: 5000,
    position: 'top-center',
    style: {
      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      color: '#fff',
      fontSize: '14px',
      fontWeight: '500',
      padding: '16px 20px',
      borderRadius: '12px',
      boxShadow: '0 10px 25px rgba(239, 68, 68, 0.3)',
      border: 'none',
      maxWidth: '400px',
    },
    iconTheme: {
      primary: '#fff',
      secondary: '#ef4444',
    },
  },
  loading: {
    duration: Infinity,
    position: 'top-center',
    style: {
      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      color: '#fff',
      fontSize: '14px',
      fontWeight: '500',
      padding: '16px 20px',
      borderRadius: '12px',
      boxShadow: '0 10px 25px rgba(59, 130, 246, 0.3)',
      border: 'none',
      maxWidth: '400px',
    },
    iconTheme: {
      primary: '#fff',
      secondary: '#3b82f6',
    },
  }
};

// Custom toast functions
export const showSuccessToast = (message) => {
  return toast.success(message, toastConfig.success);
};

export const showErrorToast = (message) => {
  return toast.error(message, toastConfig.error);
};

export const showLoadingToast = (message) => {
  return toast.loading(message, toastConfig.loading);
};

// Predefined messages
export const TOAST_MESSAGES = {
  COMMENT: {
    SUCCESS: "✅ Bình luận của bạn đã được đăng thành công!",
    ERROR: "❌ Có lỗi xảy ra khi đăng bình luận. Vui lòng thử lại!",
    NETWORK_ERROR: "🔌 Mất kết nối! Vui lòng kiểm tra mạng và thử lại.",
    LOADING: "📝 Đang đăng bình luận...",
    VALIDATION_ERROR: "⚠️ Bình luận phải có ít nhất 1 từ",
  },
  REVIEW: {
    SUCCESS: "⭐ Cảm ơn bạn đã đánh giá! Review của bạn đã được lưu thành công.",
    ERROR: "❌ Có lỗi xảy ra khi gửi đánh giá. Vui lòng thử lại!",
    NETWORK_ERROR: "🔌 Mất kết nối! Vui lòng kiểm tra mạng và thử lại.",
    LOADING: "⭐ Đang gửi đánh giá...",
    RATING_ERROR: "⚠️ Vui lòng chọn số sao",
    TEXT_ERROR: "⚠️ Đánh giá phải có ít nhất 1 từ",
  },
  GENERAL: {
    LOADING: "⏳ Đang xử lý...",
    SUCCESS: "✅ Thành công!",
    ERROR: "❌ Có lỗi xảy ra!",
    NETWORK_ERROR: "🔌 Lỗi kết nối mạng!",
  }
};