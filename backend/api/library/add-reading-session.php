<?php
// add-reading-session.php - API thêm phiên đọc sách
mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    // Khởi tạo database connection
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception("Database connection failed");
    }

    // Chỉ cho phép POST request
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        echo json_encode([
            'success' => false,
            'message' => 'Only POST method allowed'
        ]);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    $user_id = $input['user_id'] ?? null;
    $book_id = $input['book_id'] ?? null;
    $reading_time_minutes = $input['reading_time_minutes'] ?? 0;
    $pages_read = $input['pages_read'] ?? 0;
    $progress_before = $input['progress_before'] ?? 0.00;
    $progress_after = $input['progress_after'] ?? 0.00;
    $reading_location = $input['reading_location'] ?? null;
    $mood_rating = $input['mood_rating'] ?? null;
    $notes = $input['notes'] ?? null;
    $session_date = $input['session_date'] ?? date('Y-m-d');

    // Validation
    if (!$user_id || !$book_id) {
        echo json_encode([
            'success' => false,
            'message' => 'User ID và Book ID là bắt buộc'
        ]);
        exit;
    }

    if ($reading_time_minutes < 0 || $pages_read < 0) {
        echo json_encode([
            'success' => false,
            'message' => 'Thời gian đọc và số trang phải >= 0'
        ]);
        exit;
    }

    $pdo->beginTransaction();

    // Thêm reading session
    $insertQuery = "
        INSERT INTO reading_history (
            user_id, book_id, session_date, reading_time_minutes, 
            pages_read, progress_before, progress_after, 
            reading_location, mood_rating, notes
        ) VALUES (
            :user_id, :book_id, :session_date, :reading_time_minutes,
            :pages_read, :progress_before, :progress_after,
            :reading_location, :mood_rating, :notes
        )
    ";

    $insertStmt = $pdo->prepare($insertQuery);
    $insertStmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $insertStmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
    $insertStmt->bindParam(':session_date', $session_date);
    $insertStmt->bindParam(':reading_time_minutes', $reading_time_minutes, PDO::PARAM_INT);
    $insertStmt->bindParam(':pages_read', $pages_read, PDO::PARAM_INT);
    $insertStmt->bindParam(':progress_before', $progress_before);
    $insertStmt->bindParam(':progress_after', $progress_after);
    $insertStmt->bindParam(':reading_location', $reading_location);
    $insertStmt->bindParam(':mood_rating', $mood_rating, PDO::PARAM_INT);
    $insertStmt->bindParam(':notes', $notes);
    $insertStmt->execute();

    $session_id = $pdo->lastInsertId();

    // Cập nhật thông tin sách trong user_library
    $updateLibraryQuery = "
        INSERT INTO user_library (
            user_id, book_id, status, progress_percentage, 
            current_page, total_reading_time_minutes
        ) VALUES (
            ?, ?, 'currently_reading', ?, ?, ?
        ) ON DUPLICATE KEY UPDATE
            progress_percentage = VALUES(progress_percentage),
            current_page = CASE 
                WHEN VALUES(current_page) > current_page THEN VALUES(current_page)
                ELSE current_page 
            END,
            total_reading_time_minutes = total_reading_time_minutes + VALUES(total_reading_time_minutes),
            status = CASE 
                WHEN VALUES(progress_percentage) >= 99.5 THEN 'completed'
                WHEN status = 'want_to_read' THEN 'currently_reading'
                ELSE status
            END,
            date_completed = CASE 
                WHEN VALUES(progress_percentage) >= 99.5 AND date_completed IS NULL THEN NOW()
                ELSE date_completed
            END
    ";

    $current_page = $progress_before > 0 ? 
        round(($progress_after / 100) * ($input['total_pages'] ?? 100)) : 
        $pages_read;

    $updateStmt = $pdo->prepare($updateLibraryQuery);
    $updateStmt->execute([
        $user_id, 
        $book_id, 
        $progress_after, 
        $current_page, 
        $reading_time_minutes
    ]);

    // Cập nhật user stats
    $updateStatsQuery = "
        INSERT INTO user_reading_stats (
            user_id, total_reading_time_minutes, total_pages_read, last_reading_date
        ) VALUES (
            ?, ?, ?, ?
        ) ON DUPLICATE KEY UPDATE
            total_reading_time_minutes = total_reading_time_minutes + VALUES(total_reading_time_minutes),
            total_pages_read = total_pages_read + VALUES(total_pages_read),
            last_reading_date = VALUES(last_reading_date)
    ";

    $statsStmt = $pdo->prepare($updateStatsQuery);
    $statsStmt->execute([
        $user_id, 
        $reading_time_minutes, 
        $pages_read, 
        $session_date
    ]);

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Đã ghi lại phiên đọc thành công',
        'data' => [
            'session_id' => $session_id,
            'user_id' => $user_id,
            'book_id' => $book_id,
            'reading_time_minutes' => $reading_time_minutes,
            'progress_change' => $progress_after - $progress_before,
            'session_date' => $session_date
        ]
    ]);

} catch (Exception $e) {
    if (isset($pdo)) {
        $pdo->rollBack();
    }
    
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>