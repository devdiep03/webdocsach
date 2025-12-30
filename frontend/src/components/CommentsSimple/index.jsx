import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-hot-toast";
import { showSuccessToast, showErrorToast, TOAST_MESSAGES } from "../../utils/toastConfig";
import { useAuthStore } from "../../store";
import { 
  ChatBubbleLeftIcon, 
  PaperAirplaneIcon, 
  UserIcon,
  ClockIcon 
} from "@heroicons/react/24/outline";
import { 
  ChatBubbleBottomCenterTextIcon,
  SparklesIcon 
} from "@heroicons/react/24/solid";

const CommentsSimple = ({ bookId }) => {
  const { user } = useAuthStore();
  const [comments, setComments] = useState([]);
  const [totalComments, setTotalComments] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch comments using NEW API
  const fetchComments = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/books/comments.php?book_id=${bookId}`,
        {
          method: 'GET',
          credentials: 'include', // Include session cookies
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      const data = await response.json();

      if (data.success) {
        setComments(data.data.comments || []);
        setTotalComments(data.data.total_comments || 0);
      } else {
        toast.error("Không thể tải bình luận");
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
      toast.error("Lỗi khi tải bình luận");
    } finally {
      setIsLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    if (bookId) {
      fetchComments();
    }
  }, [bookId, fetchComments]);

  // Submit new comment using NEW API
  const handleSubmitComment = async (e) => {
    e.preventDefault();

    const text = newComment.trim();
    if (!text) {
      showErrorToast("Vui lòng nhập nội dung bình luận");
      return;
    }

    if (text.length < 3) {
      showErrorToast("Bình luận phải có ít nhất 3 ký tự");
      return;
    }

    // Check if user is logged in
    if (!user || !user.id) {
      showErrorToast("Vui lòng đăng nhập để bình luận");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/books/comments.php",
        {
          method: "POST",
          credentials: 'include', // Include session cookies for authentication
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            book_id: bookId,
            comment_text: text,
            user_id: user.id, // Send current user ID
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccessToast("Bình luận đã được gửi! Hiển thị ngay và chờ admin duyệt.");
        setNewComment("");
        
        // Refresh comments to show new comment immediately
        await fetchComments();

        // Trigger notification refresh
        window.dispatchEvent(
          new CustomEvent("refreshNotifications", {
            detail: { immediate: true },
          })
        );
      } else {
        showErrorToast(data.message || "Không thể gửi bình luận");
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      showErrorToast("Lỗi kết nối khi gửi bình luận");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    
    const day = date.getDate();
    const month = date.toLocaleDateString('vi-VN', { month: 'long' });
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    return `${hours}:${minutes} ${day} ${month}, ${year}`;
  };

  if (isLoading) {
    return (
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-300 rounded w-1/4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex space-x-4">
                <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-300 rounded w-1/4"></div>
                  <div className="h-4 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-8 mt-8">
      {/* Comment Form */}
      <div className="mb-8">
        <h4 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center mr-3">
            <ChatBubbleLeftIcon className="h-5 w-5 text-white" />
          </div>
          Chia sẻ suy nghĩ của bạn
        </h4>
        
        <form onSubmit={handleSubmitComment} className="space-y-4">
          <div className="relative">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Viết bình luận của bạn về cuốn sách này... Bạn thích điều gì nhất? Có điều gì đặc biệt không?"
              className="w-full px-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 resize-none min-h-[120px] text-gray-700 placeholder-gray-400"
              rows="4"
              required
            />
            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
              {newComment.length}/500
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 flex items-center">
              <SparklesIcon className="h-4 w-4 mr-2 text-emerald-500" />
              Bình luận sẽ hiển thị ngay và chờ admin duyệt
            </p>
            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-8 py-3 rounded-xl hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold inline-flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <PaperAirplaneIcon className="h-5 w-5" />
                  <span>Gửi bình luận</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Comments Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-900 flex items-center">
          <ChatBubbleBottomCenterTextIcon className="h-8 w-8 text-emerald-600 mr-3" />
          Bình luận ({totalComments})
        </h3>
      </div>

      {/* Comments List */}
      <div className="space-y-6">
        {comments.length > 0 ? (
          comments.map((comment, index) => (
            <div
              key={comment.id}
              className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
              style={{ 
                animationDelay: `${index * 0.1}s`,
                animation: 'slideInUp 0.6s ease-out forwards'
              }}
            >
              <div className="flex items-start space-x-4">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-lg">
                      {comment.full_name?.charAt(0) ||
                        comment.username?.charAt(0) ||
                        "A"}
                    </span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse"></div>
                </div>
                
                {/* Comment Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg flex items-center">
                        {comment.full_name || comment.username || "Độc giả ẩn danh"}
                        <span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          comment.role === 'admin' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {comment.role === 'admin' ? 'Quản trị viên' : 'Độc giả'}
                        </span>
                        {/* NEW LOGIC: Show status only for pending comments */}
                        {comment.status === 'pending' && (
                          <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Chờ duyệt
                          </span>
                        )}
                      </h5>
                      <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                        <ClockIcon className="h-4 w-4" />
                        <span>{formatDate(comment.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`bg-gradient-to-r rounded-xl p-4 border-l-4 ${
                    comment.status === 'pending' 
                      ? 'from-yellow-50 to-orange-50 border-yellow-400' 
                      : 'from-gray-50 to-emerald-50 border-emerald-400'
                  }`}>
                    <p className={`leading-relaxed ${
                      comment.status === 'pending' ? 'text-gray-600' : 'text-gray-700'
                    }`}>
                      "{comment.comment_text}"
                      {comment.status === 'pending' && (
                        <span className="block mt-2 text-sm text-yellow-600 font-medium">
                          💭 Bình luận đang chờ admin duyệt
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <ChatBubbleLeftIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h4 className="text-xl font-semibold text-gray-600 mb-2">Chưa có bình luận nào</h4>
            <p className="text-gray-500">
              Hãy là người đầu tiên chia sẻ suy nghĩ về cuốn sách này!
            </p>
          </div>
        )}
      </div>

      {/* Add custom animations */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        `}} />
    </div>
  );
};

export default CommentsSimple;