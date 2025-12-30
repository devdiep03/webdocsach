<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();

    // Lấy stats từ books
    $stmt = $pdo->prepare("
        SELECT 
            COUNT(*) as total_books,
            COALESCE(SUM(total_views), 0) as,
            COALESCE(SUM(total_pages), 0) as total_pages
        FROM books 
        WHERE is_active = 1
    ");
    $stmt->execute();
    $bookStats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Get total chapters from book_chapters table
    $chaptersStmt = $pdo->prepare("
        SELECT COUNT(*) as total_chapters 
        FROM book_chapters bc
        JOIN books b ON bc.book_id = b.id
        WHERE b.is_active = 1
    ");
    $chaptersStmt->execute();
    $totalChapters = $chaptersStmt->fetchColumn();
    
    // Các stats khác - lấy dữ liệu chính xác
    $userCount = $pdo->query("SELECT COUNT(*) FROM users WHERE is_active = 1")->fetchColumn();
    $commentCount = $pdo->query("SELECT COUNT(*) FROM comments")->fetchColumn();
    $reviewsCount = $pdo->query("SELECT COUNT(*) FROM reviews")->fetchColumn();
    $avgRating = $pdo->query("SELECT COALESCE(AVG(rating), 0) FROM reviews")->fetchColumn();
    $favoritesCount = $pdo->query("SELECT COUNT(*) FROM favorites")->fetchColumn();
    $libraryCount = $pdo->query("SELECT COUNT(*) FROM personal_library")->fetchColumn();
    $readingSessionsCount = $pdo->query("SELECT COUNT(*) FROM reading_sessions")->fetchColumn();
    
    // Hoạt động hôm nay
    $todayActivity = $pdo->query("
        SELECT 
            (SELECT COUNT(*) FROM comments WHERE DATE(created_at) = CURDATE()) +
            (SELECT COUNT(*) FROM reviews WHERE DATE(created_at) = CURDATE()) +
            (SELECT COUNT(*) FROM users WHERE DATE(created_at) = CURDATE())
    ")->fetchColumn();
    
    $stats = [
        'total_books' => $bookStats['total_books'],
        'total_users' => $userCount,
        'total_comments' => $commentCount,
        'total_reviews' => $reviewsCount,
        'avg_rating' => $avgRating,
        'total_chapters' => $totalChapters,
        'total_pages' => $bookStats['total_pages'],
        'today_activity' => $todayActivity,
        'total_favorites' => $favoritesCount,
        'library_books' => $libraryCount,
        'reading_sessions' => $readingSessionsCount
    ];
    
    // Lấy TẤT CẢ categories từ tất cả sách (không dùng DISTINCT)
    $categoryStmt = $pdo->prepare("SELECT categories FROM books WHERE categories IS NOT NULL AND categories != '' AND is_active = 1");
    $categoryStmt->execute();
    $bookCategoriesRaw = $categoryStmt->fetchAll(PDO::FETCH_COLUMN);
    
    // Extract all unique category names
    $uniqueCategories = [];
    foreach ($bookCategoriesRaw as $categoryString) {
        $cats = array_map('trim', explode(',', $categoryString));
        foreach ($cats as $cat) {
            if (!empty($cat) && !in_array($cat, $uniqueCategories)) {
                $uniqueCategories[] = $cat;
            }
        }
    }
    $totalCategories = count($uniqueCategories);
    
    // Tạo dữ liệu phân bố theo thể loại cho biểu đồ
    $categoryDistribution = [];
    foreach ($bookCategoriesRaw as $categoryString) {
        $cats = array_map('trim', explode(',', $categoryString));
        foreach ($cats as $cat) {
            if (!empty($cat)) {
                if (!isset($categoryDistribution[$cat])) {
                    $categoryDistribution[$cat] = 0;
                }
                $categoryDistribution[$cat]++;
            }
        }
    }
    
    // Sắp xếp theo số lượng giảm dần
    arsort($categoryDistribution);
    
    $totalBooks = (int)$stats['total_books'];
    $totalUsers = (int)$stats['total_users'];
    $totalViews = (int)$stats['total_views'];
    $totalComments = (int)$stats['total_comments'];
    $avgRating = (float)$stats['avg_rating'];
    $totalChapters = (int)$totalChapters;
    $totalPages = (int)$stats['total_pages'];
    $todayActivity = (int)$stats['today_activity'];

    // Lấy hoạt động gần đây (tối ưu: giới hạn kết quả)
    $stmt = $pdo->prepare("
        (
            SELECT 
                'book' as type,
                CONCAT('Sách mới: ', title) as description,
                created_at as time,
                'Sách mới được thêm' as action,
                title as name
            FROM books 
            WHERE is_active = 1
            ORDER BY created_at DESC
            LIMIT 2
        )
        UNION ALL
        (
            SELECT 
                'comment' as type,
                CONCAT('Bình luận mới: ', LEFT(comment_text, 40), '...') as description,
                created_at as time,
                'Bình luận mới' as action,
                CONCAT('Comment #', id) as name
            FROM comments 
            ORDER BY created_at DESC
            LIMIT 2
        )
        UNION ALL
        (
            SELECT 
                'user' as type,
                CONCAT('Người dùng mới: ', username) as description,
                created_at as time,
                'Đăng ký mới' as action,
                username as name
            FROM users 
            WHERE is_active = 1
            ORDER BY created_at DESC
            LIMIT 1
        )
        ORDER BY time DESC
        LIMIT 5
    ");
    $stmt->execute();
    $recentActivities = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Format response
    $response = [
        'success' => true,
        'data' => [
            'stats' => [
                'totalBooks' => (int)$stats['total_books'],
                'totalUsers' => (int)$stats['total_users'],
                'totalViews' => (int)$stats['total_views'],
                'totalComments' => (int)$stats['total_comments'],
                'totalReviews' => (int)$stats['total_reviews'],
                'averageRating' => round((float)$stats['avg_rating'], 1),
                'totalChapters' => (int)$stats['total_chapters'],
                'totalPages' => (int)$stats['total_pages'],
                'todayActivity' => (int)$stats['today_activity'],
                'totalFavorites' => (int)$stats['total_favorites'],
                'libraryBooks' => (int)$stats['library_books'],
                'readingSessions' => (int)$stats['reading_sessions']
            ],
            'recentActivities' => array_map(function($activity) {
                return [
                    'type' => $activity['type'],
                    'action' => $activity['action'],
                    'name' => $activity['name'],
                    'time' => $activity['time']
                ];
            }, $recentActivities),
            'categoryDistribution' => $categoryDistribution
        ]
    ];

    echo json_encode($response, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>