<?php
// get-user-library.php - API lấy danh sách sách trong thư viện của user (FIXED DUPLICATES)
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

    // Lấy user_id từ request
    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    $status = isset($_GET['status']) ? $_GET['status'] : 'all';
    $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
    $offset = ($page - 1) * $limit;

    // Map frontend status to database status
    $dbStatus = $status;
    if ($status === 'currently_reading') {
        $dbStatus = 'reading';
    }

    if (!$user_id) {
        echo json_encode([
            'success' => false,
            'message' => 'User ID is required'
        ]);
        exit;
    }

    // Handle bookmarked books separately from personal_library
    if ($status === 'bookmarked') {
        $query = "
            SELECT 
                bm.id as library_id,
                'bookmarked' as status,
                bm.created_at as added_at,
                NULL as started_at,
                NULL as completed_at,
                bm.created_at as added_to_library,
                b.id as book_id,
                b.title,
                b.author,
                b.description,
                b.cover_image_url,
                b.categories,
                COALESCE(b.total_pages, 1) as total_pages,
                (SELECT rs.current_page FROM reading_sessions rs 
                 WHERE rs.user_id = bm.user_id AND rs.book_id = bm.book_id 
                 ORDER BY rs.updated_at DESC LIMIT 1) as current_page,
                1 as bookmark_count
            FROM favorites bm
            INNER JOIN books b ON bm.book_id = b.id
            WHERE bm.user_id = :user_id
            ORDER BY bm.created_at DESC
            LIMIT :limit OFFSET :offset
        ";
        
        $stmt = $pdo->prepare($query);
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
        $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
    } else {
        // Handle 'all' status - ONLY show books in personal_library (not bookmarked-only)
        if ($status === 'all') {
            // Query for all books in personal_library (exclude bookmarked-only books)
            $query = "
                SELECT 
                    ul.id as library_id,
                    ul.status,
                    ul.added_at,
                    ul.started_at,
                    ul.updated_at as added_to_library,
                    b.id as book_id,
                    b.title,
                    b.author,
                    b.description,
                    b.cover_image_url,
                    b.categories,
                    COALESCE(b.total_pages, 1) as total_pages,
                    (SELECT rs.current_page FROM reading_sessions rs 
                     WHERE rs.user_id = ul.user_id AND rs.book_id = ul.book_id 
                     ORDER BY rs.updated_at DESC LIMIT 1) as current_page,
                    (SELECT COUNT(*) FROM favorites bm WHERE bm.user_id = ul.user_id AND bm.book_id = ul.book_id) as bookmark_count
                FROM personal_library ul
                INNER JOIN books b ON ul.book_id = b.id
                WHERE ul.user_id = ?
                ORDER BY ul.updated_at DESC
                LIMIT ? OFFSET ?
            ";
            
            $stmt = $pdo->prepare($query);
            $stmt->execute([$user_id, $limit, $offset]);
        } else {
            // Special handling for currently_reading - convert to 'reading' for DB query
            if ($status === 'currently_reading') {
                // Database stores as 'reading', convert frontend status
                $statusFilter = "AND ul.status = ?";
                $dbStatusForQuery = 'reading'; // Query database for 'reading' status
            } else {
                // Xây dựng query cho personal_library với filter cụ thể  
                $statusFilter = "AND ul.status = ?";
                $dbStatusForQuery = $dbStatus;
            }

        // SIMPLIFIED QUERY - Match actual personal_library table structure
        $query = "
            SELECT 
                ul.id as library_id,
                ul.status,
                ul.added_at,
                ul.started_at,
                ul.updated_at as added_to_library,
                b.id as book_id,
                b.title,
                b.author,
                b.description,
                b.cover_image_url,
                b.categories,
                -- Use available columns from books table
                COALESCE(b.total_pages, 1) as total_pages,
                -- Get latest reading session info if reading_sessions table exists
                (SELECT rs.current_page FROM reading_sessions rs 
                 WHERE rs.user_id = ul.user_id AND rs.book_id = ul.book_id 
                 ORDER BY rs.updated_at DESC LIMIT 1) as current_page,
                -- Bookmark count from favorites table
                (SELECT COUNT(*) FROM favorites bm WHERE bm.user_id = ul.user_id AND bm.book_id = ul.book_id) as bookmark_count
            FROM personal_library ul
            INNER JOIN books b ON ul.book_id = b.id
            WHERE ul.user_id = ? $statusFilter
            ORDER BY 
                CASE ul.status 
                    WHEN 'reading' THEN 1
                    WHEN 'want_to_read' THEN 2  
                    WHEN 'completed' THEN 3
                    ELSE 4
                END,
                ul.updated_at DESC
            LIMIT ? OFFSET ?
        ";

            $stmt = $pdo->prepare($query);
            $stmt->execute([$user_id, $dbStatusForQuery, $limit, $offset]);
        }
    }

    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Xử lý dữ liệu trả về
    foreach ($books as &$book) {
        // Set current_page from reading session or default to 0
        $book['current_page'] = (int)($book['current_page'] ?: 0);
        $totalPages = (int)$book['total_pages'];
        
        // Calculate simple progress based on pages
        if ($totalPages > 0 && $book['current_page'] > 0) {
            $book['progress_percentage'] = round(($book['current_page'] * 100.0) / $totalPages, 2);
        } else {
            $book['progress_percentage'] = 0;
        }
        $book['current_progress'] = $book['progress_percentage'];
        
        // Simple status calculation
        $actualStatus = $book['status'];
        
        // ✅ ALWAYS recalculate status based on actual progress - don't trust database status
        $progressPercentage = $totalPages > 0 ? ($book['current_page'] / $totalPages) : 0;
        
        if ($progressPercentage >= 0.95 && $totalPages > 0 && $book['current_page'] >= $totalPages) {
            // Đã đọc ít nhất 95% VÀ đến trang cuối → completed
            $actualStatus = 'completed';
        } elseif ($book['current_page'] > 0 && $progressPercentage < 0.95) {
            // Đang đọc nhưng chưa xong → currently_reading
            $actualStatus = 'currently_reading';
        } elseif (!empty($actualStatus) && $actualStatus === 'reading') {
            // Fix old status name
            $actualStatus = 'currently_reading';
        } elseif (empty($actualStatus) || $actualStatus === '') {
            // Default for books with no status
            $actualStatus = 'want_to_read';
        }
        // Note: Nếu database có status 'want_to_read' hoặc 'completed' hợp lệ, giữ nguyên
        
        // Add calculated status for frontend
        $book['calculated_status'] = $actualStatus;
        
        // Parse categories if exists
        if ($book['categories']) {
            $book['categories'] = explode(',', $book['categories']);
        } else {
            $book['categories'] = [];
        }

        // Add simple debug info
        $book['debug_info'] = [
            'current_page' => $book['current_page'],
            'total_pages' => $totalPages,
            'calculated_progress' => $book['progress_percentage'],
            'db_status' => $book['status'],
            'calculated_status' => $actualStatus
        ];

        // Set default value for estimated_remaining_time since reading_time_minutes column doesn't exist
        $book['estimated_remaining_time'] = 0;

        // Format dates
        if ($book['started_at']) {
            $book['date_started'] = date('Y-m-d H:i:s', strtotime($book['started_at']));
        }
        // completed_at column doesn't exist in personal_library table
        // if ($book['completed_at']) {
        //     $book['date_completed'] = date('Y-m-d H:i:s', strtotime($book['completed_at']));
        // }
        
        // Set bookmark count to 0 if not found
        $book['bookmark_count'] = (int)($book['bookmark_count'] ?: 0);
    }

    // Filter by calculated_status for currently_reading
    if ($status === 'currently_reading') {
        $books = array_filter($books, function($book) {
            return $book['calculated_status'] === 'currently_reading';
        });
        // Re-index array after filtering
        $books = array_values($books);
    }

    // Calculate stats based on the SAME logic as actual books with calculated_status
    // Get ALL books from personal_library for stats calculation
    $allBooksQuery = "
        SELECT 
            ul.status,
            COALESCE(b.total_pages, 1) as total_pages,
            (SELECT rs.current_page FROM reading_sessions rs 
             WHERE rs.user_id = ul.user_id AND rs.book_id = ul.book_id 
             ORDER BY rs.updated_at DESC LIMIT 1) as current_page
        FROM personal_library ul
        INNER JOIN books b ON ul.book_id = b.id
        WHERE ul.user_id = ?
    ";
    $allBooksStmt = $pdo->prepare($allBooksQuery);
    $allBooksStmt->execute([$user_id]);
    $allBooksData = $allBooksStmt->fetchAll(PDO::FETCH_ASSOC);

    // Initialize stats
    $libraryStats = [
        'all' => 0,
        'currently_reading' => 0,
        'want_to_read' => 0,
        'completed' => 0,
        'bookmarked' => 0, // Will be counted separately from favorites table
        'total_reading_time' => 0
    ];

    // Calculate stats using the SAME logic as book processing
    foreach ($allBooksData as $bookData) {
        // Get DB status DIRECTLY - don't recalculate!
        $dbStatus = $bookData['status'];
        
        // Convert 'reading' to 'currently_reading' for consistency
        if ($dbStatus === 'reading') {
            $dbStatus = 'currently_reading';
        }
        
        // Handle bookmarked books - count separately
        if ($dbStatus === 'bookmarked') {
            $libraryStats['bookmarked']++;
            continue; // Don't count in other categories
        }
        
        // For personal_library books, USE THE DATABASE STATUS DIRECTLY
        // Don't recalculate based on current_page!
        if (isset($libraryStats[$dbStatus])) {
            $libraryStats[$dbStatus]++;
        } else {
            // Default to want_to_read if status is empty/null/unknown
            $libraryStats['want_to_read']++;
        }
    }
    
    // Tính tổng số sách trong personal_library (KHÔNG bao gồm bookmarked-only)
    // "all" tab chỉ hiển thị sách trong personal_library
    $totalPersonalLibraryQuery = "
        SELECT COUNT(*) as total
        FROM personal_library
        WHERE user_id = ?
    ";
    $totalStmt = $pdo->prepare($totalPersonalLibraryQuery);
    $totalStmt->execute([$user_id]);
    $libraryStats['all'] = (int)$totalStmt->fetchColumn();
    
    // Đếm số sách trong favorites (danh sách yêu thích)
    $bookmarkedQuery = "SELECT COUNT(*) as total FROM favorites WHERE user_id = ?";
    $bookmarkedStmt = $pdo->prepare($bookmarkedQuery);
    $bookmarkedStmt->execute([$user_id]);
    $libraryStats['bookmarked'] = (int)$bookmarkedStmt->fetchColumn();

    echo json_encode([
        'success' => true,
        'data' => [
            'books' => $books,
            'stats' => $libraryStats,
            'pagination' => [
                'current_page' => $page,
                'limit' => $limit,
                'total_items' => $status === 'all' ? count($books) : ($libraryStats[$status] ?? 0)
            ]
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>