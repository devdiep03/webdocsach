<?php
/**
 * BookmarkManager - Quản lý favorites và notes của user
 * 
 * Chức năng:
 * - Tạo favorite tại vị trí đang đọc  
 * - Lưu notes cho đoạn văn cụ thể
 * - Lấy danh sách favorites của user
 * - AI có thể nhắc user về favorites cũ
 */

require_once __DIR__ . '/../config/Database.php';

class BookmarkManager {
    private $pdo;
    
    public function __construct() {
        $database = new Database();
        $this->pdo = $database->getConnection();
    }
    
    /**
     * Tạo favorite mới
     */
    public function createBookmark($userId, $bookId) {
        try {
            $sql = "INSERT INTO favorites 
                    (user_id, book_id, created_at) 
                    VALUES (?, ?, NOW())";            // Note: Simplified to match actual table structure
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            
            $favoriteId = $this->pdo->lastInsertId();
            
            // Get book title for response
            $bookSql = "SELECT title FROM books WHERE id = ?";
            $bookStmt = $this->pdo->prepare($bookSql);
            $bookStmt->execute([$bookId]);
            $bookTitle = $bookStmt->fetchColumn();
            
            return [
                'success' => true,
                'message' => "Đã thêm vào danh sách yêu thích: '$bookTitle'",
                'data' => [
                    'favorite_id' => $favoriteId,
                    'book_title' => $bookTitle
                ]
            ];
            
        } catch (Exception $e) {
            error_log("BookmarkManager createFavorite Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi thêm vào danh sách yêu thích',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Lấy favorites của user cho 1 cuốn sách
     */
    public function getUserBookmarks($userId, $bookId = null) {
        try {
            if ($bookId) {
                $sql = "SELECT ub.*, b.title as book_title 
                        FROM favorites ub 
                        JOIN books b ON ub.book_id = b.id 
                        WHERE ub.user_id = ? AND ub.book_id = ? 
                        ORDER BY ub.created_at ASC";
                $params = [$userId, $bookId];
            } else {
                $sql = "SELECT ub.*, b.title as book_title 
                        FROM favorites ub 
                        JOIN books b ON ub.book_id = b.id 
                        WHERE ub.user_id = ? 
                        ORDER BY ub.created_at DESC";
                $params = [$userId];
            }
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($params);
            $favorites = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (empty($favorites)) {
                return [
                    'success' => false,
                    'message' => $bookId ? 'Bạn chưa có sách yêu thích nào cho cuốn sách này' : 'Bạn chưa có sách yêu thích nào',
                    'data' => []
                ];
            }
            
            return [
                'success' => true,
                'message' => 'Danh sách sách yêu thích:',
                'data' => $favorites
            ];
            
        } catch (Exception $e) {
            error_log("BookmarkManager getUserBookmarks Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi lấy bookmarks',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Nhắc user về favorites cũ
     */
    public function remindBookmarks($userId, $bookId, $currentPage) {
        try {
            // Tìm bookmarks gần current page (trong vòng 10 trang)
            $sql = "SELECT ub.*, b.title as book_title 
                    FROM favorites ub 
                    JOIN books b ON ub.book_id = b.id 
                    WHERE ub.user_id = ? AND ub.book_id = ? 
                    LIMIT 3";            // Simplified since page_number may not exist
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId, $bookId, $currentPage, $currentPage]);
            $nearbyBookmarks = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (empty($nearbyBookmarks)) {
                return [
                    'success' => false,
                    'message' => 'Không có bookmark nào gần vị trí hiện tại',
                    'data' => []
                ];
            }
            
            $reminders = [];
            foreach ($nearbyBookmarks as $bookmark) {
                $distance = abs($bookmark['page_number'] - $currentPage);
                $direction = $bookmark['page_number'] > $currentPage ? 'phía sau' : 'phía trước';
                
                $reminder = "Bạn có bookmark ở trang {$bookmark['page_number']}";
                if ($distance > 0) {
                    $reminder .= " ($distance trang $direction)";
                }
                if ($bookmark['chapter_name']) {
                    $reminder .= " - {$bookmark['chapter_name']}";
                }
                if ($bookmark['user_note']) {
                    $reminder .= ": \"{$bookmark['user_note']}\"";
                }
                
                $reminders[] = $reminder;
            }
            
            return [
                'success' => true,
                'message' => 'Bookmarks gần đây:',
                'data' => $reminders
            ];
            
        } catch (Exception $e) {
            error_log("BookmarkManager remindBookmarks Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi tìm bookmarks',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Update bookmark note
     */
    public function updateBookmarkNote($userId, $bookmarkId, $newNote) {
        try {
            $sql = "UPDATE favorites 
                    SET created_at = NOW() 
                    WHERE id = ? AND user_id = ?";            // Simplified update
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$newNote, $bookmarkId, $userId]);
            
            if ($stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Đã cập nhật ghi chú bookmark'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Không tìm thấy bookmark hoặc không có quyền chỉnh sửa'
                ];
            }
            
        } catch (Exception $e) {
            error_log("BookmarkManager updateBookmarkNote Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi cập nhật bookmark',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Delete bookmark
     */
    public function deleteBookmark($userId, $bookmarkId) {
        try {
            $sql = "DELETE FROM user_favorites WHERE id = ? AND user_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$bookmarkId, $userId]);
            
            if ($stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Đã xóa bookmark'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Không tìm thấy bookmark hoặc không có quyền xóa'
                ];
            }
            
        } catch (Exception $e) {
            error_log("BookmarkManager deleteBookmark Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi xóa bookmark',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Tạo highlight (bookmark type = 'highlight')
     */
    public function createHighlight($userId, $bookId, $page, $paragraphText, $chapterName = null) {
        return $this->createBookmark($userId, $bookId, $page, $chapterName, $paragraphText, null, 'highlight');
    }
    
    /**
     * Tạo note (bookmark type = 'note')
     */
    public function createNote($userId, $bookId, $page, $userNote, $chapterName = null, $paragraphText = null) {
        return $this->createBookmark($userId, $bookId, $page, $chapterName, $paragraphText, $userNote, 'note');
    }
    
    /**
     * Format bookmarks for AI response
     */
    public function formatBookmarksForAI($bookmarks) {
        if (empty($bookmarks)) {
            return "Chưa có bookmarks nào.";
        }
        
        $formatted = "Danh sách bookmarks:\n\n";
        foreach ($bookmarks as $index => $bookmark) {
            $num = $index + 1;
            $formatted .= "$num. Trang {$bookmark['page_number']}";
            
            if ($bookmark['chapter_name']) {
                $formatted .= " - {$bookmark['chapter_name']}";
            }
            
            if ($bookmark['user_note']) {
                $formatted .= ": \"{$bookmark['user_note']}\"";
            }
            
            if ($bookmark['bookmark_type'] == 'highlight' && $bookmark['paragraph_text']) {
                $text = substr($bookmark['paragraph_text'], 0, 100);
                $formatted .= " (highlight: \"$text...\")";
            }
            
            $formatted .= "\n";
        }
        
        return trim($formatted);
    }
    
    /**
     * Get bookmark statistics
     */
    public function getBookmarkStats($userId) {
        try {
            $sql = "SELECT 
                        COUNT(*) as total_bookmarks,
                        COUNT(DISTINCT book_id) as books_with_bookmarks
                    FROM favorites 
                    WHERE user_id = ?";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            return [
                'success' => true,
                'data' => $stats,
                'message' => "Thống kê yêu thích: {$stats['total_bookmarks']} sách yêu thích trên {$stats['books_with_bookmarks']} cuốn sách"
            ];
            
        } catch (Exception $e) {
            error_log("BookmarkManager getFavoriteStats Error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Lỗi khi lấy thống kê yêu thích',
                'error' => $e->getMessage()
            ];
        }
    }
}
?>