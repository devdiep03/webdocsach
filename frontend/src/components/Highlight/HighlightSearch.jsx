import React, { useState, useEffect, useMemo } from 'react';
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  CalendarIcon,
  TagIcon,
  BookOpenIcon,
  ChatBubbleLeftIcon,
  ArrowDownIcon,
  ArrowUpIcon
} from '@heroicons/react/24/outline';
import useHighlights from '../../hooks/useHighlights';

const HIGHLIGHT_COLORS = {
  yellow: { name: 'Yellow', bg: 'bg-yellow-200', text: 'text-yellow-800', border: 'border-yellow-300' },
  blue: { name: 'Blue', bg: 'bg-blue-200', text: 'text-blue-800', border: 'border-blue-300' },
  green: { name: 'Green', bg: 'bg-green-200', text: 'text-green-800', border: 'border-green-300' },
  pink: { name: 'Pink', bg: 'bg-pink-200', text: 'text-pink-800', border: 'border-pink-300' },
  purple: { name: 'Purple', bg: 'bg-purple-200', text: 'text-purple-800', border: 'border-purple-300' },
  orange: { name: 'Orange', bg: 'bg-orange-200', text: 'text-orange-800', border: 'border-orange-300' }
};

export default function HighlightSearch({ 
  bookId = null, 
  onHighlightSelect,
  showBookFilter = false,
  className = ""
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColor, setSelectedColor] = useState('all');
  const [dateRange, setDateRange] = useState('all'); // all, today, week, month
  const [sortBy, setSortBy] = useState('relevance'); // relevance, newest, oldest
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchInNotes, setSearchInNotes] = useState(true);
  const [searchInText, setSearchInText] = useState(true);

  // Use highlights hook
  const {
    highlights,
    loading,
    searchHighlights,
    getHighlightsByColor
  } = useHighlights(bookId);

  // Advanced search function
  const performAdvancedSearch = useMemo(() => {
    let filtered = highlights;

    // Text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(highlight => {
        const textMatch = searchInText && 
          (highlight.text?.toLowerCase().includes(query) || 
           highlight.highlighted_text?.toLowerCase().includes(query));
        const noteMatch = searchInNotes && 
          highlight.note?.toLowerCase().includes(query);
        
        return textMatch || noteMatch;
      });
    }

    // Color filter
    if (selectedColor !== 'all') {
      filtered = filtered.filter(h => h.color === selectedColor);
    }

    // Date filter
    if (dateRange !== 'all') {
      const now = new Date();
      let filterDate = new Date();
      
      switch (dateRange) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          break;
        default:
          filterDate = null;
      }

      if (filterDate) {
        filtered = filtered.filter(h => new Date(h.created_at) >= filterDate);
      }
    }

    // Sort results
    switch (sortBy) {
      case 'newest':
        filtered = [...filtered].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case 'oldest':
        filtered = [...filtered].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case 'relevance':
      default:
        // Keep original order for relevance (or implement more sophisticated scoring)
        if (searchQuery.trim()) {
          filtered = [...filtered].sort((a, b) => {
            const aText = (a.text || a.highlighted_text || '').toLowerCase();
            const bText = (b.text || b.highlighted_text || '').toLowerCase();
            const query = searchQuery.toLowerCase();
            
            // Prioritize exact matches
            const aExact = aText.includes(query) ? 1 : 0;
            const bExact = bText.includes(query) ? 1 : 0;
            
            return bExact - aExact;
          });
        }
        break;
    }

    return filtered;
  }, [
    highlights, 
    searchQuery, 
    selectedColor, 
    dateRange, 
    sortBy, 
    searchInText, 
    searchInNotes
  ]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedColor('all');
    setDateRange('all');
    setSortBy('relevance');
    setSearchInText(true);
    setSearchInNotes(true);
  };

  const highlightText = (text, query) => {
    if (!query.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
  };

  return (
    <div className={`bg-white rounded-2xl shadow-lg border border-gray-200 ${className}`}>
      {/* Search Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm trong highlights..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showAdvanced 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <FunnelIcon className="h-4 w-4" />
            Nâng cao
            {showAdvanced ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />}
          </button>
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="mt-4 space-y-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Search Scope */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tìm kiếm trong:</label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={searchInText}
                      onChange={(e) => setSearchInText(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">Nội dung highlight</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={searchInNotes}
                      onChange={(e) => setSearchInNotes(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">Ghi chú</span>
                  </label>
                </div>
              </div>

              {/* Color Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Màu sắc:</label>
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

              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Thời gian:</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">Tất cả thời gian</option>
                  <option value="today">Hôm nay</option>
                  <option value="week">7 ngày qua</option>
                  <option value="month">30 ngày qua</option>
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sắp xếp:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="relevance">Liên quan nhất</option>
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                </select>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={clearFilters}
                className="text-sm text-gray-600 hover:text-gray-800 underline"
              >
                Xóa tất cả bộ lọc
              </button>
              <span className="text-sm text-gray-600">
                {performAdvancedSearch.length} kết quả
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Search Results */}
      <div className="max-h-96 overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">Đang tìm kiếm...</p>
          </div>
        ) : performAdvancedSearch.length === 0 ? (
          <div className="p-8 text-center">
            <MagnifyingGlassIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">Không tìm thấy kết quả</h3>
            <p className="text-gray-500">
              {searchQuery ? `Không có highlights nào chứa "${searchQuery}"` : 'Thử thay đổi bộ lọc tìm kiếm'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {performAdvancedSearch.map((highlight, index) => {
              const colorInfo = HIGHLIGHT_COLORS[highlight.color] || HIGHLIGHT_COLORS.yellow;
              
              return (
                <div
                  key={highlight.id}
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => onHighlightSelect && onHighlightSelect(highlight)}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded ${colorInfo.bg}`}></div>
                      <span className="text-sm text-gray-500">
                        {new Date(highlight.created_at).toLocaleDateString('vi-VN')}
                      </span>
                      {highlight.chapter_title && (
                        <>
                          <span className="text-gray-300">•</span>
                          <BookOpenIcon className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">{highlight.chapter_title}</span>
                        </>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">#{index + 1}</span>
                  </div>

                  {/* Highlighted Text */}
                  <div className={`p-3 ${colorInfo.bg} rounded-lg border-l-4 ${colorInfo.border} mb-2`}>
                    <p 
                      className={`${colorInfo.text} text-sm font-medium leading-relaxed`}
                      dangerouslySetInnerHTML={{
                        __html: highlightText(
                          highlight.text || highlight.highlighted_text || '', 
                          searchQuery
                        )
                      }}
                    />
                  </div>

                  {/* Note */}
                  {highlight.note && (
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                      <div className="flex items-start gap-2">
                        <ChatBubbleLeftIcon className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                        <p 
                          className="text-blue-800 text-sm leading-relaxed"
                          dangerouslySetInnerHTML={{
                            __html: highlightText(highlight.note, searchQuery)
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}