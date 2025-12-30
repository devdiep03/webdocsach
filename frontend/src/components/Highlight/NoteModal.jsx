import React, { useState, useEffect } from 'react';
import { 
  XMarkIcon, 
  PencilIcon, 
  TrashIcon,
  ChatBubbleLeftIcon,
  CalendarIcon,
  BookOpenIcon
} from '@heroicons/react/24/outline';

const HIGHLIGHT_COLORS = {
  yellow: { name: 'Yellow', bg: 'bg-yellow-200', text: 'text-yellow-800', border: 'border-yellow-300' },
  blue: { name: 'Blue', bg: 'bg-blue-200', text: 'text-blue-800', border: 'border-blue-300' },
  green: { name: 'Green', bg: 'bg-green-200', text: 'text-green-800', border: 'border-green-300' },
  pink: { name: 'Pink', bg: 'bg-pink-200', text: 'text-pink-800', border: 'border-pink-300' },
  purple: { name: 'Purple', bg: 'bg-purple-200', text: 'text-purple-800', border: 'border-purple-300' },
  orange: { name: 'Orange', bg: 'bg-orange-200', text: 'text-orange-800', border: 'border-orange-300' }
};

export default function NoteModal({ 
  isOpen, 
  onClose, 
  highlight, 
  onSave, 
  onDelete,
  onCreateHighlight,
  readOnly = false 
}) {
  const [note, setNote] = useState('');
  const [selectedColor, setSelectedColor] = useState('yellow');
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (highlight) {
      console.log('📝 NoteModal highlight received:', highlight);
      setNote(highlight.note || '');
      
      // Check if this is a note-only (no highlight)
      if (highlight.noteOnly || highlight.color === null) {
        console.log('📝 Note-only mode - no highlight color');
        setSelectedColor(null); // No color for note-only
      } else {
        // Map color from hex or name format to key
        let colorKey = 'yellow';
        if (highlight.color) {
          colorKey = highlight.color;
        } else if (highlight.highlight_color) {
          // Map hex color back to key if needed
          const hexToKeyMap = {
            '#FFFF00': 'yellow',
            '#0000FF': 'blue',
            '#00FF00': 'green',
            '#FFC0CB': 'pink',
            '#800080': 'purple',
            '#FFA500': 'orange',
            'yellow': 'yellow',
            'blue': 'blue',
            'green': 'green',
            'pink': 'pink',
            'purple': 'purple',
            'orange': 'orange'
          };
          colorKey = hexToKeyMap[highlight.highlight_color] || 'yellow';
        }
        setSelectedColor(colorKey);
      }
      // If it's a new highlight (from selected text), start in editing mode
      setIsEditing(highlight.isNew || (!highlight.note && !readOnly));
    }
  }, [highlight, readOnly]);

  const handleSave = () => {
    console.log('📝 NoteModal handleSave called');
    console.log('📝 Current highlight:', highlight);
    console.log('📝 Current note:', note);
    console.log('📝 Current color:', selectedColor);
    
    if (highlight?.isNew && onCreateHighlight) {
      // Creating new highlight with note
      console.log('📝 Creating new highlight with note');
      onCreateHighlight({
        text: highlight.text,
        note: note.trim(),
        color: selectedColor
      });
    } else if (onSave) {
      // Updating existing highlight
      console.log('📝 Updating existing highlight');
      onSave({
        ...highlight,
        note: note.trim(),
        color: selectedColor
      });
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    console.log('🗑️ NoteModal handleDelete called');
    console.log('🗑️ Current highlight:', highlight);
    console.log('🗑️ Highlight ID to delete:', highlight?.id);
    console.log('🗑️ showDeleteConfirm:', showDeleteConfirm);
    
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }
    
    if (onDelete && highlight?.id) {
      console.log('🗑️ Calling onDelete with ID:', highlight.id);
      setIsDeleting(true);
      try {
        await onDelete(highlight.id);
        onClose();
      } catch (error) {
        console.error('Error deleting highlight:', error);
      } finally {
        setIsDeleting(false);
        setShowDeleteConfirm(false);
      }
    }
  };

  if (!isOpen || !highlight) return null;

  // Determine color from highlight data
  let highlightColorKey = 'yellow';
  if (highlight.color) {
    highlightColorKey = highlight.color;
  } else if (highlight.highlight_color) {
    const hexToKeyMap = {
      '#FFFF00': 'yellow',
      '#0000FF': 'blue',
      '#00FF00': 'green',
      '#FFC0CB': 'pink',
      '#800080': 'purple',
      '#FFA500': 'orange',
      'yellow': 'yellow',
      'blue': 'blue',
      'green': 'green',
      'pink': 'pink',
      'purple': 'purple',
      'orange': 'orange'
    };
    highlightColorKey = hexToKeyMap[highlight.highlight_color] || 'yellow';
  }

  const colorInfo = HIGHLIGHT_COLORS[highlightColorKey] || HIGHLIGHT_COLORS.yellow;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 ${colorInfo.bg} rounded-lg flex items-center justify-center`}>
              <ChatBubbleLeftIcon className={`h-5 w-5 ${colorInfo.text}`} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Chi tiết Highlight</h2>
              <p className="text-sm text-gray-500">Xem và chỉnh sửa ghi chú</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XMarkIcon className="h-6 w-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {/* Highlighted Text */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <BookOpenIcon className="h-5 w-5 text-gray-500" />
              <h3 className="font-semibold text-gray-900">Văn bản được highlight</h3>
            </div>
            <div className={`p-4 ${colorInfo.bg} rounded-xl border-l-4 ${colorInfo.border}`}>
              <p className={`${colorInfo.text} font-medium leading-relaxed`}>
                {(() => {
                  const text = highlight.selected_text || highlight.text || highlight.highlighted_text || '';
                  if (!text || text === '"""' || text.trim().length === 0) {
                    return '(Không có nội dung)';
                  }
                  return `"${text}"`;
                })()}
              </p>
            </div>
          </div>

          {/* Metadata */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Only show color info if not note-only mode */}
            {selectedColor !== null && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className={`w-6 h-6 ${colorInfo.bg} rounded`}></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Màu highlight</p>
                  <p className="text-xs text-gray-500">{colorInfo.name}</p>
                </div>
              </div>
            )}
            {highlight.created_at && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <CalendarIcon className="h-6 w-6 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Ngày tạo</p>
                  <p className="text-xs text-gray-500">
                    {new Date(highlight.created_at).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Note Section */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <ChatBubbleLeftIcon className="h-5 w-5 text-gray-500" />
                Ghi chú
              </h3>
              {!readOnly && !isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <PencilIcon className="h-4 w-4" />
                  Chỉnh sửa
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4">
                {/* Color Picker - Only show if NOT note-only mode */}
                {selectedColor !== null && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Chọn màu highlight
                    </label>
                    <div className="flex gap-2">
                      {Object.entries(HIGHLIGHT_COLORS).map(([colorKey, colorInfo]) => (
                        <button
                          key={colorKey}
                          onClick={() => setSelectedColor(colorKey)}
                          className={`w-8 h-8 ${colorInfo.bg} rounded-lg border-2 transition-all ${ 
                            selectedColor === colorKey 
                              ? 'border-gray-800 scale-110' 
                              : 'border-gray-300 hover:border-gray-500'
                          }`}
                          title={colorInfo.name}
                        />
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Show note-only message */}
                {selectedColor === null && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                    💡 Chế độ ghi chú - Text sẽ không bị tô màu highlight
                  </div>
                )}
                
                {/* Note Input */}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thêm ghi chú cho highlight này..."
                  className="w-full p-4 border border-gray-200 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={6}
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    {highlight?.isNew 
                      ? (selectedColor === null ? 'Tạo Ghi chú' : 'Tạo Highlight & Note')
                      : 'Lưu ghi chú'}
                  </button>
                  <button
                    onClick={() => {
                      setNote(highlight.note || '');
                      // Map color back correctly from highlight object
                      let colorKey = 'yellow';
                      if (highlight.color) {
                        colorKey = highlight.color;
                      } else if (highlight.highlight_color) {
                        const hexToKeyMap = {
                          '#FFFF00': 'yellow',
                          '#0000FF': 'blue',
                          '#00FF00': 'green',
                          '#FFC0CB': 'pink',
                          '#800080': 'purple',
                          '#FFA500': 'orange'
                        };
                        colorKey = hexToKeyMap[highlight.highlight_color] || 'yellow';
                      }
                      setSelectedColor(colorKey);
                      setIsEditing(false);
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-gray-50 rounded-xl min-h-[100px]">
                {note ? (
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{note}</p>
                ) : (
                  <p className="text-gray-400 italic">Chưa có ghi chú nào...</p>
                )}
              </div>
            )}
          </div>

          {/* Chapter/Position Info */}
          {highlight.chapter_title && (
            <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-1">Vị trí trong sách</h4>
              <p className="text-blue-700">
                {highlight.chapter_title} 
                {highlight.page_number && ` - Trang ${highlight.page_number}`}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        {!readOnly && (
          <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              <TrashIcon className="h-4 w-4" />
              Xóa highlight
            </button>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
            >
              Đóng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}