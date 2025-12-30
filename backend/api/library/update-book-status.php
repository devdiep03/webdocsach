<?php
// update-book-status.php - API cập nhật trạng thái sách trong thư viện
mb_internal_encoding('UTF-8'); mb_http_output('UTF-8'); header('Content-Type: application/json; charset=utf-8'); header('Access-Control-Allow-Origin: *'); header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS'); header('Access-Control-Allow-Headers: Content-Type, Authorization');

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

    // Lấy dữ liệu từ request
    $input = json_decode(file_get_contents('php://input'), true);
    
    $user_id = $input['user_id'] ?? null;
    $book_id = $input['book_id'] ?? null;
    $status = $input['status'] ?? null;
    $progress_percentage = $input['progress_percentage'] ?? null;
    $current_page = $input['current_page'] ?? null;
    $rating = $input['rating'] ?? null;
    $personal_notes = $input['personal_notes'] ?? null;
    $last_read_position = $input['last_read_position'] ?? null;

    // Validation
    if (!$user_id || !$book_id || !$status) {
        echo json_encode([
            'success' => false,
            'message' => 'User ID, Book ID và Status là bắt buộc'
        ]);
        exit;
    }

    $validStatuses = ['want_to_read', 'currently_reading', 'completed', 'bookmarked'];
    if (!in_array($status, $validStatuses)) {
        echo json_encode([
            'success' => false,
            'message' => 'Status không hợp lệ. Phải là: ' . implode(', ', $validStatuses)
        ]);
        exit;
    }

    // 🚫 VALIDATION: Không cho phép đánh dấu "completed" nếu chưa đọc xong
    if ($status === 'completed') {
        // Get current progress
        $progressQuery = "
            SELECT 
                rs.current_page,
                bc.total_pages,
                ROUND((rs.current_page * 100.0 / bc.total_pages), 2) as progress_percent
            FROM reading_sessions rs
            LEFT JOIN (
                SELECT book_id, COUNT(*) as total_pages
                FROM book_chapters
                GROUP BY book_id
            ) bc ON rs.book_id = bc.book_id
            WHERE rs.user_id = ? AND rs.book_id = ?
        ";
        $progressStmt = $pdo->prepare($progressQuery);
        $progressStmt->execute([$user_id, $book_id]);
        $progressData = $progressStmt->fetch(PDO::FETCH_ASSOC);
        
        if ($progressData) {
            $progressPercent = $progressData['progress_percent'] ?? 0;
            
            // Reject if progress < 95%
            if ($progressPercent < 95) {
                echo json_encode([
                    'success' => false,
                    'message' => "Chưa đọc xong sách! Bạn mới đọc {$progressData['current_page']}/{$progressData['total_pages']} trang ({$progressPercent}%). Cần đọc ít nhất 95% để đánh dấu hoàn thành."
                ]);
                exit;
            }
        } else {
            // No progress data at all - reject
            echo json_encode([
                'success' => false,
                'message' => 'Bạn chưa bắt đầu đọc sách này. Không thể đánh dấu hoàn thành.'
            ]);
            exit;
        }
    }

    // Kiểm tra xem sách đã có trong thư viện chưa
    $checkQuery = "SELECT id FROM personal_library WHERE user_id = :user_id AND book_id = :book_id";
    $checkStmt = $pdo->prepare($checkQuery);
    $checkStmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $checkStmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
    $checkStmt->execute();
    $existing = $checkStmt->fetch();

    $pdo->beginTransaction();

    if ($existing) {
        // Cập nhật record hiện có - chỉ update columns thực sự tồn tại trong personal_library
        $updateQuery = "UPDATE personal_library SET 
            status = ?,
            started_at = CASE 
                WHEN ? = 'reading' AND started_at IS NULL THEN NOW()
                ELSE started_at
            END = CASE 
                WHEN ? = 'completed' THEN NOW()
                ELSE completed_at
            END,
            updated_at = NOW()
            WHERE user_id = ? AND book_id = ?";
        
        $updateStmt = $pdo->prepare($updateQuery);
        $updateStmt->execute([
            $status,                    // 1: status
            $status,                    // 2: for reading check
            $status,                    // 3: for completed check
            $user_id,                   // 4: user_id
            $book_id                    // 5: book_id
        ]);

    } else {
        // Tạo record mới - chỉ insert columns thực sự tồn tại trong personal_library
        $insertQuery = "
            INSERT INTO personal_library (
                user_id, book_id, status, added_at, updated_at, started_at
            ) VALUES (
                :user_id, :book_id, :status, NOW(), NOW(), :started_at, :completed_at
            )
        ";

        $started_at = ($status === 'reading') ? date('Y-m-d H:i:s') : null;
        // $completed_at removed

        $insertStmt = $pdo->prepare($insertQuery);
        $insertStmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
        $insertStmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
        $insertStmt->bindParam(':status', $status, PDO::PARAM_STR);
        $insertStmt->bindParam(':started_at', $started_at, PDO::PARAM_STR);
        
        $insertStmt->execute();
    }

    // 🔥 QUAN TRỌNG: Cập nhật reading_sessions với progress_percentage
    // Đây là nơi lưu trữ current_page và progress_percentage
    $final_progress = ($status === 'completed') ? 100.00 : ($progress_percentage ?? 0.00);
    
    // Check if reading session exists
    $checkSessionQuery = "SELECT id FROM reading_sessions WHERE user_id = ? AND book_id = ?";
    $checkSessionStmt = $pdo->prepare($checkSessionQuery);
    $checkSessionStmt->execute([$user_id, $book_id]);
    $sessionExists = $checkSessionStmt->fetch();
    
    if ($sessionExists) {
        // Update existing session
        $updateSessionQuery = "
            UPDATE reading_sessions 
            SET current_page = ?, 
                progress_percentage = ?,
                updated_at = NOW()
            WHERE user_id = ? AND book_id = ?
        ";
        $updateSessionStmt = $pdo->prepare($updateSessionQuery);
        $updateSessionStmt->execute([$current_page, $final_progress, $user_id, $book_id]);
    } else {
        // Create new session
        $insertSessionQuery = "
            INSERT INTO reading_sessions (user_id, book_id, current_page, progress_percentage, created_at, updated_at)
            VALUES (?, ?, ?, ?, NOW(), NOW())
        ";
        $insertSessionStmt = $pdo->prepare($insertSessionQuery);
        $insertSessionStmt->execute([$user_id, $book_id, $current_page, $final_progress]);
    }

    // Cập nhật thống kê user (nếu bảng user_reading_stats tồn tại)
    try {
        $updateStatsQuery = "
            INSERT INTO user_reading_stats (
                user_id, 
                total_books_read, 
                total_books_reading, 
                total_books_want_to_read,
                last_reading_date
            ) VALUES (
                ?, 
                (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'completed'),
                (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'reading'),
                (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'want_to_read'),
                ?
            ) ON DUPLICATE KEY UPDATE
                total_books_read = (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'completed'),
                total_books_reading = (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'reading'),
                total_books_want_to_read = (SELECT COUNT(*) FROM personal_library WHERE user_id = ? AND status = 'want_to_read'),
                last_reading_date = CASE WHEN ? IS NOT NULL THEN ? ELSE last_reading_date END
        ";

        $last_reading_date = ($status === 'reading') ? date('Y-m-d') : null;
        
        $statsStmt = $pdo->prepare($updateStatsQuery);
        $statsStmt->execute([
            $user_id,           // 1
            $user_id,           // 2
            $user_id,           // 3
            $user_id,           // 4
            $last_reading_date, // 5
            $user_id,           // 6
            $user_id,           // 7
            $user_id,           // 8
            $last_reading_date, // 9
            $last_reading_date  // 10
        ]);
    } catch (Exception $e) {
        // user_reading_stats table might not exist - ignore this error
        error_log("⚠️ Warning: Could not update user_reading_stats: " . $e->getMessage());
    }

    // ✅ QUAN TRỌNG: Cập nhật lịch sử đọc khi có hoạt động đọc
    if ($status === 'currently_reading' && ($current_page || $progress_percentage)) {
        // Tính toán thời gian đọc (giả sử đọc 1 phút mỗi trang)
        $reading_time = max(1, ($current_page ?? 1));
        $pages_read = max(1, ($current_page ?? 1));
        
        // Lấy thông tin sách để có context
        $bookQuery = "SELECT title FROM books WHERE id = ?";
        $bookStmt = $pdo->prepare($bookQuery);
        $bookStmt->execute([$book_id]);
        $book = $bookStmt->fetch();
        
        $chapter_title = "Tiếp tục đọc từ trang " . ($current_page ?? 1);
        if ($progress_percentage > 90) {
            $chapter_title = "Gần hoàn thành";
        } elseif ($progress_percentage > 50) {
            $chapter_title = "Đã đọc hơn một nửa";
        } elseif ($progress_percentage < 10) {
            $chapter_title = "Mới bắt đầu đọc";
        }
        
        // Thêm vào reading_history
        $historyQuery = "
            INSERT INTO reading_history (
                user_id, book_id, session_date, reading_time_minutes, 
                pages_read, progress_before, progress_after, reading_location, 
                mood_rating, notes
            ) VALUES (?, ?, CURDATE(), ?, ?, 
                     GREATEST(0, ? - 5), ?, ?, 
                     NULL, 'Cập nhật tiến độ đọc')
        ";
        
        $historyStmt = $pdo->prepare($historyQuery);
        $historyStmt->execute([
            $user_id,
            $book_id,
            $reading_time,
            $pages_read,
            $progress_percentage ?? 0,  // progress_before
            $progress_percentage ?? 0,  // progress_after
            $chapter_title              // reading_location
        ]);
        
        $history_updated = true;
    } else {
        $history_updated = false;
    }

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Cập nhật trạng thái sách thành công',
        'data' => [
            'user_id' => $user_id,
            'book_id' => $book_id,
            'status' => $status,
            'progress_percentage' => $final_progress ?? $progress_percentage,
            'history_updated' => $history_updated ?? false,
            'updated_at' => date('Y-m-d H:i:s')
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