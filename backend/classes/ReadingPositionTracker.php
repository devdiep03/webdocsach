<?php
/**
 * ReadingPositionTracker - Quản lý vị trí đọc của user
 * 
 * Chức năng:
 * - Track current page, chapter cho mỗi user/book
 * - Update reading progress 
 * - Suggest continue reading từ vị trí dừng
 * - Log reading activities
 */

require_once __DIR__ . '/../config/Database.php';

class ReadingPositionTracker {
    private $pdo;
    
    public function __construct() {
        $database = new Database();
        $this->pdo = $database->getConnection();
    }
    
    /**
     * Update vị trí đọc hiện tại của user
     */
    public function updatePosition($userId, $bookId, $page, $chapter = null, $sessionId = null) {
        try {
            // Update reading_sessions table
            $sql = "INSERT INTO reading_sessions (user_id, book_id, current_page, current_chapter, reading_status, last_read_at) 
                    VALUES (?, ?, ?, ?, 'reading', NOW()) 
                    ON DUPLICATE KEY UPDATE 
                    current_page = VALUES(current_page),
                    current_chapter = VALUES(current_chapter),
                    reading_status = VALUES(reading_status),
                    last_read_at = NOW(),
                    progress_percentage = ROUND((VALUES(current_page) / (SELECT total_pages FROM books WHERE id = VALUES(book_id))) * 100, 2)";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId, $page, $chapter]);
            
            // Log the activity
            if ($sessionId) {
                $this->logReadingActivity($userId, $bookId, $sessionId, 'page_change', null, $page, $chapter);
            }
            
            return [
                'success' => true,
                'message' => "Đã cập nhật vị trí đọc: trang $page" . ($chapter ? ", $chapter" : ""),
                'data' => [
                    'page' => $page,
                    'chapter' => $chapter,
                    'progress' => $this->calculateProgress($bookId, $page)
                ]
            ];
            
        } catch (Exception $e) {
            error_log("ReadingPositionTracker Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi cập nhật vị trí đọc',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Lấy vị trí đọc hiện tại của user cho 1 cuốn sách
     */
    public function getCurrentPosition($userId, $bookId) {
        try {
            $sql = "SELECT rs.*, b.title, b.total_pages, 
                           bc.title as chapter_title,
                           ROUND((rs.current_page / b.total_pages) * 100, 2) as progress_percentage
                    FROM reading_sessions rs 
                    JOIN books b ON rs.book_id = b.id 
                    LEFT JOIN book_chapters bc ON b.id = bc.book_id AND bc.chapter_number = rs.current_chapter
                    WHERE rs.user_id = ? AND rs.book_id = ? 
                    ORDER BY rs.last_read_at DESC 
                    LIMIT 1";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result) {
                return [
                    'success' => true,
                    'data' => $result,
                    'message' => "Vị trí đọc hiện tại: trang {$result['current_page']}" . 
                               ($result['chapter_title'] ? " - {$result['chapter_title']}" : "") .
                               " ({$result['progress_percentage']}%)"
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Chưa có lịch sử đọc cho cuốn sách này',
                    'data' => null
                ];
            }
            
        } catch (Exception $e) {
            error_log("getCurrentPosition Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi lấy vị trí đọc',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Gợi ý tiếp tục đọc cho user
     */
    public function suggestContinueReading($userId) {
        try {
            $sql = "SELECT rs.*, b.title, b.total_pages,
                           bc.title as chapter_title,
                           ROUND((rs.current_page / b.total_pages) * 100, 2) as progress_percentage,
                           TIMESTAMPDIFF(HOUR, rs.last_read_at, NOW()) as hours_since_read
                    FROM reading_sessions rs 
                    JOIN books b ON rs.book_id = b.id 
                    LEFT JOIN book_chapters bc ON b.id = bc.book_id AND bc.chapter_number = rs.current_chapter
                    WHERE rs.user_id = ? 
                    AND rs.reading_status IN ('reading', 'paused')
                    AND rs.progress_percentage < 100
                    ORDER BY rs.last_read_at DESC 
                    LIMIT 5";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (empty($results)) {
                return [
                    'success' => false,
                    'message' => 'Bạn chưa có sách nào đang đọc',
                    'data' => []
                ];
            }
            
            $suggestions = [];
            foreach ($results as $book) {
                $timeMsg = '';
                if ($book['hours_since_read'] < 24) {
                    $timeMsg = $book['hours_since_read'] . ' giờ trước';
                } else {
                    $days = floor($book['hours_since_read'] / 24);
                    $timeMsg = $days . ' ngày trước';
                }
                
                $suggestions[] = [
                    'book_id' => $book['book_id'],
                    'title' => $book['title'],
                    'current_page' => $book['current_page'],
                    'chapter' => $book['chapter_title'],
                    'progress' => $book['progress_percentage'],
                    'last_read' => $timeMsg,
                    'suggestion' => "Bạn đang dừng ở trang {$book['current_page']} cuốn ' {$book['title']} '" . 
                                  ($book['chapter_title'] ? " - {$book['chapter_title']}" : "") . 
                                  " ({$book['progress_percentage']}%). Đọc cách đây $timeMsg. Có muốn đọc tiếp không?"
                ];
            }
            
            return [
                'success' => true,
                'message' => 'Gợi ý đọc tiếp:',
                'data' => $suggestions
            ];
            
        } catch (Exception $e) {
            error_log("suggestContinueReading Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi lấy gợi ý đọc',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Lấy chapter info dựa trên page
     */
    public function getChapterByPage($bookId, $page) {
        try {
            $sql = "SELECT * FROM book_chapters 
                    WHERE book_id = ? 
                    ORDER BY chapter_number ASC";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$bookId]);
            $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Simple logic: assume each chapter is roughly equal pages
            // In real app, would have start_page/end_page in book_chapters
            $totalChapters = count($chapters);
            if ($totalChapters > 0) {
                // Get total pages for this book
                $bookSql = "SELECT total_pages FROM books WHERE id = ?";
                $bookStmt = $this->pdo->prepare($bookSql);
                $bookStmt->execute([$bookId]);
                $totalPages = $bookStmt->fetchColumn();
                
                if ($totalPages > 0) {
                    $pagesPerChapter = ceil($totalPages / $totalChapters);
                    $chapterNumber = min(ceil($page / $pagesPerChapter), $totalChapters);
                    
                    return $chapters[$chapterNumber - 1] ?? null;
                }
            }
            
            return null;
            
        } catch (Exception $e) {
            error_log("getChapterByPage Error: " . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Mark sách as completed
     */
    public function markCompleted($userId, $bookId, $sessionId = null) {
        try {
            $sql = "UPDATE reading_sessions 
                    SET reading_status = 'completed', 
                        progress_percentage = 100,
                        last_read_at = NOW()
                    WHERE user_id = ? AND book_id = ?";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            
            // Log completion
            if ($sessionId) {
                $this->logReadingActivity($userId, $bookId, $sessionId, 'reading_completed');
            }
            
            return [
                'success' => true,
                'message' => 'Chúc mừng! Bạn đã hoàn thành cuốn sách này.'
            ];
            
        } catch (Exception $e) {
            error_log("markCompleted Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi đánh dấu hoàn thành',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Log reading activity 
     */
    private function logReadingActivity($userId, $bookId, $sessionId, $actionType, $fromPage = null, $toPage = null, $chapter = null) {
        try {
            $sql = "INSERT INTO reading_progress_log 
                    (user_id, book_id, session_id, action_type, from_page, to_page, chapter_name) 
                    VALUES (?, ?, ?, ?, ?, ?, ?)";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId, $sessionId, $actionType, $fromPage, $toPage, $chapter]);
            
        } catch (Exception $e) {
            error_log("logReadingActivity Error: " . $e->getMessage());
        }
    }
    
    /**
     * Calculate progress percentage
     */
    private function calculateProgress($bookId, $currentPage) {
        try {
            $sql = "SELECT total_pages FROM books WHERE id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$bookId]);
            $totalPages = $stmt->fetchColumn();
            
            if ($totalPages > 0) {
                return round(($currentPage / $totalPages) * 100, 2);
            }
            
            return 0;
            
        } catch (Exception $e) {
            return 0;
        }
    }
    
    /**
     * Get reading stats for user
     */
    public function getReadingStats($userId) {
        try {
            $sql = "SELECT 
                        COUNT(DISTINCT book_id) as total_books,
                        COUNT(CASE WHEN reading_status = 'completed' THEN 1 END) as completed_books,
                        COUNT(CASE WHEN reading_status = 'reading' THEN 1 END) as currently_reading,
                        AVG(progress_percentage) as avg_progress,
                        SUM(reading_time_minutes) as total_reading_time
                    FROM reading_sessions 
                    WHERE user_id = ?";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            return [
                'success' => true,
                'data' => $stats,
                'message' => "Thống kê đọc: {$stats['total_books']} sách, {$stats['completed_books']} hoàn thành, {$stats['currently_reading']} đang đọc"
            ];
            
        } catch (Exception $e) {
            error_log("getReadingStats Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi lấy thống kê đọc',
                'error' => $e->getMessage()
            ];
        }
    }
}
?>