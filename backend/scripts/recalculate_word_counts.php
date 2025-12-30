<?php
/**
 * Script để tính lại word_count và total_pages cho tất cả các chapter hiện có
 * Chạy script này một lần để sửa dữ liệu cũ
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../api/helpers/book_helpers.php';

echo "===== Bắt đầu tính lại word count và page count =====\n\n";

try {
    $database = new Database();
    $conn = $database->getConnection();
    
    if (!$conn) {
        throw new Exception("Không thể kết nối database");
    }
    
    // Lấy tất cả chapters
    $stmt = $conn->query("SELECT id, book_id, content FROM book_chapters ORDER BY book_id, chapter_number");
    $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Tìm thấy " . count($chapters) . " chapters cần cập nhật\n\n";
    
    $updated_count = 0;
    $book_ids_updated = [];
    
    // Cập nhật từng chapter
    $update_stmt = $conn->prepare("UPDATE book_chapters SET word_count = ?, reading_time_minutes = ? WHERE id = ?");
    
    foreach ($chapters as $chapter) {
        $chapter_id = $chapter['id'];
        $book_id = $chapter['book_id'];
        $content = $chapter['content'] ?? '';
        
        // Tính word count mới
        $word_count = count_words_universal($content);
        $reading_time_minutes = max(1, ceil($word_count * 0.4 / 60));
        
        // Cập nhật chapter
        if ($update_stmt->execute([$word_count, $reading_time_minutes, $chapter_id])) {
            $updated_count++;
            echo "✓ Chapter ID $chapter_id (Book ID $book_id): $word_count từ, $reading_time_minutes phút đọc\n";
            
            // Đánh dấu book cần cập nhật total_pages
            if (!in_array($book_id, $book_ids_updated)) {
                $book_ids_updated[] = $book_id;
            }
        } else {
            echo "✗ Lỗi cập nhật Chapter ID $chapter_id\n";
        }
    }
    
    echo "\n===== Đã cập nhật $updated_count chapters =====\n\n";
    
    // Cập nhật total_pages cho các sách
    echo "===== Cập nhật total_pages cho các sách =====\n\n";
    
    $books_updated = 0;
    foreach ($book_ids_updated as $book_id) {
        if (update_book_stats_after_chapter_change($book_id, $conn)) {
            $books_updated++;
            
            // Lấy thông tin sách sau khi cập nhật
            $book_stmt = $conn->prepare("SELECT title, total_pages FROM books WHERE id = ?");
            $book_stmt->execute([$book_id]);
            $book = $book_stmt->fetch(PDO::FETCH_ASSOC);
            
            echo "✓ Sách ID $book_id (" . ($book['title'] ?? 'N/A') . "): " . $book['total_pages'] . " trang\n";
        } else {
            echo "✗ Lỗi cập nhật total_pages cho Sách ID $book_id\n";
        }
    }
    
    echo "\n===== Hoàn thành! Đã cập nhật $books_updated sách =====\n";
    
} catch (Exception $e) {
    echo "LỖI: " . $e->getMessage() . "\n";
    exit(1);
}
?>
