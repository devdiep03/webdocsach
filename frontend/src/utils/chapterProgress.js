// Chapter Progress Utility Functions
// Các hàm hỗ trợ cập nhật tiến độ đọc theo chapter

/**
 * Cập nhật tiến độ đọc chapter cho sách
 * @param {number} userId - ID của user
 * @param {number} bookId - ID của sách
 * @param {number} currentChapter - Chapter hiện tại (1-based)
 * @param {number} readingTimeMinutes - Thời gian đọc (phút)
 * @param {number} currentPage - Trang hiện tại trong sách (optional)
 * @param {number} totalPages - Tổng số trang (optional)
 * @returns {Promise<Object>} Kết quả cập nhật
 */
export const updateChapterProgress = async (userId, bookId, currentChapter, readingTimeMinutes = 0, currentPage = 1, totalPages = 100) => {
  try {
    const response = await fetch('http://localhost/webdocsach/backend/api/library/update-chapter-progress.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_id: userId,
        book_id: bookId,
        current_chapter: currentChapter,
        current_page: currentPage,
        total_pages: totalPages,
        reading_time_minutes: readingTimeMinutes,
        progress_percentage: Math.round((currentPage / totalPages) * 100)
      })
    });

    const result = await response.json();
    
    if (result.success) {
      console.log('📖 Chapter progress updated:', result.data);
      
      // Trigger refresh event for other components
      window.dispatchEvent(new CustomEvent('chapterProgressUpdated', {
        detail: {
          bookId,
          currentChapter,
          totalChapters: result.data.total_chapters,
          newStatus: result.data.status,
          progressPercentage: result.data.progress_percentage
        }
      }));
      
      return result;
    } else {
      throw new Error(result.message || 'Failed to update chapter progress');
    }
  } catch (error) {
    console.error('❌ Error updating chapter progress:', error);
    throw error;
  }
};

/**
 * Tính toán trạng thái sách dựa trên chapter completion rules
 * @param {number} currentChapter - Chapter hiện tại
 * @param {number} totalChapters - Tổng số chapters
 * @returns {string} Status của sách
 */
export const calculateBookStatus = (currentChapter, totalChapters) => {
  if (currentChapter === 0) {
    return 'want_to_read'; // Chưa đọc chapter nào
  } else if (currentChapter > 0 && currentChapter < totalChapters) {
    return 'currently_reading'; // Đã đọc ít nhất 1 chapter nhưng chưa xong
  } else if (currentChapter >= totalChapters) {
    return 'completed'; // Đã đọc xong chapter cuối
  }
  return 'want_to_read'; // Default
};

/**
 * Tính phần trăm tiến độ dựa trên chapter
 * @param {number} currentChapter - Chapter hiện tại
 * @param {number} totalChapters - Tổng số chapters
 * @returns {number} Phần trăm tiến độ (0-100)
 */
export const calculateChapterProgress = (currentChapter, totalChapters) => {
  if (totalChapters <= 0) return 0;
  return Math.round((currentChapter * 100) / totalChapters);
};

/**
 * Hàm được gọi từ Reader khi user hoàn thành đọc 1 chapter
 * @param {number} userId - ID của user
 * @param {number} bookId - ID của sách  
 * @param {number} chapterNumber - Số chapter vừa hoàn thành
 * @param {number} readingTimeMinutes - Thời gian đọc chapter này
 * @returns {Promise<Object>} Kết quả cập nhật và thông tin trạng thái mới
 */
export const completeChapter = async (userId, bookId, chapterNumber, readingTimeMinutes = 15) => {
  try {
    console.log(`📚 Completing chapter ${chapterNumber} for book ${bookId}`);
    
    const result = await updateChapterProgress(userId, bookId, chapterNumber, readingTimeMinutes);
    
    const { data } = result;
    
    // Log chapter completion
    console.log(`✅ Chapter ${chapterNumber} completed!`, {
      status: data.status,
      progress: `${data.current_chapter}/${data.total_chapters}`,
      percentage: `${data.progress_percentage}%`
    });
    
    // Show notification based on new status
    if (data.status === 'completed') {
      console.log('🎉 Book completed! All chapters finished!');
      // You can trigger a celebration animation or notification here
    } else if (data.status === 'currently_reading') {
      console.log(`📖 Book in progress. Next: Chapter ${data.current_chapter + 1}`);
    }
    
    return result;
  } catch (error) {
    console.error('❌ Error completing chapter:', error);
    throw error;
  }
};

/**
 * Lấy thông tin tiến độ đọc của user cho một sách
 * @param {number} userId - ID của user
 * @param {number} bookId - ID của sách
 * @returns {Promise<Object>} Thông tin tiến độ hiện tại
 */
export const getReadingProgress = async (userId, bookId) => {
  try {
    const response = await fetch(`http://localhost/webdocsach/backend/api/library/get-reading-progress.php?user_id=${userId}&book_id=${bookId}`);
    const result = await response.json();
    
    if (result.success) {
      return result.data;
    } else {
      throw new Error(result.message || 'Failed to get reading progress');
    }
  } catch (error) {
    console.error('❌ Error getting reading progress:', error);
    throw error;
  }
};

// Chapter Progress Event Listeners
export const setupChapterProgressListeners = () => {
  // Listen for chapter completion events
  window.addEventListener('chapterProgressUpdated', (event) => {
    const { bookId, currentChapter, totalChapters, newStatus, progressPercentage } = event.detail;
    
    console.log('📊 Chapter progress event received:', {
      bookId,
      chapter: `${currentChapter}/${totalChapters}`,
      status: newStatus,
      progress: `${progressPercentage}%`
    });
    
    // You can add additional logic here, like:
    // - Update local state
    // - Show notifications
    // - Update UI components
    // - Trigger analytics events
  });
};

// Chapter-based Status Rules Documentation
export const CHAPTER_STATUS_RULES = {
  'want_to_read': {
    description: 'Chưa đọc chapter nào',
    condition: 'current_chapter === 0',
    color: 'yellow'
  },
  'currently_reading': {
    description: 'Đã đọc ít nhất 1 chapter nhưng chưa xong',
    condition: '0 < current_chapter < total_chapters',
    color: 'blue'
  },
  'completed': {
    description: 'Đã đọc xong chapter cuối cùng',
    condition: 'current_chapter >= total_chapters',
    color: 'green'
  }
};