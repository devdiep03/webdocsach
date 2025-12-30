<?php
header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $user_id = $_GET['user_id'] ?? 1;
    
    $results = [];
    
    // 1. Tìm những sách đã đọc nhưng chưa có trong library
    $missing_query = "
        SELECT 
            rs.book_id,
            rs.progress_percentage,
            rs.current_page,
            rs.last_read_at,
            b.title,
            CASE 
                WHEN rs.progress_percentage >= 99.5 THEN 'completed'
                WHEN rs.progress_percentage > 0 THEN 'reading'
                ELSE 'want_to_read'
            END as suggested_status
        FROM reading_sessions rs
        LEFT JOIN books b ON rs.book_id = b.id
        LEFT JOIN personal_library pl ON rs.user_id = pl.user_id AND rs.book_id = pl.book_id
        WHERE rs.user_id = :user_id 
        AND pl.id IS NULL
        GROUP BY rs.book_id
        HAVING MAX(rs.last_read_at)
    ";
    
    $stmt = $pdo->prepare($missing_query);
    $stmt->execute([':user_id' => $user_id]);
    $missing_books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // 2. Thêm các sách missing vào library
    foreach ($missing_books as $book) {
        $insert_query = "
            INSERT INTO personal_library (
                user_id, book_id, status, added_at, started_at
            ) VALUES (
                :user_id, :book_id, :status, NOW(),
                CASE WHEN :status = 'reading' THEN NOW() ELSE NULL END
            )
        ";
        
        $insert_stmt = $pdo->prepare($insert_query);
        $success = $insert_stmt->execute([
            ':user_id' => $user_id,
            ':book_id' => $book['book_id'],
            ':status' => $book['suggested_status']
        ]);
        
        if ($success) {
            $results[] = [
                'action' => 'added_to_library',
                'book_id' => $book['book_id'],
                'title' => $book['title'],
                'status' => $book['suggested_status'],
                'progress' => $book['progress_percentage']
            ];
        }
    }
    
    // 3. Cập nhật các sách đã có trong library nhưng sai progress/status
    $sync_query = "
        SELECT 
            pl.id as library_id,
            pl.book_id,
            pl.status as current_status,
            rs.progress_percentage as actual_progress,
            rs.current_page as actual_page,
            b.title,
            CASE 
                WHEN rs.progress_percentage >= 99.5 THEN 'completed'
                WHEN rs.progress_percentage > 0 AND pl.status = 'want_to_read' THEN 'reading'
                ELSE pl.status
            END as suggested_status
        FROM personal_library pl
        JOIN (
            SELECT 
                user_id, book_id, 
                progress_percentage, current_page,
                ROW_NUMBER() OVER (PARTITION BY user_id, book_id ORDER BY last_read_at DESC) as rn
            FROM reading_sessions
        ) rs ON pl.user_id = rs.user_id AND pl.book_id = rs.book_id AND rs.rn = 1
        LEFT JOIN books b ON pl.book_id = b.id
        WHERE pl.user_id = :user_id
        AND (
            (rs.progress_percentage >= 99.5 AND pl.status != 'completed')
        )
    ";
    
    $stmt = $pdo->prepare($sync_query);
    $stmt->execute([':user_id' => $user_id]);
    $books_to_update = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($books_to_update as $book) {
        $update_query = "
            UPDATE personal_library SET 
                status = :status,
                completed_at = CASE 
                    WHEN :status = 'completed' AND completed_at IS NULL THEN NOW()
                    ELSE completed_at
                END
            WHERE id = :library_id
        ";
        
        $update_stmt = $pdo->prepare($update_query);
        $success = $update_stmt->execute([
            ':status' => $book['suggested_status'],
            ':library_id' => $book['library_id']
        ]);
        
        if ($success) {
            $results[] = [
                'action' => 'updated_library',
                'book_id' => $book['book_id'],
                'title' => $book['title'],
                'old_status' => $book['current_status'],
                'new_status' => $book['suggested_status'],
                'progress' => $book['actual_progress']
            ];
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Đồng bộ thành công',
        'data' => [
            'user_id' => $user_id,
            'total_updates' => count($results),
            'updates' => $results
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>