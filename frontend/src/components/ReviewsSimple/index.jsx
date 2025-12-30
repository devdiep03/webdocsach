import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { showSuccessToast, showErrorToast, TOAST_MESSAGES } from "../../utils/toastConfig";
import { StarIcon } from "@heroicons/react/24/outline";
import { StarIcon as StarIconSolid } from "@heroicons/react/24/solid";
import { useAuthStore, useNotificationsStore } from "../../store";

const ReviewsSimple = ({ bookId }) => {
  const { user, isAuthenticated } = useAuthStore();
  const { createOptimisticNotification } = useNotificationsStore();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total_reviews: 0, average_rating: 0 });
  const [distribution, setDistribution] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [formData, setFormData] = useState({ rating: 0 }); // Bỏ review_text
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch reviews
  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      // Build URL with user_id if user is authenticated
      let url = `http://localhost/webdocsach/backend/api/reviews/simple.php?book_id=${bookId}`;
      if (user?.id) {
        url += `&user_id=${user.id}`;
      }
      // Add timestamp to bypass cache
      url += `&_t=${Date.now()}`;
      
      console.log('🔄 Fetching reviews from:', url);
      
      const response = await fetch(url, {
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      const data = await response.json();
      
      console.log('📊 Reviews response:', data);
      console.log('📝 Reviews array:', data.data?.reviews);
      console.log('📊 Stats:', data.data?.stats);
      console.log('👤 User review:', data.data?.user_review);
      
      // Save to window for debugging
      window.lastReviewsData = data.data;

      if (data.success) {
        setReviews(data.data.reviews);
        setStats(data.data.stats);
        setDistribution(data.data.distribution);
      } else {
        toast.error("Không thể tải đánh giá");
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
      toast.error("Lỗi khi tải đánh giá");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (bookId) {
      fetchReviews();
    }
  }, [bookId]);

  // Listen for profile updates to refresh reviews
  useEffect(() => {
    const handleProfileUpdate = () => {
      console.log('👤 Profile updated, refreshing reviews...');
      fetchReviews();
    };
    
    const handleDataRefresh = () => {
      console.log('🔄 Data refresh requested, reloading reviews...');
      fetchReviews();
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    window.addEventListener('refreshUserData', handleDataRefresh);

    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdate);
      window.removeEventListener('refreshUserData', handleDataRefresh);
    };
  }, [bookId]);

  // Submit review - CHỈ CẦN RATING
  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!isAuthenticated || !user?.id) {
      showErrorToast("Vui lòng đăng nhập để đánh giá!");
      return;
    }

    if (formData.rating === 0) {
      showErrorToast("Vui lòng chọn số sao đánh giá!");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/reviews/simple.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            book_id: bookId,
            user_id: user.id, // Lấy từ auth store
            rating: formData.rating,
            // Bỏ review_text
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccessToast(`Đánh giá ${formData.rating} sao đã được gửi thành công!`);
        setFormData({ rating: 0 }); // Reset form
        setShowReviewForm(false);
        // Refresh reviews to show new rating immediately
        await fetchReviews();

        // � OPTIMISTIC UPDATE - Thêm notification ngay lập tức
        createOptimisticNotification(
          user.id,
          'review',
          'Đánh giá mới',
          `Bạn đã đánh giá ${formData.rating} sao cho cuốn sách này`,
          {
            related_type: 'review',
            related_id: data.data?.id || null,
            book_id: bookId
          }
        );

        // �🔔 TRIGGER NOTIFICATION REFRESH NGAY LẬP TỨC
        console.log('🚀 Triggering notification refresh after review submission');
        
        // Dispatch event để Notifications component biết cần refresh
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('refreshNotifications', { 
            detail: { immediate: true, action: 'review_submitted' } 
          }));
        }, 100); // Delay rất nhỏ
        
        // Trigger thêm lần nữa sau 1 giây để đảm bảo
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('refreshNotifications', { 
            detail: { immediate: true, action: 'review_submitted_delayed' } 
          }));
        }, 1000);

        // Create notification for the review (vẫn gọi API để đảm bảo)
        try {
          await fetch("http://localhost/webdocsach/backend/api/notifications/create.php", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: user.id, // Lấy từ auth store
              type: "review", 
              title: "Đánh giá mới",
              message: `Bạn đã đánh giá ${formData.rating} sao cho cuốn sách này`,
              related_type: "review",
              related_id: data.data?.id || null,
            }),
          });
          
          // Trigger refresh sau khi tạo notification thành công
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('refreshNotifications', { 
              detail: { immediate: true, action: 'notification_created' } 
            }));
          }, 500);
          
        } catch (error) {
          console.log("Could not create notification:", error);
        }
      } else {
        showErrorToast(data.message || "Không thể gửi đánh giá");
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      showErrorToast("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render stars
  const renderStars = (rating, interactive = false, onStarClick = null) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => interactive && onStarClick && onStarClick(star)}
            className={`${
              interactive ? "cursor-pointer hover:scale-110" : ""
            } transition-transform`}
            disabled={!interactive}
          >
            {star <= rating ? (
              <StarIconSolid className="h-5 w-5 text-yellow-400" />
            ) : (
              <StarIcon className="h-5 w-5 text-gray-300" />
            )}
          </button>
        ))}
      </div>
    );
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffDays === 0) return "Hôm nay";
    if (diffDays === 1) return "Hôm qua";
    if (diffDays < 7) return `${diffDays} ngày trước`;

    return date.toLocaleDateString("vi-VN");
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">
          Đánh giá cuốn sách ({stats.total_reviews})
        </h3>
        {isAuthenticated && user ? (
          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <StarIcon className="h-4 w-4" />
            <span>{showReviewForm ? "Hủy" : "Đánh giá"}</span>
          </button>
        ) : (
          <p className="text-gray-500 text-sm">Đăng nhập để đánh giá</p>
        )}
      </div>

      {/* Review Form - CHỈ RATING */}
      {showReviewForm && (
        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
          <form onSubmit={handleSubmitReview}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Đánh giá cuốn sách này *
              </label>
              <div className="flex items-center space-x-2">
                {renderStars(formData.rating, true, (rating) =>
                  setFormData({ ...formData, rating })
                )}
                {formData.rating > 0 && (
                  <span className="ml-3 text-lg font-medium text-gray-700">
                    {formData.rating}/5 sao
                  </span>
                )}
              </div>
              {formData.rating > 0 && (
                <p className="text-sm text-gray-600 mt-2">
                  {formData.rating === 1 ? "😞 Rất tệ" :
                   formData.rating === 2 ? "😐 Tệ" :
                   formData.rating === 3 ? "😊 Bình thường" :
                   formData.rating === 4 ? "😍 Tốt" : "🤩 Xuất sắc"}
                </p>
              )}
            </div>

            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={isSubmitting || formData.rating === 0}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isSubmitting ? "Đang gửi..." : "Gửi đánh giá"}
              </button>
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats Overview */}
      {stats.total_reviews > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900">
                {stats.average_rating}
              </div>
              <div className="flex justify-center mb-1">
                {renderStars(Math.round(stats.average_rating))}
              </div>
              <div className="text-sm text-gray-500">
                {stats.total_reviews} đánh giá
              </div>
            </div>
          </div>

          {/* Distribution */}
          <div className="space-y-2">
            {distribution.map((item) => (
              <div key={item.rating} className="flex items-center space-x-2">
                <span className="text-sm w-2">{item.rating}</span>
                <StarIconSolid className="h-4 w-4 text-yellow-400" />
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-400 transition-all duration-300"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
                <span className="text-sm text-gray-500 w-12">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div>
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <div
              key={review.id}
              className="bg-white rounded-lg shadow-sm border p-4 mb-4"
            >
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-semibold">
                    {review.full_name?.charAt(0) ||
                      review.username?.charAt(0) ||
                      "A"}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-medium text-gray-900">
                        {review.full_name || review.username || "Ẩn danh"}
                      </span>
                      <div className="flex items-center space-x-2 mt-1">
                        {renderStars(review.rating)}
                        <span className="text-sm text-gray-500">
                          {formatDate(review.updated_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* BỎ phần hiển thị review_text vì chỉ có rating */}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <StarIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">Chưa có đánh giá nào.</p>
            <p className="text-sm text-gray-500 mt-2">
              Hãy là người đầu tiên đánh giá cuốn sách này!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsSimple;
