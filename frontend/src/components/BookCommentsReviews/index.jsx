import React, { useState, useEffect } from 'react';
import {
  StarIcon,
  ChatBubbleOvalLeftIcon,
  UserCircleIcon,
  HeartIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import { commentsAPI, reviewsAPI } from '../../services/api';

const BookCommentsReviews = ({ bookId }) => {
  const [activeTab, setActiveTab] = useState('reviews');
  const [comments, setComments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (bookId) {
      fetchData();
    }
  }, [bookId, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (activeTab === 'comments') {
        const response = await commentsAPI.getByBookId(bookId);
        if (response.success) {
          setComments(response.data.comments || []);
        } else {
          setError('Không thể tải bình luận');
        }
      } else {
        const response = await reviewsAPI.getByBookId(bookId);
        if (response.success) {
          setReviews(response.data.reviews || []);
        } else {
          setError('Không thể tải đánh giá');
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(activeTab === 'comments' ? 'Lỗi khi tải bình luận' : 'Lỗi khi tải đánh giá');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          star <= rating ? (
            <StarSolidIcon key={star} className="h-4 w-4 text-yellow-400" />
          ) : (
            <StarIcon key={star} className="h-4 w-4 text-gray-300" />
          )
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('reviews')}
          className={`flex items-center gap-2 px-6 py-3 font-medium rounded-t-lg transition-all duration-300 ${
            activeTab === 'reviews'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
          }`}
        >
          <StarIcon className="h-5 w-5" />
          Đánh giá ({reviews.length})
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          className={`flex items-center gap-2 px-6 py-3 font-medium rounded-t-lg transition-all duration-300 ${
            activeTab === 'comments'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
          }`}
        >
          <ChatBubbleOvalLeftIcon className="h-5 w-5" />
          Bình luận ({comments.length})
        </button>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Đang tải...</span>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-600 font-medium">{error}</p>
            </div>
            <button
              onClick={fetchData}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-300"
            >
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {/* Reviews Tab */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                {reviews.length === 0 ? (
                  <div className="text-center py-12">
                    <StarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 text-lg mb-2">Chưa có đánh giá nào</p>
                    <p className="text-gray-500">Hãy là người đầu tiên đánh giá cuốn sách này!</p>
                  </div>
                ) : (
                  reviews.map((review) => (
                    <div key={review.id} className="bg-gray-50 rounded-xl p-6 hover:bg-gray-100 transition-colors duration-300">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0">
                          <UserCircleIcon className="h-12 w-12 text-gray-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {review.full_name || review.username}
                              </h4>
                              <div className="flex items-center gap-2 mt-1">
                                {renderStars(review.rating)}
                                <span className="text-sm text-gray-600">
                                  {review.rating}/5 sao
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <CalendarIcon className="h-4 w-4" />
                              {formatDate(review.created_at)}
                            </div>
                          </div>
                          <p className="text-gray-700 leading-relaxed">
                            {review.review_text}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Comments Tab */}
            {activeTab === 'comments' && (
              <div className="space-y-4">
                {comments.length === 0 ? (
                  <div className="text-center py-12">
                    <ChatBubbleOvalLeftIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 text-lg mb-2">Chưa có bình luận nào</p>
                    <p className="text-gray-500">Hãy để lại bình luận đầu tiên!</p>
                  </div>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="bg-gray-50 rounded-xl p-5 hover:bg-gray-100 transition-colors duration-300">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <UserCircleIcon className="h-10 w-10 text-gray-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-gray-900 text-sm">
                              {comment.full_name || comment.username}
                            </h4>
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <CalendarIcon className="h-3 w-3" />
                              {formatDate(comment.created_at)}
                            </span>
                          </div>
                          <p className="text-gray-700 leading-relaxed text-sm">
                            {comment.comment_text}
                          </p>
                          
                          {/* Reply comments */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {comment.replies.map((reply) => (
                                <div key={reply.id} className="bg-white rounded-lg p-3 border border-gray-200">
                                  <div className="flex items-start gap-2">
                                    <UserCircleIcon className="h-8 w-8 text-gray-400" />
                                    <div className="flex-1">
                                      <div className="flex items-center justify-between mb-1">
                                        <h5 className="font-medium text-gray-900 text-xs">
                                          {reply.full_name || reply.username}
                                        </h5>
                                        <span className="text-xs text-gray-500">
                                          {formatDate(reply.created_at)}
                                        </span>
                                      </div>
                                      <p className="text-gray-600 text-xs leading-relaxed">
                                        {reply.comment_text}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BookCommentsReviews;