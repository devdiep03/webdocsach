<?php
// Database connection should be available from parent file

/**
 * Đếm số từ hỗ trợ tiếng Việt và tất cả ngôn ngữ
 * @param string $text Văn bản cần đếm
 * @return int Số từ
 */
function count_words_universal($text) {
    if (empty($text)) {
        return 0;
    }
    
    // Loại bỏ HTML tags
    $text = strip_tags($text);
    
    // Loại bỏ khoảng trắng thừa và ký tự đặc biệt
    $text = preg_replace('/\s+/', ' ', $text);
    $text = trim($text);
    
    if (empty($text)) {
        return 0;
    }
    
    // Đếm từ bằng cách tách theo khoảng trắng (hoạt động với mọi ngôn ngữ)
    // Cũng đếm cả số và ký tự đặc biệt như một "từ"
    $words = preg_split('/\s+/u', $text, -1, PREG_SPLIT_NO_EMPTY);
    
    return count($words);
}

/**
 * Cập nhật thống kê sách sau khi thay đổi chương (thêm/xóa/sửa)
 * @param int $book_id ID của sách
 * @return bool true nếu thành công, false nếu thất bại
 */
function update_book_stats_after_chapter_change($book_id, $conn = null) {
    if (!$conn) {
        global $conn;
    }
    
    try {
        // Tính tổng số trang bằng cách cộng số trang của từng chapter (400 từ = 1 trang)
        $stmt = $conn->prepare("SELECT word_count FROM book_chapters WHERE book_id = ?");
        $stmt->execute([$book_id]);
        $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $total_pages = 0;
        foreach ($chapters as $chapter) {
            $word_count = $chapter['word_count'] ?? 0;
            $chapter_pages = max(1, ceil($word_count / 400));
            $total_pages += $chapter_pages;
        }
        
        // Nếu không có chapter nào, tối thiểu 1 trang
        $total_pages = max(1, $total_pages);
        
        // Cập nhật total_pages trong bảng books
        $update_stmt = $conn->prepare("UPDATE books SET total_pages = ? WHERE id = ?");
        $update_success = $update_stmt->execute([$total_pages, $book_id]);
        
        return $update_success;
    } catch (Exception $e) {
        error_log("Error updating book stats: " . $e->getMessage());
        return false;
    }
}

/**
 * Lấy số thứ tự tiếp theo cho chương mới
 * @param int $book_id ID của sách
 * @return int số thứ tự cho chương mới
 */
function get_next_chapter_order($book_id, $conn = null) {
    if (!$conn) {
        global $conn;
    }
    
    try {
        $stmt = $conn->prepare("SELECT MAX(chapter_number) as max_number FROM book_chapters WHERE book_id = ?");
        $stmt->execute([$book_id]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $max_number = $result['max_number'] ?? 0;
        
        return $max_number + 1;
    } catch (Exception $e) {
        error_log("Error getting next chapter order: " . $e->getMessage());
        return 1;
    }
}

/**
 * Sắp xếp lại thứ tự chương sau khi xóa
 * @param int $book_id ID của sách
 * @return bool true nếu thành công, false nếu thất bại
 */
function reorder_chapters_after_delete($book_id, $conn = null) {
    if (!$conn) {
        global $conn;
    }
    
    try {
        // Lấy tất cả chương theo thứ tự hiện tại
        $stmt = $conn->prepare("SELECT id FROM book_chapters WHERE book_id = ? ORDER BY chapter_number ASC");
        $stmt->execute([$book_id]);
        
        $chapters = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $chapters[] = $row['id'];
        }
        
        // Cập nhật lại thứ tự từ 1, 2, 3...
        $update_stmt = $conn->prepare("UPDATE book_chapters SET chapter_number = ? WHERE id = ?");
        foreach ($chapters as $index => $chapter_id) {
            $new_order = $index + 1;
            $update_stmt->execute([$new_order, $chapter_id]);
        }
        
        return true;
    } catch (Exception $e) {
        error_log("Error reordering chapters: " . $e->getMessage());
        return false;
    }
}
?>