// components/BookmarkManager.jsx - Quản lý bookmark với modal và CRUD
import React, { useState, useEffect } from 'react';
import { 
  BookmarkIcon,
  XMarkIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  StarIcon,
  MapPinIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { 
  BookmarkIcon as BookmarkSolid,
  StarIcon as StarSolid
} from '@heroicons/react/24/solid';

const BookmarkManager = ({ 
  isOpen, 
  onClose, 
  book, 
  userId,
  onBookmarkCreated = () => {} 
}) => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState(null);
  const [formData, setFormData] = useState({
    bookmark_name: '',
    page_number: '',
    chapter_title: '',
    bookmark_note: '',
    bookmark_color: '#ffeb3b',
    is_important: 0
  });

  const colorOptions = [
    { value: '#ffeb3b', name: 'Vàng', class: 'bg-yellow-400' },
    { value: '#4caf50', name: 'Xanh lá', class: 'bg-green-500' },
    { value: '#2196f3', name: 'Xanh dương', class: 'bg-blue-500' },
    { value: '#ff9800', name: 'Cam', class: 'bg-orange-500' },
    { value: '#e91e63', name: 'Hồng', class: 'bg-pink-500' },
    { value: '#9c27b0', name: 'Tím', class: 'bg-purple-500' }
  ];

  // Fetch bookmarks for this book
  const fetchBookmarks = async () => {
    if (!book?.book_id || !userId) return;
    
    setLoading(true);
    try {
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/library/manage-bookmarks.php?user_id=${userId}&book_id=${book.book_id}`
      );
      const result = await response.json();
      
      if (result.success) {
        setBookmarks(result.data);
      } else {
        console.error('Failed to fetch bookmarks:', result.message);
      }
    } catch (error) {
      console.error('Error fetching bookmarks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create or update bookmark
  const saveBookmark = async (e) => {
    e.preventDefault();
    
    const method = editingBookmark ? 'PUT' : 'POST';
    const payload = {
      user_id: userId,
      book_id: book.book_id,
      ...formData,
      page_number: formData.page_number ? parseInt(formData.page_number) : null,
      is_important: formData.is_important ? 1 : 0
    };

    if (editingBookmark) {
      payload.bookmark_id = editingBookmark.id;
    }

    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/manage-bookmarks.php', {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      
      if (result.success) {
        await fetchBookmarks();
        resetForm();
        onBookmarkCreated();
      } else {
        alert('Lỗi: ' + result.message);
      }
    } catch (error) {
      console.error('Error saving bookmark:', error);
      alert('Có lỗi xảy ra khi lưu bookmark');
    }
  };

  // Delete bookmark
  const deleteBookmark = async (bookmarkId) => {
    if (!confirm('Bạn có chắc muốn xóa bookmark này?')) return;

    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/library/manage-bookmarks.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          bookmark_id: bookmarkId
        })
      });

      const result = await response.json();
      
      if (result.success) {
        await fetchBookmarks();
        onBookmarkCreated();
      } else {
        alert('Lỗi: ' + result.message);
      }
    } catch (error) {
      console.error('Error deleting bookmark:', error);
      alert('Có lỗi xảy ra khi xóa bookmark');
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      bookmark_name: '',
      page_number: '',
      chapter_title: '',
      bookmark_note: '',
      bookmark_color: '#ffeb3b',
      is_important: 0
    });
    setEditingBookmark(null);
    setShowAddForm(false);
  };

  // Edit bookmark
  const editBookmark = (bookmark) => {
    setFormData({
      bookmark_name: bookmark.bookmark_name,
      page_number: bookmark.page_number?.toString() || '',
      chapter_title: bookmark.chapter_title || '',
      bookmark_note: bookmark.bookmark_note || '',
      bookmark_color: bookmark.bookmark_color || '#ffeb3b',
      is_important: bookmark.is_important
    });
    setEditingBookmark(bookmark);
    setShowAddForm(true);
  };

  useEffect(() => {
    if (isOpen && book) {
      fetchBookmarks();
    }
  }, [isOpen, book]);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <BookmarkSolid className="w-6 h-6 text-yellow-500 mr-3" />
            <div>
              <h2 className="font-playfair text-xl font-semibold text-gray-900">
                Đánh dấu trang
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {book?.title} - {book?.author}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="flex h-[calc(90vh-120px)]">
          {/* Bookmarks List */}
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-medium text-gray-900">
                Danh sách bookmark ({bookmarks.length})
              </h3>
              <button
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-1" />
                Thêm bookmark
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            ) : bookmarks.length === 0 ? (
              <div className="text-center py-12">
                <BookmarkIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Chưa có bookmark nào
                </h3>
                <p className="text-gray-500 mb-4">
                  Tạo bookmark để đánh dấu những đoạn quan trọng trong sách
                </p>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                >
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Tạo bookmark đầu tiên
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {bookmarks.map((bookmark) => (
                  <div
                    key={bookmark.id}
                    className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-gray-300 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <div
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: bookmark.bookmark_color }}
                          ></div>
                          <h4 className="font-medium text-gray-900">
                            {bookmark.bookmark_name}
                          </h4>
                          {bookmark.is_important && (
                            <StarSolid className="w-4 h-4 text-yellow-500 ml-2" />
                          )}
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-2">
                          {bookmark.page_number && (
                            <div className="flex items-center">
                              <DocumentTextIcon className="w-4 h-4 mr-1" />
                              <span>Trang {bookmark.page_number}</span>
                            </div>
                          )}
                          
                          {bookmark.chapter_title && (
                            <div className="flex items-center">
                              <MapPinIcon className="w-4 h-4 mr-1" />
                              <span>{bookmark.chapter_title}</span>
                            </div>
                          )}
                          
                          <span className="text-xs text-gray-500">
                            {new Date(bookmark.created_at).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                        
                        {bookmark.bookmark_note && (
                          <p className="text-sm text-gray-700 bg-white p-2 rounded border italic">
                            "{bookmark.bookmark_note}"
                          </p>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => editBookmark(bookmark)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Chỉnh sửa"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteBookmark(bookmark.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                          title="Xóa"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add/Edit Form */}
          {showAddForm && (
            <div className="w-80 bg-gray-50 border-l border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-gray-900">
                  {editingBookmark ? 'Chỉnh sửa bookmark' : 'Thêm bookmark mới'}
                </h3>
                <button
                  onClick={resetForm}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={saveBookmark} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tên bookmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.bookmark_name}
                    onChange={(e) => setFormData({...formData, bookmark_name: e.target.value})}
                    placeholder="VD: Ý tưởng hay về thói quen"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Số trang
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.page_number}
                    onChange={(e) => setFormData({...formData, page_number: e.target.value})}
                    placeholder="VD: 25"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Chương/Vị trí
                  </label>
                  <input
                    type="text"
                    value={formData.chapter_title}
                    onChange={(e) => setFormData({...formData, chapter_title: e.target.value})}
                    placeholder="VD: Chương 3: Thói quen nhỏ"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Màu đánh dấu
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {colorOptions.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => setFormData({...formData, bookmark_color: color.value})}
                        className={`w-8 h-8 rounded-full ${color.class} border-2 transition-all ${
                          formData.bookmark_color === color.value 
                            ? 'border-gray-800 scale-110' 
                            : 'border-gray-300 hover:scale-105'
                        }`}
                        title={color.name}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ghi chú
                  </label>
                  <textarea
                    value={formData.bookmark_note}
                    onChange={(e) => setFormData({...formData, bookmark_note: e.target.value})}
                    placeholder="Ghi chú về bookmark này..."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_important"
                    checked={formData.is_important}
                    onChange={(e) => setFormData({...formData, is_important: e.target.checked})}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_important" className="ml-2 text-sm text-gray-700">
                    <div className="flex items-center">
                      <StarIcon className="w-4 h-4 mr-1" />
                      Đánh dấu quan trọng
                    </div>
                  </label>
                </div>

                <div className="flex gap-2 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    {editingBookmark ? 'Cập nhật' : 'Tạo bookmark'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookmarkManager;