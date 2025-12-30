<?php
// Get reports data API - Updated 2025-12-23
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Database connection
    $host = 'localhost';
    $dbname = 'webdocsach';
    $username = 'root';
    $password = '';

    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Get date range (default to last 30 days, include today)
    $days = isset($_GET['days']) ? (int)$_GET['days'] : 30;
    $startDate = date('Y-m-d', strtotime("-{$days} days"));
    $endDate = date('Y-m-d 23:59:59'); // Include full today

    // Overview Stats
    $overviewQuery = "
        SELECT 
            (SELECT COUNT(*) FROM books WHERE created_at >= ? AND created_at <= ?) as period_books,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at <= ?) as period_users,
            (SELECT COUNT(*) FROM comments WHERE created_at >= ? AND created_at <= ?) as period_comments,
            (SELECT COUNT(*) FROM books) as total_books,
            (SELECT COUNT(*) FROM users) as total_users,
            (SELECT COUNT(*) FROM comments) as total_comments
    ";
    
    $overviewStmt = $pdo->prepare($overviewQuery);
    $overviewStmt->execute([$startDate, $endDate, $startDate, $endDate, $startDate, $endDate]);
    $overviewData = $overviewStmt->fetch(PDO::FETCH_ASSOC);

    // Popular Books (by comment count)
    $popularBooksQuery = "
        SELECT 
            b.id,
            b.title,
            b.author,
            b.categories as category,
            b.created_at,
            COUNT(c.id) as comment_count
        FROM books b
        LEFT JOIN comments c ON b.id = c.book_id
        GROUP BY b.id, b.title, b.author, b.categories, b.created_at
        ORDER BY comment_count DESC, b.created_at DESC
        LIMIT 10
    ";
    
    $popularBooksStmt = $pdo->prepare($popularBooksQuery);
    $popularBooksStmt->execute();
    $popularBooks = $popularBooksStmt->fetchAll(PDO::FETCH_ASSOC);

    // Category Distribution - đếm đúng từng category riêng lẻ
    $categoryQuery = "SELECT categories FROM books WHERE categories IS NOT NULL AND categories != '' AND is_active = 1";
    $categoryStmt = $pdo->prepare($categoryQuery);
    $categoryStmt->execute();
    $bookCategoriesRaw = $categoryStmt->fetchAll(PDO::FETCH_COLUMN);
    
    // Tạo dữ liệu phân bố theo thể loại giống dashboard-stats.php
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
    
    // Lấy comment count cho từng category
    $categoryDistributionWithComments = [];
    foreach ($categoryDistribution as $category => $bookCount) {
        // Đếm comments cho sách thuộc category này
        $commentQuery = "SELECT COUNT(c.id) as total_comments 
                        FROM books b 
                        LEFT JOIN comments c ON b.id = c.book_id 
                        WHERE b.categories LIKE ? AND b.is_active = 1";
        $commentStmt = $pdo->prepare($commentQuery);
        $commentStmt->execute(["%{$category}%"]);
        $commentData = $commentStmt->fetch(PDO::FETCH_ASSOC);
        
        $categoryDistributionWithComments[] = [
            'category' => $category,
            'book_count' => (string)$bookCount, // Để string để khớp format cũ
            'total_comments' => (string)($commentData['total_comments'] ?? 0)
        ];
    }
    
    $categoryDistribution = $categoryDistributionWithComments;

    // Daily Activity - Generate all dates in range, including empty days
    $dailyActivity = [];
    
    // Generate all dates in the last 30 days
    for ($i = $days - 1; $i >= 0; $i--) {
        $checkDate = date('Y-m-d', strtotime("-{$i} days"));
        
        // Get activity for this specific date
        $dayActivityQuery = "
            SELECT 
                ? as date,
                (SELECT COUNT(*) FROM books WHERE DATE(created_at) = ?) as books_added,
                (SELECT COUNT(*) FROM users WHERE DATE(created_at) = ?) as users_registered,
                (SELECT COUNT(*) FROM comments WHERE DATE(created_at) = ?) as comments_posted
        ";
        
        $dayStmt = $pdo->prepare($dayActivityQuery);
        $dayStmt->execute([$checkDate, $checkDate, $checkDate, $checkDate]);
        $dayData = $dayStmt->fetch(PDO::FETCH_ASSOC);
        
        $dayData['total_activity'] = (int)$dayData['books_added'] + (int)$dayData['users_registered'] + (int)$dayData['comments_posted'];
        
        $dailyActivity[] = $dayData;
    }
    
    // Reverse to show newest first (if needed by frontend)
    $dailyActivity = array_reverse($dailyActivity);
    
    // Old query (kept as backup)
    $activityQuery = "
        SELECT 
            DATE(created_at) as date,
            SUM(CASE WHEN table_type = 'books' THEN 1 ELSE 0 END) as books_added,
            SUM(CASE WHEN table_type = 'users' THEN 1 ELSE 0 END) as users_registered,
            SUM(CASE WHEN table_type = 'comments' THEN 1 ELSE 0 END) as comments_posted,
            COUNT(*) as total_activity
        FROM (
            SELECT created_at, 'books' as table_type FROM books WHERE created_at >= ? AND created_at <= ?
            UNION ALL
            SELECT created_at, 'users' as table_type FROM users WHERE created_at >= ? AND created_at <= ?
            UNION ALL
            SELECT created_at, 'comments' as table_type FROM comments WHERE created_at >= ? AND created_at <= ?
        ) combined_data
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
    ";
    
    // $dailyActivity is already generated above with full 30-day range

    // User Activity
    $userActivityQuery = "
        SELECT 
            u.id,
            u.username,
            u.full_name,
            u.role,
            u.created_at,
            COUNT(c.id) as comment_count,
            CASE 
                WHEN u.created_at >= ? AND u.created_at <= ? THEN 'new'
                ELSE 'existing'
            END as user_type
        FROM users u
        LEFT JOIN comments c ON u.id = c.user_id
        GROUP BY u.id, u.username, u.full_name, u.role, u.created_at
        ORDER BY comment_count DESC, u.created_at DESC
        LIMIT 20
    ";
    
    $userActivityStmt = $pdo->prepare($userActivityQuery);
    $userActivityStmt->execute([$startDate, $endDate]);
    $userActivity = $userActivityStmt->fetchAll(PDO::FETCH_ASSOC);

    // Calculate growth rates (compare with previous period)
    $prevStartDate = date('Y-m-d', strtotime("-" . ($days * 2) . " days"));
    $prevEndDate = $startDate;
    
    $prevPeriodQuery = "
        SELECT 
            (SELECT COUNT(*) FROM books WHERE created_at >= ? AND created_at < ?) as prev_books,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ?) as prev_users,
            (SELECT COUNT(*) FROM comments WHERE created_at >= ? AND created_at < ?) as prev_comments,
            (SELECT COUNT(*) FROM reading_sessions WHERE created_at >= ? AND created_at < ?) as prev_views
    ";
    
    $prevStmt = $pdo->prepare($prevPeriodQuery);
    $prevStmt->execute([$prevStartDate, $prevEndDate, $prevStartDate, $prevEndDate, $prevStartDate, $prevEndDate, $prevStartDate, $prevEndDate]);
    $prevData = $prevStmt->fetch(PDO::FETCH_ASSOC);
    
    // Calculate percentage growth
    $calculateGrowth = function($current, $previous) {
        if ($previous == 0) return $current > 0 ? 100 : 0;
        return round((($current - $previous) / $previous) * 100, 1);
    };
    
    $currentViews = (int)$pdo->query("SELECT COUNT(*) FROM reading_sessions WHERE created_at >= '$startDate' AND created_at <= '$endDate'")->fetchColumn();
    
    $growthRates = [
        'books' => $calculateGrowth($overviewData['period_books'], $prevData['prev_books']),
        'users' => $calculateGrowth($overviewData['period_users'], $prevData['prev_users']),
        'comments' => $calculateGrowth($overviewData['period_comments'], $prevData['prev_comments']),
        'views' => $calculateGrowth($currentViews, $prevData['prev_views'])
    ];

    // Build response
    $response = [
        'success' => true,
        'date_range' => [
            'start' => $startDate,
            'end' => $endDate,
            'days' => $days
        ],
        'overview_stats' => [
            'total_books' => (int)$pdo->query("SELECT COUNT(*) FROM books")->fetchColumn(),
            'books_viewed' => (int)$pdo->query("SELECT COUNT(DISTINCT book_id) FROM reading_sessions")->fetchColumn(),
            'active_users' => (int)$overviewData['total_users'],
            'new_comments' => (int)$overviewData['period_comments']
        ],
        'growth_stats' => [
            'new_books' => (int)$overviewData['period_books'],
            'new_users' => (int)$overviewData['period_users'],
            'new_comments' => (int)$overviewData['period_comments'],
            'growth_rates' => $growthRates
        ],
        'popular_books' => $popularBooks,
        'daily_activity' => $dailyActivity,
        'category_distribution' => $categoryDistribution,
        'user_activity' => $userActivity,
        'summary' => [
            'total_books' => (int)$overviewData['total_books'],
            'total_users' => (int)$overviewData['total_users'], 
            'total_comments' => (int)$overviewData['total_comments'],
            'period_books' => (int)$overviewData['period_books'],
            'period_users' => (int)$overviewData['period_users'],
            'period_comments' => (int)$overviewData['period_comments']
        ],
        'generated_at' => date('Y-m-d H:i:s'),
        'query_info' => [
            'date_range' => "$startDate to $endDate",
            'days_analyzed' => $days
        ]
    ];

    echo json_encode($response, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi khi lấy dữ liệu báo cáo: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>