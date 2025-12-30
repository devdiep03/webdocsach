import React, { useState, useEffect } from 'react';
import {
  XMarkIcon,
  PencilIcon,
  TrashIcon,
  BookmarkIcon,
  ClockIcon,
  ChatBubbleBottomCenterTextIcon
} from '@heroicons/react/24/outline';
import './Notes.css';

const NoteModal = ({ 
  isOpen, 
  onClose, 
  highlight, 
  onSaveNote, 
  onDeleteNote 
}) => {
  const [noteContent, setNoteContent] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (highlight) {
      // Handle both old structure (highlight.notes array) and new structure (highlight.note field)
      if (highlight.notes && highlight.notes.length > 0) {
        // Old structure from notes table
        setNoteContent(highlight.notes[0].note_content);
        setIsPrivate(highlight.notes[0].is_private);
      } else if (highlight.note) {
        // New structure from highlights table
        setNoteContent(highlight.note);
        setIsPrivate(false);
      } else {
        setNoteContent('');
        setIsPrivate(true);
      }
    }
  }, [highlight]);

  const handleSave = async () => {
    if (!noteContent.trim()) return;
    
    setIsSaving(true);
    try {
      await onSaveNote({
        highlight_id: highlight.id,
        note_content: noteContent.trim(),
        is_private: isPrivate
      });
      onClose();
    } catch (error) {
      console.error('Error saving note:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (highlight.notes && highlight.notes.length > 0) {
      if (window.confirm('Bạn có chắc muốn xóa ghi chú này?')) {
        try {
          await onDeleteNote(highlight.notes[0].id);
          onClose();
        } catch (error) {
          console.error('Error deleting note:', error);
        }
      }
    }
  };

  if (!isOpen || !highlight) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <ChatBubbleBottomCenterTextIcon className="h-6 w-6 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              {highlight.notes && highlight.notes.length > 0 ? 'Chỉnh sửa ghi chú' : 'Thêm ghi chú'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
          {/* Highlighted text */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Đoạn text được highlight:
            </label>
            <div className={`p-3 rounded-lg border-l-4 ${getHighlightBorderColor(highlight.highlight_color)}`}>
              <p className="text-gray-800 italic">"{highlight.selected_text || highlight.text || 'N/A'}"</p>
              {highlight.chapter_title && (
                <p className="text-sm text-gray-600 mt-2">
                  📖 {highlight.chapter_title}
                </p>
              )}
            </div>
          </div>

          {/* Note content */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ghi chú của bạn:
            </label>
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Viết ghi chú của bạn về đoạn text này..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={6}
              autoFocus
            />
          </div>

          {/* Privacy setting */}
          <div className="mb-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
              />
              <span className="text-sm text-gray-700">Ghi chú riêng tư (chỉ bạn mới thấy)</span>
            </label>
          </div>

          {/* Creation time */}
          {highlight.notes && highlight.notes.length > 0 && (
            <div className="text-sm text-gray-500 flex items-center gap-1 mb-4">
              <ClockIcon className="h-4 w-4" />
              Tạo lúc: {new Date(highlight.notes[0].created_at).toLocaleString('vi-VN')}
              {highlight.notes[0].updated_at !== highlight.notes[0].created_at && (
                <span> • Sửa lúc: {new Date(highlight.notes[0].updated_at).toLocaleString('vi-VN')}</span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
          <div>
            {highlight.notes && highlight.notes.length > 0 && (
              <button
                onClick={handleDelete}
                className="text-red-600 hover:text-red-700 font-medium text-sm flex items-center gap-1 transition-colors"
              >
                <TrashIcon className="h-4 w-4" />
                Xóa ghi chú
              </button>
            )}
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-700 font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={!noteContent.trim() || isSaving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Đang lưu...
                </>
              ) : (
                <>
                  <PencilIcon className="h-4 w-4" />
                  {highlight.notes && highlight.notes.length > 0 ? 'Cập nhật' : 'Lưu ghi chú'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const NotesPanel = ({ 
  highlights, 
  onNoteClick, 
  onHighlightJump,
  onDeleteNote,
  isOpen, 
  onToggle 
}) => {
  const [filter, setFilter] = useState('all'); // all, with-notes, no-notes
  const [colorFilter, setColorFilter] = useState('all');

  const filteredHighlights = highlights.filter(highlight => {
    // For new structure from get-highlights.php, check highlight.note
    const hasNotes = highlight.note || (highlight.notes && highlight.notes.length > 0);
    
    if (filter === 'with-notes' && !hasNotes) {
      return false;
    }
    if (filter === 'no-notes' && hasNotes) {
      return false;
    }
    if (colorFilter !== 'all' && highlight.highlight_color !== colorFilter) {
      return false;
    }
    return true;
  });

  const colors = [
    { name: 'all', label: 'Tất cả', color: '#e5e7eb' },
    { name: 'yellow', label: 'Vàng', color: '#fef08a' },
    { name: 'green', label: 'Xanh lá', color: '#bbf7d0' },
    { name: 'blue', label: 'Xanh dương', color: '#bfdbfe' },
    { name: 'pink', label: 'Hồng', color: '#fce7f3' },
    { name: 'orange', label: 'Cam', color: '#fed7aa' }
  ];

  return (
    <div className={`notes-panel ${isOpen ? 'open' : 'closed'}`}>
      <div className="notes-panel-header">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <BookmarkIcon className="h-5 w-5" />
            Ghi chú & Highlights
          </h3>
          <button
            onClick={onToggle}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lọc theo:</label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full text-sm border border-gray-300 rounded-md px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tất cả highlights</option>
              <option value="with-notes">Có ghi chú</option>
              <option value="no-notes">Chưa có ghi chú</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Màu:</label>
            <div className="flex gap-1 flex-wrap">
              {colors.map((color) => (
                <button
                  key={color.name}
                  onClick={() => setColorFilter(color.name)}
                  className={`w-6 h-6 rounded-full border-2 transition-all duration-200 ${
                    colorFilter === color.name 
                      ? 'border-gray-600 scale-110' 
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                  style={{ backgroundColor: color.color }}
                  title={color.label}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="notes-panel-content">
        {filteredHighlights.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <BookmarkIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Chưa có highlights nào</p>
            <p className="text-sm">Chọn text để tạo highlight đầu tiên</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHighlights.map((highlight, index) => (
              <div
                key={highlight.id}
                className="highlight-item border border-gray-200 rounded-lg overflow-hidden"
              >
                {/* Header with highlight text */}
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                  <p className="text-xs font-medium text-gray-700 flex items-center gap-2">
                    <BookmarkIcon className="h-4 w-4" />
                    Highlight Text
                  </p>
                  <p className="text-sm text-gray-800 mt-1 line-clamp-2 italic">
                    "{highlight.selected_text || 'N/A'}"
                  </p>
                </div>

                {/* Notes section */}
                <div className="p-3 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => onHighlightJump(highlight)}
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className="w-3 h-3 rounded-full mt-1 flex-shrink-0"
                      style={{ backgroundColor: getHighlightColor(highlight.highlight_color) }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 mb-2">
                        📝 Ghi chú
                      </p>
                      
                      {highlight.note ? (
                        <div className="bg-blue-50 p-2 rounded mb-3">
                          <p className="text-xs text-blue-800">
                            {highlight.note}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 italic mb-3">Chưa có ghi chú</p>
                      )}
                      
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                        <span className="text-xs text-gray-500">
                          {highlight.chapter_title || 'Chương không xác định'}
                        </span>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onNoteClick(highlight);
                            }}
                            className="text-blue-600 hover:text-blue-700 text-xs font-medium transition-colors"
                          >
                            {highlight.note ? 'Sửa' : 'Thêm ghi chú'}
                          </button>
                          
                          {highlight.note && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm('Bạn có chắc muốn xóa ghi chú này?')) {
                                  onDeleteNote(highlight.id);
                                }
                              }}
                              className="text-red-500 hover:text-red-700 text-xs transition-colors p-1"
                              title="Xóa ghi chú"
                            >
                              <TrashIcon className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Helper functions
const getHighlightBorderColor = (color) => {
  const colors = {
    yellow: 'border-yellow-400',
    green: 'border-green-400',
    blue: 'border-blue-400',
    pink: 'border-pink-400',
    orange: 'border-orange-400'
  };
  return colors[color] || 'border-yellow-400';
};

const getHighlightColor = (color) => {
  const colors = {
    yellow: '#fef08a',
    green: '#bbf7d0',
    blue: '#bfdbfe',
    pink: '#fce7f3',
    orange: '#fed7aa',
    transparent: 'transparent'
  };
  return colors[color] || '#fef08a';
};

export { NoteModal, NotesPanel };