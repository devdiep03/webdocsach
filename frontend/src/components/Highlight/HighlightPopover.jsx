import React, { useState, useRef, useEffect } from 'react';
import { 
  PencilIcon, 
  TrashIcon, 
  ChatBubbleLeftIcon,
  XMarkIcon,
  CheckIcon
} from '@heroicons/react/24/outline';

const HIGHLIGHT_COLORS = {
  yellow: { name: 'Yellow', bg: 'bg-yellow-200', text: 'text-yellow-800', border: 'border-yellow-300' },
  blue: { name: 'Blue', bg: 'bg-blue-200', text: 'text-blue-800', border: 'border-blue-300' },
  green: { name: 'Green', bg: 'bg-green-200', text: 'text-green-800', border: 'border-green-300' },
  pink: { name: 'Pink', bg: 'bg-pink-200', text: 'text-pink-800', border: 'border-pink-300' },
  purple: { name: 'Purple', bg: 'bg-purple-200', text: 'text-purple-800', border: 'border-purple-300' },
  orange: { name: 'Orange', bg: 'bg-orange-200', text: 'text-orange-800', border: 'border-orange-300' }
};

export default function HighlightPopover({ 
  position, 
  selectedText, 
  onHighlight, 
  onClose,
  existingHighlight = null 
}) {
  const [selectedColor, setSelectedColor] = useState(existingHighlight?.color || 'yellow');
  const [note, setNote] = useState(existingHighlight?.note || '');
  const [showNoteInput, setShowNoteInput] = useState(!!existingHighlight?.note);
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleSave = () => {
    onHighlight({
      text: selectedText,
      color: selectedColor,
      note: note.trim(),
      position
    });
    onClose();
  };

  const handleDelete = () => {
    if (existingHighlight && existingHighlight.onDelete) {
      existingHighlight.onDelete();
    }
    onClose();
  };

  if (!position) return null;

  return (
    <div 
      ref={popoverRef}
      className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 min-w-80"
      style={{
        left: Math.min(position.x, window.innerWidth - 320),
        top: position.y - 10,
        transform: 'translateY(-100%)',
        pointerEvents: 'auto'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg"></div>
          <h3 className="font-semibold text-gray-900">
            {existingHighlight ? 'Chỉnh sửa Highlight' : 'Bảng màu Highlight'}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <XMarkIcon className="h-5 w-5 text-gray-500" />
        </button>
      </div>

      {/* Selected Text Preview */}
      {selectedText && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg border-l-4 border-blue-500">
          <p className="text-sm text-gray-700 italic">"{selectedText}"</p>
        </div>
      )}

      {/* Color Palette */}
      <div className="mb-4">
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(HIGHLIGHT_COLORS).map(([colorKey, colorInfo]) => (
            <button
              key={colorKey}
              onClick={() => setSelectedColor(colorKey)}
              className={`p-3 rounded-xl border-2 transition-all duration-200 hover:scale-105 ${
                selectedColor === colorKey 
                  ? `${colorInfo.border} ring-2 ring-blue-500 ring-offset-1` 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className={`w-full h-6 ${colorInfo.bg} rounded-lg mb-1`}></div>
              <div className="flex items-center justify-center gap-1">
                <span className={`text-xs font-medium ${colorInfo.text}`}>
                  {colorInfo.name}
                </span>
                {selectedColor === colorKey && (
                  <CheckIcon className="h-3 w-3 text-blue-600" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Note Section */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => setShowNoteInput(!showNoteInput)}
            className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            <ChatBubbleLeftIcon className="h-4 w-4" />
            {showNoteInput ? 'Ẩn ghi chú' : 'Thêm ghi chú'}
          </button>
        </div>

        {showNoteInput && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <div className="w-4 h-4 bg-yellow-100 rounded flex items-center justify-center">
                💡
              </div>
              <span>Cách sử dụng:</span>
            </div>
            <p className="text-xs text-gray-600 mb-2 pl-6">
              Bôi đen văn bản trong sách để highlight với màu đã chọn
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Thêm ghi chú cho highlight này..."
              className="w-full p-3 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
            />
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        {existingHighlight ? (
          <>
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <PencilIcon className="h-4 w-4" />
              Cập nhật
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all font-medium"
            >
              <CheckIcon className="h-4 w-4" />
              Highlight
            </button>
          </>
        )}
      </div>
    </div>
  );
}