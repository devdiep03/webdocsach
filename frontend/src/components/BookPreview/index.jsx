import React, { useState, useEffect } from 'react';
import {
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  BookOpenIcon,
  EyeIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';
import { useReadingStore } from '../../store';
import './BookPreview.css';

const BookPreview = ({ book, isOpen, onClose, onStartReading }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [previewContent, setPreviewContent] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  
  // Get reading progress from store
  const { readingProgress } = useReadingStore();
  
  // Check if book has reading progress
  const hasProgress = readingProgress[book?.id] && 
                      parseInt(readingProgress[book.id].current_page, 10) > 0;

  useEffect(() => {
    if (isOpen && book?.id) {
      fetchPreviewContent();
    }
  }, [isOpen, book?.id]);

  const fetchPreviewContent = async () => {
    if (!book || !book.id) {
      console.error('Book or book ID is missing:', book);
      setPreviewContent([]);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      console.log('Fetching preview for book ID:', book.id);
      const url = `http://localhost/webdocsach/backend/api/books/preview.php?book_id=${book.id}`;
      console.log('Request URL:', url);
      
      const response = await fetch(url);
      
      // Check if response is ok and has content
      if (!response.ok) {
        console.error(`HTTP error! status: ${response.status}, statusText: ${response.statusText}`);
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const responseText = await response.text();
      console.log('Raw response length:', responseText.length);
      console.log('Raw response (first 200 chars):', responseText.substring(0, 200));
      
      if (!responseText || responseText.trim() === '') {
        console.error('Empty or whitespace-only response received');
        throw new Error('Empty response received');
      }
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Failed to parse JSON response. Full response:', responseText);
        console.error('Parse error:', parseError);
        throw new Error('Invalid JSON response');
      }
      
      if (data.success) {
        setPreviewContent(data.preview_pages || []);
        setTotalPages(data.total_pages || 0);
        setCurrentPage(1);
        console.log('Preview loaded successfully:', data.total_pages, 'pages');
      } else {
        console.error('API Error:', data.error || data.message);
        setPreviewContent([]);
        setTotalPages(0);
      }
    } catch (error) {
      console.error('Error fetching preview:', error);
      setPreviewContent([]);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleStartReading = () => {
    onStartReading && onStartReading(book);
    onClose();
  };

  if (!isOpen || !book) return null;

  const currentContent = previewContent.find(p => p.page === currentPage);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 book-preview-modal">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden book-preview-content">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20"></div>
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-3 group-hover:scale-110 transition-transform duration-300">
                <EyeIcon className="h-8 w-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{book.title}</h2>
                <p className="text-blue-100 text-lg">Tác giả: {book.author}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-2 transition-all duration-300 hover:scale-110 hover:rotate-90"
            >
              <XMarkIcon className="h-6 w-6 text-white" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex flex-col h-[calc(90vh-200px)]">
          {/* Page Content */}
          <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
            <div className="max-w-3xl mx-auto">
              {/* Page indicator */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                  <BookOpenIcon className="h-4 w-4" />
                  <span>Trang {currentPage} / {totalPages}</span>
                </div>
                <div className="text-sm text-purple-700 font-semibold bg-purple-100 px-4 py-2 rounded-full border border-purple-200">
                  📖 Preview
                </div>
              </div>

              {/* Content */}
              <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">Đang tải nội dung preview...</p>
                    </div>
                  </div>
                ) : totalPages === 0 ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <BookOpenIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Chưa có nội dung preview cho sách này</p>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="preview-content prose prose-lg max-w-none animate-fade-in"
                    dangerouslySetInnerHTML={{ 
                      __html: currentContent?.content || '<p>Đang tải nội dung...</p>' 
                    }}
                    key={currentPage}
                    style={{
                      color: '#111827',
                      lineHeight: '1.8',
                      fontSize: '16px'
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Navigation Controls */}
          {totalPages > 0 && (
            <div className="border-t bg-gradient-to-r from-gray-50 to-blue-50 p-6">
              <div className="flex items-center justify-between max-w-3xl mx-auto">
                {/* Previous Button */}
                <button
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  className="preview-nav-button flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-md disabled:hover:transform-none"
                >
                  <ChevronLeftIcon className="h-5 w-5" />
                  <span>Trang trước</span>
                </button>

                {/* Page indicators */}
                <div className="flex items-center gap-3">
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`page-indicator w-3 h-3 rounded-full transition-all duration-300 ${
                        currentPage === i + 1
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 scale-125 shadow-lg'
                          : 'bg-gray-300 hover:bg-gray-400 hover:scale-110'
                      }`}
                    />
                  ))}
                </div>

                {/* Next Button / Start Reading */}
                {currentPage < totalPages ? (
                  <button
                    onClick={nextPage}
                    className="preview-nav-button flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 hover:shadow-lg"
                  >
                    <span>Trang sau</span>
                    <ChevronRightIcon className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    onClick={handleStartReading}
                    className="preview-nav-button flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all duration-300 hover:shadow-lg font-semibold animate-pulse"
                  >
                    <span>{hasProgress ? '🚀 Tiếp tục đọc' : '🚀 Bắt đầu đọc'}</span>
                    <ArrowRightIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookPreview;