import React, { useState } from 'react';
import {
  PaintBrushIcon,
  ChatBubbleBottomCenterTextIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const HighlightToolbar = ({ position, selectedText, onHighlight, onNoteOnly, onClose, isVisible }) => {
  const [selectedColor, setSelectedColor] = useState('yellow');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  const colors = [
    { name: 'yellow', color: '#fef08a', label: 'Vàng' },
    { name: 'green', color: '#bbf7d0', label: 'Xanh lá' },
    { name: 'blue', color: '#bfdbfe', label: 'Xanh dương' },
    { name: 'pink', color: '#fce7f3', label: 'Hồng' },
    { name: 'orange', color: '#fed7aa', label: 'Cam' }
  ];

  const handleHighlight = () => {
    console.log('🎯 Saving highlight only (no note)');
    onHighlight({
      color: selectedColor,
      text: selectedText,
      note: null
    });
    setNoteContent('');
    setShowNoteInput(false);
    onClose();
  };

  const handleSaveNote = () => {
    console.log('📝 Saving note only (no highlight)');
    if (onNoteOnly) {
      onNoteOnly({
        text: selectedText,
        note: noteContent.trim()
      });
    }
    setNoteContent('');
    setShowNoteInput(false);
    onClose();
  };

  if (!isVisible) return null;

  return (
    <div 
      className="highlight-toolbar"
      style={{
        position: 'absolute',
        top: position.y - 80,
        left: position.x,
        transform: 'translateX(-50%)',
        zIndex: 1000
      }}
    >
      <div className="bg-white rounded-xl shadow-2xl border border-gray-100 p-4 min-w-72">
        <div className="flex items-center gap-3 mb-4">
          <PaintBrushIcon className="h-5 w-5 text-gray-600" />
          <span className="text-sm font-semibold text-gray-700">Màu highlight:</span>
          <div className="flex gap-2">
            {colors.map((color) => (
              <button
                key={color.name}
                onClick={() => setSelectedColor(color.name)}
                className={`w-8 h-8 rounded-full border-3 transition-all duration-200 ${
                  selectedColor === color.name ? 'border-gray-700 scale-125' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color.color }}
                title={color.label}
              />
            ))}
          </div>
        </div>

        {showNoteInput && (
          <div className="mb-4">
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Thêm ghi chú..."
              className="w-full p-3 border-2 border-gray-200 rounded-xl resize-none text-sm focus:border-blue-400 focus:outline-none"
              rows={3}
            />
            {/* Nút lưu ghi chú riêng */}
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleSaveNote}
                disabled={!noteContent.trim()}
                className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Lưu Note
              </button>
              <button
                onClick={() => {
                  setNoteContent('');
                  setShowNoteInput(false);
                }}
                className="bg-gray-400 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-gray-500 transition-colors"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex gap-3">
            <button
              onClick={handleHighlight}
              className="bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              Highlight
            </button>
            
            <button
              onClick={() => setShowNoteInput(!showNoteInput)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                showNoteInput 
                  ? 'bg-orange-600 text-white hover:bg-orange-700' 
                  : 'bg-gray-600 text-white hover:bg-gray-700'
              }`}
            >
              {showNoteInput ? 'Ẩn Note' : 'Thêm Note'}
            </button>
          </div>
          
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const HighlightText = ({ children, highlight, onNoteClick, onDelete }) => {
  console.log('🎨 HighlightText rendering:', {
    color: highlight.highlight_color,
    id: highlight.id,
    text: children?.toString().substring(0, 30),
    fullHighlight: highlight
  });
  
  // Improved color mapping with better looking colors
  const getColorStyle = (color) => {
    console.log(`🎨 Getting color style for: "${color}"`);
    const styles = {
      yellow: { 
        backgroundColor: '#fef08a', // softer yellow
        border: '1px solid #f59e0b',
        color: '#92400e' // darker text for readability
      },
      green: { 
        backgroundColor: '#bbf7d0', // softer green
        border: '1px solid #10b981',
        color: '#065f46' // darker text
      },
      blue: { 
        backgroundColor: '#bfdbfe', // softer blue
        border: '1px solid #3b82f6',
        color: '#1e3a8a' // darker text
      },
      pink: { 
        backgroundColor: '#fce7f3', // softer pink
        border: '1px solid #ec4899',
        color: '#9d174d' // darker text
      },
      orange: { 
        backgroundColor: '#fed7aa', // softer orange
        border: '1px solid #f97316',
        color: '#9a3412' // darker text
      }
    };
    
    const selectedStyle = styles[color] || styles.yellow;
    console.log(`🎨 Selected style for "${color}":`, selectedStyle);
    return selectedStyle;
  };

  const colorStyle = getColorStyle(highlight.highlight_color);
  
  console.log('🎨 HighlightText rendering:', {
    color: highlight.highlight_color,
    id: highlight.id,
    text: children?.toString().substring(0, 30),
    appliedStyle: colorStyle
  });

  return (
    <span 
      onClick={() => onNoteClick && onNoteClick(highlight)}
      style={{
        ...colorStyle,
        padding: '2px 4px',
        borderRadius: '4px',
        cursor: 'pointer',
        display: 'inline',
        transition: 'all 0.2s ease',
        position: 'relative'
      }}
      onMouseEnter={(e) => {
        e.target.style.transform = 'scale(1.02)';
        e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
      }}
      onMouseLeave={(e) => {
        e.target.style.transform = 'scale(1)';
        e.target.style.boxShadow = 'none';
      }}
      title={`Highlight ID: ${highlight.id}, Color: ${highlight.highlight_color}`}
    >
      {children}
    </span>
  );
};

export { HighlightToolbar, HighlightText };