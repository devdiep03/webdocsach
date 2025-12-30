import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { showSuccessToast, showErrorToast, TOAST_MESSAGES } from "../../utils/toastConfig";
import { StarIcon, PencilSquareIcon, UserIcon, CalendarDaysIcon } from "@heroicons/react/24/outline";
import { StarIcon as StarIconSolid, ChatBubbleBottomCenterTextIcon } from "@heroicons/react/24/solid";

const ReviewsSimple = ({ bookId }) => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total_reviews: 0, average_rating: 0 });
  const [distribution, setDistribution] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [formData, setFormData] = useState({ rating: 0, review_text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch reviews
  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/books/reviews.php?book_id=${bookId}`
      );
      const data = await response.json();

      if (data.success) {
        setReviews(data.data.reviews || []);
        // Create stats from reviews data
        const totalReviews = data.data.reviews?.length || 0;
        const avgRating = totalReviews > 0 
          ? data.data.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews 
          : 0;
        
        setStats({ total_reviews: totalReviews, average_rating: avgRating });
        
        // Create distribution
        const dist = [1, 2, 3, 4, 5].map(rating => ({
          rating,
          count: data.data.reviews?.filter(r => r.rating === rating).length || 0
        }));
        setDistribution(dist);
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

  // Submit review
  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (formData.rating === 0) {
      showErrorToast(TOAST_MESSAGES.REVIEW.RATING_ERROR);
      return;
    }

    if (formData.review_text) {
      const wordCount = formData.review_text
        .trim()
        .split(/\s+/)
        .filter((word) => word.length > 0).length;
      if (wordCount < 1) {
        showErrorToast(TOAST_MESSAGES.REVIEW.TEXT_ERROR);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const submitFormData = new FormData();
      submitFormData.append('action', 'submit_review');
      submitFormData.append('book_id', bookId);
      // Development mode: use default user_id = 1 on localhost
      const userId = window.location.hostname === 'localhost' ? '1' : '4';
      submitFormData.append('user_id', userId);
      submitFormData.append('rating', formData.rating);
      submitFormData.append('review_text', formData.review_text);
      
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/reviews/moderation.php",
        {
          method: "POST",
          body: submitFormData,
        }
      );

      const data = await response.json();
      if (data.success) {
        // Show moderation message instead of generic success
        showSuccessToast("Đánh giá đã được gửi thành công! Vui lòng chờ admin duyệt để hiển thị công khai.");
        setFormData({ rating: 0, review_text: "" });
        setShowReviewForm(false);
        // Don't refresh reviews immediately since it's pending
        // await fetchReviews();

        // Trigger notification refresh
        window.dispatchEvent(
          new CustomEvent("userReview", {
            detail: {
              type: "review",
              bookId,
              rating: formData.rating,
              review_text: formData.review_text,
            },
          })
        );

        // Create moderation notification for the user
        try {
          await fetch("http://localhost/webdocsach/backend/api/notifications/create.php", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: window.location.hostname === 'localhost' ? 1 : 4, // Development fallback
              type: "review",
              title: "Đánh giá đã được gửi",
              message: `Bạn đã gửi đánh giá ${formData.rating} sao thành công. Vui lòng chờ admin duyệt để hiển thị công khai.`,
              related_type: "system",
              related_id: data.data?.review_id || null,
            }),
          });
          
          // Create notification for admin
          await fetch("http://localhost/webdocsach/backend/api/notifications/create.php", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: 1, // Admin user ID
              type: "review",
              title: "Đánh giá mới cần duyệt",
              message: `Người dùng Hồng Diệp vừa gửi đánh giá ${formData.rating} sao. Vui lòng kiểm duyệt.`,
              related_type: "system",
              related_id: data.data?.review_id || null,
            }),
          });
        } catch (error) {
          console.log("Could not create notification:", error);
        }

        // Trigger immediate notification update
        window.dispatchEvent(
          new CustomEvent("refreshNotifications", {
            detail: { immediate: true },
          })
        );
      } else {
        showErrorToast(data.message || TOAST_MESSAGES.REVIEW.ERROR);
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      showErrorToast(TOAST_MESSAGES.REVIEW.NETWORK_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render stars with enhanced styling
  const renderStars = (rating, interactive = false, onStarClick = null) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => interactive && onStarClick && onStarClick(star)}
            className={`${
              interactive 
                ? "cursor-pointer hover:scale-125 transform transition-all duration-200 hover:drop-shadow-lg" 
                : ""
            } transition-transform`}
            disabled={!interactive}
          >
            {star <= rating ? (
              <StarIconSolid className={`h-6 w-6 ${interactive ? 'text-yellow-400 hover:text-yellow-500' : 'text-yellow-400'} drop-shadow-sm`} />
            ) : (
              <StarIcon className={`h-6 w-6 ${interactive ? 'text-gray-300 hover:text-yellow-300' : 'text-gray-300'}`} />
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
      <div className="mt-12">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
          <div className="flex justify-center py-12">
            <div className="relative">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200"></div>
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent absolute top-0 left-0"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-12">
      {/* Header Section */}
      <div className="overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                <ChatBubbleBottomCenterTextIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">
                  Đánh giá & Nhận xét
                </h3>
                <p className="text-blue-100">
                  {stats.total_reviews} đánh giá từ độc giả
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-xl hover:bg-white/30 transition-all duration-300 inline-flex items-center space-x-2 border border-white/30 hover:border-white/50"
            >
              <PencilSquareIcon className="h-5 w-5" />
              <span className="font-semibold">
                {showReviewForm ? "Hủy bỏ" : "Viết đánh giá"}
              </span>
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        {stats.total_reviews > 0 && (
          <div className="p-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:space-x-8 space-y-6 lg:space-y-0">
              {/* Average Rating */}
              <div className="text-center lg:text-left">
                <div className="inline-flex items-center space-x-4 p-6 rounded-2xl">
                  <div className="text-center">
                    <div className="text-4xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
                      {stats.average_rating}
                    </div>
                    <div className="flex justify-center mb-2">
                      {renderStars(Math.round(stats.average_rating))}
                    </div>
                    <div className="text-sm text-gray-600 font-medium">
                      Trung bình từ {stats.total_reviews} đánh giá
                    </div>
                  </div>
                </div>
              </div>

              {/* Distribution */}
              <div className="flex-1">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">Phân bố đánh giá</h4>
                  <div className="space-y-3">
                    {distribution.map((item) => (
                      <div key={item.rating} className="flex items-center space-x-3">
                        <div className="flex items-center space-x-1 w-12">
                          <span className="text-sm font-medium text-gray-700">{item.rating}</span>
                          <StarIconSolid className="h-4 w-4 text-yellow-400" />
                        </div>
                        <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 transition-all duration-500 ease-out"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 font-medium w-8 text-right">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Review Form */}
        {showReviewForm && (
          <div className="p-8">
            <div className="p-6">
              <h4 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
                  <PencilSquareIcon className="h-5 w-5 text-white" />
                </div>
                Chia sẻ đánh giá của bạn
              </h4>
              
              <form onSubmit={handleSubmitReview} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Đánh giá của bạn *
                  </label>
                  <div className="flex items-center space-x-2">
                    {renderStars(formData.rating, true, (rating) =>
                      setFormData({ ...formData, rating })
                    )}
                    {formData.rating > 0 && (
                      <span className="ml-4 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                        {formData.rating === 1 ? "Rất tệ" :
                         formData.rating === 2 ? "Tệ" :
                         formData.rating === 3 ? "Bình thường" :
                         formData.rating === 4 ? "Tốt" : "Xuất sắc"}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Nhận xét chi tiết (tùy chọn)
                  </label>
                  <textarea
                    value={formData.review_text}
                    onChange={(e) =>
                      setFormData({ ...formData, review_text: e.target.value })
                    }
                    placeholder="Chia sẻ suy nghĩ của bạn về cuốn sách này... Nội dung hay? Phong cách viết? Độ hữu ích?"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                    rows="4"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    💡 Nhận xét chi tiết sẽ giúp ích cho những độc giả khác
                  </p>
                </div>

                <div className="flex space-x-3">
                  <button
                    type="submit"
                    disabled={isSubmitting || formData.rating === 0}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold inline-flex items-center space-x-2 shadow-lg hover:shadow-xl"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>Đang gửi...</span>
                      </>
                    ) : (
                      <>
                        <ChatBubbleBottomCenterTextIcon className="h-5 w-5" />
                        <span>Gửi đánh giá</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="bg-gray-100 text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-200 transition-all duration-300 font-semibold"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Reviews List */}
      <div className="mt-8 space-y-6">
        {reviews.length > 0 ? (
          reviews.map((review, index) => (
            <div
              key={review.id}
              className="rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-start space-x-4">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-lg">
                      {review.full_name?.charAt(0) ||
                        review.username?.charAt(0) ||
                        "A"}
                    </span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white"></div>
                </div>
                
                {/* Review Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">
                        {review.full_name || review.username || "Độc giả ẩn danh"}
                      </h5>
                      <div className="flex items-center space-x-3 mt-1">
                        <div className="flex items-center space-x-1">
                          {renderStars(review.rating)}
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <CalendarDaysIcon className="h-4 w-4" />
                          <span>{formatDate(review.created_at)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Đã xác thực
                      </span>
                    </div>
                  </div>
                  
                  {review.review_text && (
                    <div className="bg-gray-50 rounded-xl p-4 border-l-4 border-blue-400">
                      <p className="text-gray-700 leading-relaxed">
                        "{review.review_text}"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl shadow-lg p-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                <ChatBubbleBottomCenterTextIcon className="h-10 w-10 text-gray-400" />
              </div>
              <h4 className="text-xl font-semibold text-gray-900 mb-2">
                Chưa có đánh giá nào
              </h4>
              <p className="text-gray-600 mb-4">
                Hãy là người đầu tiên chia sẻ suy nghĩ về cuốn sách này!
              </p>
              <button
                onClick={() => setShowReviewForm(true)}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 font-semibold inline-flex items-center space-x-2 shadow-lg hover:shadow-xl"
              >
                <PencilSquareIcon className="h-5 w-5" />
                <span>Viết đánh giá đầu tiên</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsSimple;
