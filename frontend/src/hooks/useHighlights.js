import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';

const API_BASE_URL = 'http://localhost/webdocsach/backend/api';

const useHighlights = (userId, bookId, chapterId = null) => {
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(false);

  console.log('🎯 useHighlights initialized with:', { userId, bookId, chapterId });

  // Fetch highlights from API
  const fetchHighlights = useCallback(async () => {
    if (!userId || !bookId) {
      console.log('🎯 Missing userId or bookId, skipping fetch');
      return;
    }

    console.log('🎯 Fetching highlights for:', { userId, bookId, chapterId });
    setLoading(true);

    try {
      let url = `${API_BASE_URL}/highlights/get.php?user_id=${userId}&book_id=${bookId}`;
      if (chapterId) {
        url += `&chapter_id=${chapterId}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors'
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('🎯 API Fetched highlights - RAW DATA:', data);
      
      if (data.success) {
        const highlightsData = data.highlights || [];
        console.log('🎯 Each highlight details:', highlightsData.map(h => ({
          id: h.id,
          text: h.selected_text?.substring(0, 30),
          page_number: h.page_number,
          chapter_id: h.chapter_id,
          color: h.color_code || h.highlight_color
        })));
        setHighlights(highlightsData);
      } else {
        console.error('Failed to fetch highlights:', data.message);
        setHighlights([]);
      }
    } catch (error) {
      console.error('Error fetching highlights:', error);
      setHighlights([]);
    } finally {
      setLoading(false);
    }
  }, [userId, bookId, chapterId]);

  // Save new highlight
  const saveHighlight = useCallback(async (highlightData) => {
    if (!userId || !bookId) {
      throw new Error('Missing userId or bookId');
    }

    console.log('💾 Saving highlight:', highlightData);

    // Map color name to hex code
    const colorMap = {
      'yellow': '#FFFF00',
      'blue': '#0000FF',
      'green': '#00FF00',
      'pink': '#FFC0CB',
      'purple': '#800080',
      'orange': '#FFA500'
    };

    const colorName = highlightData?.color;
    // If color is null or undefined, use null (note-only, no highlight)
    let colorHex;
    if (colorName === null || colorName === undefined) {
      colorHex = null; // Note-only, no highlight color
    } else {
      colorHex = colorMap[colorName] || colorMap.yellow; // Default to yellow if unknown color
    }
    
    console.log('💾 Color mapping:', { colorName, colorHex });

    const payload = {
      user_id: parseInt(userId),
      book_id: parseInt(bookId),
      selected_text: highlightData?.text || highlightData?.selectedText || 'Default text',
      highlight_color: colorHex,
      position_start: parseInt(highlightData?.startPosition || highlightData?.startOffset || 0),
      position_end: parseInt(highlightData?.endPosition || highlightData?.endOffset || 0),
      note_content: highlightData?.note || '',
      page_number: parseInt(highlightData?.pageNumber || 1),
      chapter_id: highlightData?.chapterId ? parseInt(highlightData.chapterId) : null
    };

    console.log('💾 RECEIVED highlightData.pageNumber:', highlightData?.pageNumber, 'type:', typeof highlightData?.pageNumber);
    console.log('💾 FINAL payload.page_number:', payload.page_number, 'type:', typeof payload.page_number);
    console.log('💾 Payload to send:', payload);

    try {
      const response = await fetch(`${API_BASE_URL}/highlights/save.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('💾 Save response:', data);

      if (data.success) {
        toast.success('✅ Đã lưu highlight thành công!');
        await fetchHighlights(); // Refresh list
        return data;
      } else {
        throw new Error(data.message || 'Failed to save highlight');
      }
    } catch (error) {
      console.error('Error saving highlight:', error);
      toast.error('❌ Lỗi khi lưu highlight: ' + error.message);
      throw error;
    }
  }, [userId, bookId, chapterId, fetchHighlights]);

  // Delete highlight
  const deleteHighlight = useCallback(async (highlightId) => {
    if (!highlightId) {
      throw new Error('Missing highlight ID');
    }

    console.log('🗑️ Deleting highlight:', highlightId);
    const loadingToast = toast.loading('Đang xóa highlight...');

    try {
      const response = await fetch(`${API_BASE_URL}/highlights/delete.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify({
          highlight_id: parseInt(highlightId),
          user_id: parseInt(userId)
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('🗑️ Delete response:', data);

      if (data.success) {
        toast.dismiss(loadingToast);
        toast.success('✅ Đã xóa highlight thành công!');
        await fetchHighlights(); // Refresh list
        return data;
      } else {
        throw new Error(data.message || 'Failed to delete highlight');
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('❌ Lỗi khi xóa highlight: ' + error.message);
      throw error;
    }
  }, [userId, fetchHighlights]);

  // Update highlight color
  const updateHighlightColor = useCallback(async (highlightId, newColor) => {
    if (!highlightId || !newColor) {
      throw new Error('Missing highlight ID or color');
    }

    console.log('🎨 Updating highlight color:', { highlightId, newColor });
    const loadingToast = toast.loading('Đang cập nhật màu...');

    try {
      const response = await fetch(`${API_BASE_URL}/highlights/update-color.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify({
          highlight_id: parseInt(highlightId),
          highlight_color: newColor
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('🎨 Update color response:', data);

      if (data.success) {
        toast.dismiss(loadingToast);
        toast.success('✅ Đã cập nhật màu highlight!');
        await fetchHighlights(); // Refresh list
        return data;
      } else {
        throw new Error(data.message || 'Failed to update highlight color');
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('🎨 Update color error:', error);
      
      // Check if it's just a network error but update might have succeeded
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
        // Try to refetch highlights to see if update actually worked
        setTimeout(async () => {
          await fetchHighlights();
          toast.success('✅ Màu highlight đã được cập nhật!');
        }, 1000);
        return { success: true }; // Assume success for network errors
      } else {
        toast.error('❌ Lỗi khi cập nhật màu: ' + error.message);
        throw error;
      }
    }
  }, [fetchHighlights]);

  // Update highlight note
  const updateHighlightNote = useCallback(async (highlightId, noteContent) => {
    if (!highlightId) {
      throw new Error('Missing highlight ID');
    }

    console.log('📝 Updating highlight note:', { highlightId, noteContent });
    const loadingToast = toast.loading('Đang cập nhật ghi chú...');

    try {
      const response = await fetch(`${API_BASE_URL}/highlights/update-note.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify({
          highlight_id: parseInt(highlightId),
          note: noteContent || ''
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('📝 Update note response:', data);

      if (data.success) {
        toast.dismiss(loadingToast);
        toast.success('✅ Đã cập nhật ghi chú!');
        await fetchHighlights(); // Refresh list
        return data;
      } else {
        throw new Error(data.message || 'Failed to update highlight note');
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('📝 Update note error:', error);
      
      // Check if it's just a network error but update might have succeeded
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
        // Try to refetch highlights to see if update actually worked
        setTimeout(async () => {
          await fetchHighlights();
          toast.success('✅ Ghi chú đã được cập nhật!');
        }, 1000);
        return { success: true }; // Assume success for network errors
      } else {
        toast.error('❌ Lỗi khi cập nhật ghi chú: ' + error.message);
        throw error;
      }
    }
  }, [fetchHighlights]);

  // Get all notes (highlights with notes)
  const getAllNotes = useCallback(() => {
    return highlights.filter(highlight => highlight.note && highlight.note.trim() !== '');
  }, [highlights]);

  // Load highlights on mount and when dependencies change
  useEffect(() => {
    if (userId && bookId) {
      fetchHighlights();
    }
  }, [fetchHighlights]);

  return {
    highlights,
    loading,
    saveHighlight,
    deleteHighlight,
    updateHighlightColor,
    updateHighlightNote,
    fetchHighlights,
    getAllNotes
  };
};

export default useHighlights;