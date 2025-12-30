import React, { memo, useRef, useEffect } from 'react';
import { ChatBubbleLeftIcon } from '@heroicons/react/24/outline';
import { formatChapterContent } from '../../utils/contentFormatter';

const HIGHLIGHT_COLORS = {
  yellow: { name: 'Yellow', bg: 'bg-yellow-200', text: 'text-yellow-800', hover: 'hover:bg-yellow-300' },
  blue: { name: 'Blue', bg: 'bg-blue-200', text: 'text-blue-800', hover: 'hover:bg-blue-300' },
  green: { name: 'Green', bg: 'bg-green-200', text: 'text-green-800', hover: 'hover:bg-green-300' },
  pink: { name: 'Pink', bg: 'bg-pink-200', text: 'text-pink-800', hover: 'hover:bg-pink-300' },
  purple: { name: 'Purple', bg: 'bg-purple-200', text: 'text-purple-800', hover: 'hover:bg-purple-300' },
  orange: { name: 'Orange', bg: 'bg-orange-200', text: 'text-orange-800', hover: 'hover:bg-orange-300' }
};

export default memo(function HighlightRenderer({ 
  text, 
  highlights = [], 
  onHighlightClick,
  onTextSelect,
  searchQuery = "",
  activeSearchResultIndex = 0,
  fontFamily = "Inter",
  fontSize = 18,
  isDarkMode = false,
  className = "",
  style = {}
}) {
  // Only log when there are issues or in development
  if (process.env.NODE_ENV === 'development' && (!text || highlights.length > 10)) {
    console.log('🎨 HighlightRenderer:', {
      textLength: text?.length,
      highlightsCount: highlights?.length,
      searchQuery: searchQuery || 'none'
    });
  }
  
  const containerRef = useRef(null);
  
  // 🛠️ FIXED: Use text prop directly - no more stale useRef causing DOM flashing
  // The text prop is always clean raw text from getCurrentPageContent()
  
  // Early return if no text
  if (!text) {
    return <div className={className}>No content</div>;
  }

  // Format content for better display like dashboard
  const formatContent = (rawText) => {
    if (!rawText || typeof rawText !== 'string') {
      return rawText;
    }

    // Return raw text - formatting will be handled by CSS whiteSpace: 'pre-wrap'
    // This matches exactly how Dashboard displays content
    let formattedContent = rawText;
    
    // If search query exists, add search highlighting
    if (searchQuery && searchQuery.trim().length >= 1) {
      const query = searchQuery.trim();
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${escapedQuery})`, 'gi');
      
      let matchIndex = 0; // Counter for matches
      
      // Active search result highlighting
      formattedContent = formattedContent.replace(regex, (match, group1) => {
        const isActive = (matchIndex === activeSearchResultIndex);
        const activeClass = isActive ? 'search-highlight-active' : '';
        const elementId = `search-result-${matchIndex}`;
        
        matchIndex++; // Increment counter
        
        return `<mark 
                  id="${elementId}" 
                  class="search-highlight ${activeClass}"
                >${group1}</mark>`;
      });
    }
    
    return formattedContent;
  };

  // Apply highlights to RAW text first, before formatting
  const applyHighlightsToRawText = (rawText, highlightsArray) => {
    if (!highlightsArray || highlightsArray.length === 0) {
      return rawText;
    }

    let result = rawText;
    
    // Sort by text length (longest first) to avoid partial matches
    const sortedHighlights = [...highlightsArray].sort((a, b) => 
      (b.selected_text?.length || 0) - (a.selected_text?.length || 0)
    );

    for (const highlight of sortedHighlights) {
      if (!highlight.selected_text) continue;

      // Get the color - prefer color_code over highlight_color
      const colorCode = highlight.color_code || highlight.highlight_color;
      
      // Skip rendering highlight if color is null/transparent (note-only)
      if (!colorCode || colorCode === 'transparent' || colorCode === 'none' || colorCode === 'null') {
        console.log('⚠️ Skipping highlight render for note-only:', highlight.id, 'color:', colorCode);
        continue;
      }
      
      // Map hex to CSS color with light background
      let bgColor = '#FFF59D'; // default yellow (light)
      if (colorCode === '#0000FF') bgColor = '#81D4FA'; // blue (light)
      else if (colorCode === '#00FF00') bgColor = '#81C784'; // green (light)
      else if (colorCode === '#FFC0CB') bgColor = '#F48FB1'; // pink (light)
      else if (colorCode === '#800080') bgColor = '#CE93D8'; // purple (light)
      else if (colorCode === '#FFA500') bgColor = '#FFB74D'; // orange (light)

      const selectedText = highlight.selected_text;
      
      // Simple escape - just escape regex special chars
      const escapedText = selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      
      // Create regex for matching (use global flag to match all occurrences)
      const regex = new RegExp(`(${escapedText})`, 'g');
      
      // Remove pointer-events: none so selection works on highlighted text
      const replacement = `<mark style="background-color: ${bgColor}; padding: 2px 4px; border-radius: 2px; color: inherit; user-select: text; position: relative; z-index: 0;" data-highlight-id="${highlight.id}" class="text-highlight">$1</mark>`;
      
      // Check if text exists in ORIGINAL text (rawText), not in result which may contain mark tags
      if (rawText.includes(selectedText)) {
        result = result.replace(regex, replacement);
      }
    }

    return result;
  };

  // Main rendering logic
  // 🛠️ FIXED: Use text prop directly - it's always clean raw text from getCurrentPageContent()
  let renderHtml = text;
  
  // Step 1: Apply highlights to raw text FIRST (always on original text prop)
  renderHtml = applyHighlightsToRawText(text, highlights);
  
  // Step 2: Format the highlighted text
  renderHtml = formatContent(renderHtml);



  const handleHighlightClick = (e) => {
    // Prevent event conflicts with multiple checks
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    if (selectedText.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    
    // Delayed selection check (catch racing conditions)
    setTimeout(() => {
      const delayedSelection = window.getSelection();
      const delayedSelectedText = delayedSelection.toString().trim();
      
      if (delayedSelectedText.length > 0) {
        return;
      }
      
      // Process highlight click
      const highlightId = e.target.getAttribute('data-highlight-id');
      if (highlightId && onHighlightClick) {
        const highlight = highlights.find(h => h.id === parseInt(highlightId));
        if (highlight) {
          onHighlightClick(highlight);
        }
      }
    }, 10);
  };

  // Handle text selection - backup to document listener
  const handleContainerMouseUp = (e) => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    if (selectedText && selectedText.length >= 3 && onTextSelect) {
      try {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        onTextSelect({
          text: selectedText,
          position: {
            x: rect.left + rect.width / 2,
            y: rect.top
          }
        });
      } catch (error) {
        console.error('Error in text selection:', error);
      }
    }
  };

  // === AUTO-SCROLL TO ACTIVE SEARCH RESULT ===
  useEffect(() => {
    if (containerRef.current && searchQuery) {
      // Find the active search result element
      const activeElement = containerRef.current.querySelector(`#search-result-${activeSearchResultIndex}`);
      
      if (activeElement) {
        // Scroll to it smoothly
        activeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
    }
  }, [activeSearchResultIndex, searchQuery, text]); // Re-run when index, query, or text changes

  return (
    <div 
      ref={containerRef}
      className={`select-text ${className}`}
      onClickCapture={handleHighlightClick}
      onMouseUpCapture={handleContainerMouseUp}
      style={{ 
        userSelect: 'text',
        WebkitUserSelect: 'text',
        MozUserSelect: 'text',
        msUserSelect: 'text',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        lineHeight: '1.7',
        fontFamily: `${fontFamily} !important`,
        fontSize: `${fontSize}px !important`,
        color: isDarkMode ? '#e2e8f0 !important' : '#374151 !important',
        ...style
      }}
      dangerouslySetInnerHTML={{
        __html: renderHtml
      }}
    />
  );
});