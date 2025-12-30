<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Hiển thị thống kê hiện tại vs thực tế
        $books_stmt = $pdo->query("
            SELECT 
                b.id,
                b.title,
                COALESCE(bc.actual_chapters, 0) as current_chapters,
                b.total_pages as current_pages,
                COALESCE(bc.actual_chapters, 0) as actual_chapters,
                COALESCE(bc.total_words, 0) as total_words,
                CASE 
                    WHEN COALESCE(bc.total_words, 0) > 0 THEN CEIL(COALESCE(bc.total_words, 0) / 250.0)
                    ELSE b.total_pages
                END as calculated_pages
            FROM books b
            LEFT JOIN (
                SELECT 
                    book_id,
                    COUNT(*) as actual_chapters,
                    SUM(word_count) as total_words
                FROM book_chapters 
                GROUP BY book_id
            ) bc ON b.id = bc.book_id
            WHERE b.is_active = 1
            ORDER BY b.id
        ");
        
        $books = $books_stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $books,
            'summary' => [
                'total_books' => count($books),
                'books_with_chapters' => count(array_filter($books, fn($b) => $b['actual_chapters'] > 0)),
                'total_current_chapters' => array_sum(array_column($books, 'current_chapters')),
                'total_actual_chapters' => array_sum(array_column($books, 'actual_chapters'))
            ]
        ], JSON_UNESCAPED_UNICODE);
    }
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Cập nhật số chương và trang từ dữ liệu thực tế
        $input = json_decode(file_get_contents('php://input'), true);
        $update_all = $input['update_all'] ?? false;
        
        if ($update_all) {
            // Cập nhật tất cả sách - chỉ cập nhật total_pages từ word_count
            $update_stmt = $pdo->prepare("
                UPDATE books b
                LEFT JOIN (
                    SELECT 
                        book_id,
                        COUNT(*) as actual_chapters,
                        SUM(word_count) as total_words
                    FROM book_chapters 
                    GROUP BY book_id
                ) bc ON b.id = bc.book_id
                SET 
                    b.total_pages = CASE 
                        WHEN COALESCE(bc.total_words, 0) > 0 THEN CEIL(COALESCE(bc.total_words, 0) / 250.0)
                        WHEN b.total_pages > 0 THEN b.total_pages
                        ELSE 200
                    END,
                    b.updated_at = NOW()
                WHERE b.is_active = 1
            ");
            
            $update_stmt->execute();
            $affected_rows = $update_stmt->rowCount();
            
            echo json_encode([
                'success' => true,
                'message' => "Đã cập nhật {$affected_rows} sách với dữ liệu thực tế",
                'affected_rows' => $affected_rows
            ], JSON_UNESCAPED_UNICODE);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Cần tham số update_all = true để cập nhật'
            ], JSON_UNESCAPED_UNICODE);
        }
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>