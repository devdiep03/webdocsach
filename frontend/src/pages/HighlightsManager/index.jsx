import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  MagnifyingGlassIcon,
  BookOpenIcon,
  CalendarIcon,
  FunnelIcon,
  XMarkIcon,
  ArrowLeftIcon,
  PencilIcon,
  TrashIcon,
  TagIcon,
  ChatBubbleLeftIcon
} from '@heroicons/react/24/outline';
import useHighlights from '../../hooks/useHighlights';
import NoteModal from '../../components/Highlight/NoteModal';
import { toast } from 'react-hot-toast';

const HIGHLIGHT_COLORS = {
  yellow: { name: 'Yellow', bg: 'bg-yellow-200', text: 'text-yellow-800', border: 'border-yellow-300' },
  blue: { name: 'Blue', bg: 'bg-blue-200', text: 'text-blue-800', border: 'border-blue-300' },
  green: { name: 'Green', bg: 'bg-green-200', text: 'text-green-800', border: 'border-green-300' },
  pink: { name: 'Pink', bg: 'bg-pink-200', text: 'text-pink-800', border: 'border-pink-300' },
  purple: { name: 'Purple', bg: 'bg-purple-200', text: 'text-purple-800', border: 'border-purple-300' },
  orange: { name: 'Orange', bg: 'bg-orange-200', text: 'text-orange-800', border: 'border-orange-300' }
};

export default function HighlightsManager() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  
  // States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColor, setSelectedColor] = useState('all');
  const [selectedChapter, setSelectedChapter] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // newest, oldest, chapter
  const [showFilters, setShowFilters] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState(null);
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);

  // Use highlights hook
  const {
    highlights,
    loading,
    updateHighlight,
    deleteHighlight,
    searchHighlights,
    getHighlightsByColor,
    getStats
  } = useHighlights(parseInt(bookId));

  // Fetch book info
  useEffect(() => {
    const fetchBookInfo = async () => {
      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/books/detail.php?id=${bookId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
          setBook(data.data.book);
        }
      } catch (error) {
        console.error('Error fetching book info:', error);
      }
    };

    const fetchChapters = async () => {
      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/books/chapters.php?book_id=${bookId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
          setChapters(data.data);
        }
      } catch (error) {
        console.error('Error fetching chapters:', error);
      }
    };

    if (bookId) {
      fetchBookInfo();
      fetchChapters();
    }
  }, [bookId]);

  // Filter and sort highlights
  const filteredHighlights = useMemo(() => {
    let filtered = highlights;

    // Search filter
    if (searchQuery.trim()) {
      filtered = searchHighlights(searchQuery);
    }

    // Color filter
    if (selectedColor !== 'all') {
      filtered = filtered.filter(h => h.color === selectedColor);
    }

    // Chapter filter
    if (selectedChapter !== 'all') {
      filtered = filtered.filter(h => h.chapter_id === parseInt(selectedChapter));
    }

    // Sort
    switch (sortBy) {
      case 'oldest':
        filtered = [...filtered].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case 'chapter':
        filtered = [...filtered].sort((a, b) => (a.chapter_id || 0) - (b.chapter_id || 0));
        break;
      case 'newest':
      default:
        filtered = [...filtered].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
    }

    return filtered;
  }, [highlights, searchQuery, selectedColor, selectedChapter, sortBy, searchHighlights]);

  // Get stats
  const stats = useMemo(() => getStats(), [getStats]);

  // Handle highlight actions
  const handleEditHighlight = (highlight) => {
    setActiveHighlight(highlight);
    setShowNoteModal(true);
  };

  const handleUpdateHighlight = async (updatedHighlight) => {
    const success = await updateHighlight(updatedHighlight.id, {
      note: updatedHighlight.note,
      color: updatedHighlight.color
    });
    
    if (success) {
      setShowNoteModal(false);
      setActiveHighlight(null);
    }
  };

  const handleDeleteHighlight = async (highlightId) => {
    const success = await deleteHighlight(highlightId);
    if (success) {
      setShowNoteModal(false);
      setActiveHighlight(null);
    }
  };

  const getChapterName = (chapterId) => {
    const chapter = chapters.find(ch => ch.id === chapterId);
    return chapter ? chapter.title : `Chapter ${chapterId}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải highlights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-white/20 sticky top-0 z-50 shadow-lg shadow-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-3 text-slate-700 hover:text-slate-900 transition-all duration-300 group"
              >
                <div className="relative p-3 rounded-2xl bg-gradient-to-r from-slate-100 to-slate-200 group-hover:from-blue-100 group-hover:to-purple-100 transition-all duration-300 shadow-lg group-hover:shadow-xl transform group-hover:scale-110">
                  <ArrowLeftIcon className="h-6 w-6 transform group-hover:-translate-x-1 transition-transform duration-300" />
                </div>
              </button>
              
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Quản lý Highlights
                </h1>
                {book && (
                  <p className="text-slate-600 mt-1">{book.title}</p>
                )}
              </div>
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <FunnelIcon className="h-5 w-5" />
              Bộ lọc
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Stats & Filters */}
          <div className="lg:col-span-1">
            {/* Statistics */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50 mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <TagIcon className="h-5 w-5 mr-2 text-blue-500" />
                Thống kê
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng highlights:</span>
                  <span className="font-bold text-blue-600">{stats.total}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Có ghi chú:</span>
                  <span className="font-bold text-green-600">{stats.withNotes}</span>
                </div>
                {Object.entries(stats.colors).map(([color, count]) => (
                  <div key={color} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded border"
                        style={{ backgroundColor: color }}
                      ></div>
                      <span className="text-gray-600 capitalize">{HIGHLIGHT_COLORS[color]?.name || color}:</span>
                    </div>
                    <span className="font-bold text-gray-800">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900">Bộ lọc</h3>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <XMarkIcon className="h-5 w-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Color Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Màu sắc</label>
                    <select
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">Tất cả màu</option>
                      {Object.entries(HIGHLIGHT_COLORS).map(([key, color]) => (
                        <option key={key} value={key}>{color.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Chapter Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Chương</label>
                    <select
                      value={selectedChapter}
                      onChange={(e) => setSelectedChapter(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">Tất cả chương</option>
                      {chapters.map((chapter) => (
                        <option key={chapter.id} value={chapter.id}>
                          {chapter.title || `Chapter ${chapter.id}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sort */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Sắp xếp</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="newest">Mới nhất</option>
                      <option value="oldest">Cũ nhất</option>
                      <option value="chapter">Theo chương</option>
                    </select>
                  </div>

                  {/* Clear Filters */}
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedColor('all');
                      setSelectedChapter('all');
                      setSortBy('newest');
                    }}
                    className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Search Bar */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50 mb-6">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm trong highlights và notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Highlights List */}
            <div className="space-y-4">
              {filteredHighlights.length === 0 ? (
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 shadow-lg border border-white/50 text-center">
                  <BookOpenIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-medium text-gray-900 mb-2">Không tìm thấy highlights</h3>
                  <p className="text-gray-500">
                    {searchQuery ? 'Thử tìm kiếm với từ khóa khác' : 'Chưa có highlights nào được tạo'}
                  </p>
                </div>
              ) : (
                filteredHighlights.map((highlight) => {
                  const colorInfo = HIGHLIGHT_COLORS[highlight.color] || HIGHLIGHT_COLORS.yellow;
                  
                  return (
                    <div key={highlight.id} className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50 hover:shadow-xl transition-all duration-300">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded ${colorInfo.bg}`}></div>
                          <div className="text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <BookOpenIcon className="h-4 w-4" />
                              <span>{getChapterName(highlight.chapter_id)}</span>
                              <CalendarIcon className="h-4 w-4 ml-2" />
                              <span>{new Date(highlight.created_at).toLocaleDateString('vi-VN')}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditHighlight(highlight)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Chỉnh sửa"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteHighlight(highlight.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Xóa"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Highlighted Text */}
                      <div className={`p-4 ${colorInfo.bg} rounded-xl border-l-4 ${colorInfo.border} mb-4`}>
                        <p className={`${colorInfo.text} font-medium leading-relaxed`}>
                          "{highlight.text || highlight.highlighted_text}"
                        </p>
                      </div>

                      {/* Note */}
                      {highlight.note && (
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                          <div className="flex items-start gap-2">
                            <ChatBubbleLeftIcon className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <h4 className="font-medium text-gray-900 mb-1">Ghi chú:</h4>
                              <p className="text-gray-700 leading-relaxed">{highlight.note}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Note Modal */}
      <NoteModal
        isOpen={showNoteModal}
        onClose={() => {
          setShowNoteModal(false);
          setActiveHighlight(null);
        }}
        highlight={activeHighlight}
        onSave={handleUpdateHighlight}
        onDelete={handleDeleteHighlight}
        readOnly={false}
      />
    </div>
  );
}