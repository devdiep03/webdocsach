<?php
// update-chapter-progress.php - API cập nhật tiến độ đọc theo chapter
mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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

    // Lấy dữ liệu từ request
    $input = json_decode(file_get_contents('php://input'), true);
    
    // DEBUG LOG
    error_log("📨 UPDATE-PROGRESS RECEIVED: " . json_encode($input));
    
    $user_id = $input['user_id'] ?? null;
    $book_id = $input['book_id'] ?? null;
    $current_chapter = $input['current_chapter'] ?? null;
    $current_page = $input['current_page'] ?? 1;
    $total_pages = $input['total_pages'] ?? null;
    $reading_time_minutes = $input['reading_time_minutes'] ?? 0;
    $progress_percentage = $input['progress_percentage'] ?? null;

    error_log("📝 EXTRACTED: user_id=$user_id, book_id=$book_id, current_chapter=$current_chapter, current_page=$current_page");

    if (!$user_id || !$book_id || $current_chapter === null) {
        echo json_encode([
            'success' => false,
            'message' => 'Missing required parameters: user_id, book_id, current_chapter'
        ]);
        exit;
    }

    // 1. Lấy tổng số chapters của sách bằng cách đếm các hàng trong book_chapters
    $totalChaptersQuery = "SELECT (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as total_chapters, total_pages FROM books WHERE id = ?";
    $stmt = $pdo->prepare($totalChaptersQuery);
    $stmt->execute([$book_id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    $totalChapters = isset($row['total_chapters']) && $row['total_chapters'] > 0 ? (int)$row['total_chapters'] : 1;
    $totalPagesInDB = isset($row['total_pages']) ? (int)$row['total_pages'] : 0;
    
    // Use total_pages from request if provided, otherwise use DB value
    if (!$total_pages || $total_pages <= 0) {
        $total_pages = $totalPagesInDB > 0 ? $totalPagesInDB : $totalChapters;
    }

    // 2. ✅ FIX: Tính progress percentage dựa trên TRANG thực tế, không phải chapter
    if ($total_pages > 0) {
        $progress_percentage = round(($current_page * 100.0) / $total_pages, 2);
    } else {
        // Fallback to chapter-based if no page info
        $progress_percentage = $totalChapters > 0 ? round(($current_chapter * 100.0) / $totalChapters, 2) : 0;
    }
    
    error_log("📊 Progress calculation: current_page=$current_page / total_pages=$total_pages = $progress_percentage%");

    // 3. Xác định status dựa trên page-based rules
    $new_status = 'want_to_read'; // Default
    
    // ✅ FIX: Chỉ đánh dấu completed khi đọc đến ít nhất 95% số trang
    if ($progress_percentage >= 95 && $current_page >= $total_pages * 0.95) {
        $new_status = 'completed';
        error_log("✅ Book completed: $current_page/$total_pages pages ($progress_percentage%)");
    } elseif ($current_page > 0 || $current_chapter > 0) {
        $new_status = 'reading';
        error_log("📖 Reading in progress: $current_page/$total_pages pages ($progress_percentage%)");
    }

    // 4. Cập nhật hoặc tạo reading_session
    // Check if session exists
    $checkQuery = "SELECT id FROM reading_sessions WHERE user_id = ? AND book_id = ? LIMIT 1";
    $checkStmt = $pdo->prepare($checkQuery);
    $checkStmt->execute([$user_id, $book_id]);
    $sessionExists = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($sessionExists) {
        // UPDATE existing session
        $sessionQuery = "
            UPDATE reading_sessions 
            SET current_page = ?, 
                progress_percentage = ?, 
                reading_time_minutes = reading_time_minutes + ?,
                last_read_at = NOW(),
                updated_at = NOW()
            WHERE user_id = ? AND book_id = ?
        ";
        $stmt = $pdo->prepare($sessionQuery);
        $stmt->execute([$current_page, $progress_percentage, $reading_time_minutes, $user_id, $book_id]);
    } else {
        // INSERT new session
        $sessionQuery = "
            INSERT INTO reading_sessions (user_id, book_id, current_page, progress_percentage, reading_time_minutes, last_read_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, NOW(), NOW(), NOW())
        ";
        $stmt = $pdo->prepare($sessionQuery);
        $stmt->execute([$user_id, $book_id, $current_page, $progress_percentage, $reading_time_minutes]);
    }
    
    error_log("📝 Reading session updated: user_id=$user_id, book_id=$book_id, current_page=$current_page");

    // 5. Cập nhật personal_library - CHỈ KHI USER ĐÃ THỰC SỰ BẮT ĐẦU ĐỌC
    // Không tự động thêm vào personal_library khi chỉ mở trang reader (current_chapter = 0)
    // Chỉ thêm khi user đã đọc ít nhất 1 chapter (current_chapter > 0)
    if ($current_chapter > 0) {
        $libraryQuery = "
            INSERT INTO personal_library (user_id, book_id, status, added_at, updated_at)
            VALUES (?, ?, ?, NOW(), NOW())
            ON DUPLICATE KEY UPDATE
            status = VALUES(status),
            started_at = CASE 
                WHEN VALUES(status) = 'reading' AND started_at IS NULL THEN NOW()
                ELSE started_at
            END = CASE 
                WHEN VALUES(status) = 'completed' THEN NOW()
                ELSE NULL
            END,
            updated_at = NOW()
        ";
        
        $stmt = $pdo->prepare($libraryQuery);
        $stmt->execute([$user_id, $book_id, $new_status]);
        
        error_log("✅ Added/Updated personal_library: book_id=$book_id, status=$new_status");
    } else {
        error_log("⏭️ Skipped personal_library update: user at chapter 0 (just browsing)");
    }

    // 6. Thêm vào reading_history cho tracking (commented out - table doesn't exist)
    /*
    $historyQuery = "
        INSERT INTO reading_history (user_id, book_id, session_date, reading_time_minutes, pages_read, progress_before, progress_after, reading_location, created_at)
        VALUES (?, ?, CURDATE(), ?, 1, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
        reading_time_minutes = reading_time_minutes + VALUES(reading_time_minutes),
        pages_read = pages_read + VALUES(pages_read),
        progress_after = VALUES(progress_after),
        reading_location = VALUES(reading_location)
    ";
    
    $previous_progress = max(0, $progress_percentage - (100.0 / $totalChapters));
    $reading_location = "Chương $current_chapter";
    
    $stmt = $pdo->prepare($historyQuery);
    $stmt->execute([$user_id, $book_id, $reading_time_minutes, $previous_progress, $progress_percentage, $reading_location]);
    */

    // 7. Lấy thông tin cập nhật để trả về
    $updatedBookQuery = "
        SELECT 
            pl.status,
            rs.progress_percentage,
            rs.current_page as current_chapter,
            ? as total_chapters,
            CASE 
                WHEN rs.current_page = 0 OR rs.current_page IS NULL THEN 'want_to_read'
                WHEN rs.current_page < ? AND rs.current_page > 0 THEN 'currently_reading'
                WHEN rs.current_page >= ? THEN 'completed'
                ELSE pl.status
            END as calculated_status
        FROM personal_library pl
        LEFT JOIN reading_sessions rs ON pl.user_id = rs.user_id AND pl.book_id = rs.book_id
        WHERE pl.user_id = ? AND pl.book_id = ?
    ";
    
    $stmt = $pdo->prepare($updatedBookQuery);
    $stmt->execute([$totalChapters, $totalChapters, $totalChapters, $user_id, $book_id]);
    $updatedBook = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'message' => 'Chapter progress updated successfully',
        'data' => [
            'user_id' => $user_id,
            'book_id' => $book_id,
            'current_chapter' => $current_chapter,
            'total_chapters' => $totalChapters,
            'progress_percentage' => $progress_percentage,
            'status' => $new_status,
            'updated_book' => $updatedBook,
            'chapter_completion_rules' => [
                'want_to_read' => 'current_chapter = 0',
                'currently_reading' => '0 < current_chapter < total_chapters', 
                'completed' => 'current_chapter >= total_chapters'
            ]
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error updating chapter progress: ' . $e->getMessage()
    ]);
}
?>