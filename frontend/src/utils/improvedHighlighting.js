// Improved highlighting logic để tránh các vấn đề:
// 1. Vấn đề lặp highlight
// 2. Vấn đề không highlight hết câu 
// 3. Vấn đề encoding

export const improvedHighlightingUtils = {
  
  // Normalize text để tránh vấn đề encoding
  normalizeText: (text) => {
    if (!text) return '';
    
    return text
      .replace(/×/g, '') // Remove lỗi ký tự × 
      .replace(/�/g, '') // Remove ký tự encoding lỗi
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  },

  // Tính position chính xác dựa trên Selection API
  calculateExactPosition: (selection, contentElement) => {
    if (!selection || selection.rangeCount === 0) {
      return { start: 0, end: 0, valid: false };
    }

    const range = selection.getRangeAt(0);
    const selectedText = range.toString().trim();
    
    if (!selectedText || selectedText.length === 0) {
      return { start: 0, end: 0, valid: false };
    }

    try {
      // Tạo range từ đầu content đến vị trí selection
      const preRange = document.createRange();
      preRange.setStart(contentElement, 0);
      preRange.setEnd(range.startContainer, range.startOffset);
      
      const textBefore = preRange.toString();
      const positionStart = textBefore.length;
      const positionEnd = positionStart + selectedText.length;
      
      // Cleanup
      preRange.detach();
      
      return {
        start: positionStart,
        end: positionEnd,
        text: selectedText,
        valid: true
      };
    } catch (error) {
      console.error('Error calculating position:', error);
      return { start: 0, end: 0, valid: false };
    }
  },

  // Kiểm tra duplicate trước khi save
  checkForDuplicate: (existingHighlights, newHighlight) => {
    const normalizedNewText = improvedHighlightingUtils.normalizeText(newHighlight.text);
    
    return existingHighlights.some(existing => {
      const normalizedExistingText = improvedHighlightingUtils.normalizeText(existing.selected_text);
      
      // Check exact text match
      if (normalizedNewText === normalizedExistingText) {
        return true;
      }
      
      // Check position overlap (±5 characters tolerance)
      const positionOverlap = Math.abs(existing.position_start - newHighlight.position_start) <= 5 &&
                             Math.abs(existing.position_end - newHighlight.position_end) <= 5;
      
      return positionOverlap;
    });
  },

  // Validate highlight data trước khi save
  validateHighlight: (highlightData, chapterText) => {
    const errors = [];
    
    // Check required fields
    if (!highlightData.text || highlightData.text.trim().length === 0) {
      errors.push('Text không được để trống');
    }
    
    if (highlightData.text && highlightData.text.length < 3) {
      errors.push('Text phải có ít nhất 3 ký tự');
    }
    
    // Check position validity
    if (highlightData.position_start < 0) {
      errors.push('Position start không hợp lệ');
    }
    
    if (highlightData.position_end <= highlightData.position_start) {
      errors.push('Position end phải lớn hơn position start');
    }
    
    // Check position matches text length
    const expectedLength = highlightData.position_end - highlightData.position_start;
    const actualLength = highlightData.text.length;
    
    if (Math.abs(expectedLength - actualLength) > 2) {
      errors.push(`Position length (${expectedLength}) không khớp với text length (${actualLength})`);
    }
    
    // Verify text exists in chapter at given position
    if (chapterText && highlightData.position_start >= 0 && highlightData.position_end <= chapterText.length) {
      const extractedText = chapterText.slice(highlightData.position_start, highlightData.position_end);
      const normalizedExtracted = improvedHighlightingUtils.normalizeText(extractedText);
      const normalizedHighlight = improvedHighlightingUtils.normalizeText(highlightData.text);
      
      if (normalizedExtracted !== normalizedHighlight) {
        errors.push('Text không khớp với vị trí trong chapter');
      }
    }
    
    return {
      valid: errors.length === 0,
      errors: errors
    };
  },

  // Clean existing highlights nếu có vấn đề
  cleanProblematicHighlights: (highlights) => {
    return highlights.filter(highlight => {
      // Remove highlights with encoding issues
      if (highlight.selected_text.includes('×') || highlight.selected_text.includes('�')) {
        console.warn('Removing highlight with encoding issues:', highlight.id);
        return false;
      }
      
      // Remove very short highlights
      if (highlight.selected_text.trim().length < 3) {
        console.warn('Removing very short highlight:', highlight.id);
        return false;
      }
      
      // Remove highlights with invalid positions
      const textLength = highlight.selected_text.length;
      const positionLength = highlight.position_end - highlight.position_start;
      
      if (Math.abs(textLength - positionLength) > 5) {
        console.warn('Removing highlight with position mismatch:', highlight.id);
        return false;
      }
      
      return true;
    });
  }
};

// Enhanced text selection handler
export const handleImprovedTextSelection = (e, chapterText, existingHighlights, callbacks) => {
  console.log('🎯 Improved text selection handler');
  
  const selection = window.getSelection();
  
  if (selection.rangeCount === 0) {
    console.log('❌ No selection range found');
    callbacks.onSelectionCleared?.();
    return;
  }
  
  const contentElement = document.querySelector('#reader-content');
  if (!contentElement) {
    console.error('❌ Reader content element not found');
    return;
  }
  
  // Calculate exact position using improved logic
  const positionData = improvedHighlightingUtils.calculateExactPosition(selection, contentElement);
  
  if (!positionData.valid) {
    console.log('❌ Invalid position calculation');
    callbacks.onSelectionCleared?.();
    return;
  }
  
  // Normalize text
  const normalizedText = improvedHighlightingUtils.normalizeText(positionData.text);
  
  // Create highlight data
  const highlightData = {
    text: normalizedText,
    position_start: positionData.start,
    position_end: positionData.end
  };
  
  // Validate highlight
  const validation = improvedHighlightingUtils.validateHighlight(highlightData, chapterText);
  
  if (!validation.valid) {
    console.error('❌ Highlight validation failed:', validation.errors);
    callbacks.onValidationError?.(validation.errors);
    return;
  }
  
  // Check for duplicates
  const isDuplicate = improvedHighlightingUtils.checkForDuplicate(existingHighlights, highlightData);
  
  if (isDuplicate) {
    console.warn('⚠️ Duplicate highlight detected');
    callbacks.onDuplicateDetected?.(highlightData);
    return;
  }
  
  // Get selection position for toolbar
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  
  // Success callback
  callbacks.onValidSelection?.({
    ...highlightData,
    selectionRect: {
      x: rect.left + rect.width / 2,
      y: rect.top + window.scrollY
    }
  });
  
  console.log('✅ Valid selection processed:', highlightData);
};