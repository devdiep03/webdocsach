<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    // Get total users
    $userStats = $pdo->query("
        SELECT COUNT(*) as total_users 
        FROM users
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get total books
    $bookStats = $pdo->query("
        SELECT 
            COUNT(*) as total_books
        FROM books
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get total comments
    $commentStats = $pdo->query("
        SELECT COUNT(*) as total_comments 
        FROM comments
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get total reviews  
    $reviewStats = $pdo->query("
        SELECT COUNT(*) as total_reviews 
        FROM reviews
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get average rating và total ratings từ bảng reviews
    $ratingStats = $pdo->query("
        SELECT 
            AVG(rating) as avg_rating,
            COUNT(*) as total_ratings
        FROM reviews
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get today's activities count
    $todayStats = $pdo->query("
        SELECT 
            (SELECT COUNT(*) FROM users WHERE DATE(created_at) = CURDATE()) as new_users_today,
            (SELECT COUNT(*) FROM comments WHERE DATE(created_at) = CURDATE()) as new_comments_today,
            (SELECT COUNT(*) FROM reviews WHERE DATE(created_at) = CURDATE()) as new_reviews_today
    ")->fetch(PDO::FETCH_ASSOC);
    
    // Get recent activities from WebDocSach
    $recentActivity = $pdo->query("
        (
            SELECT 
                'user' as type,
                CONCAT('Người dùng mới: ', username) as description,
                created_at,
                'users' as source
            FROM users 
            ORDER BY created_at DESC
            LIMIT 2
        )
        UNION ALL
        (
            SELECT 
                'book' as type,
                CONCAT('Sách mới: ', title) as description,
                created_at,
                'books' as source
            FROM books 
            ORDER BY created_at DESC
            LIMIT 2
        )
        UNION ALL
        (
            SELECT 
                'comment' as type,
                CONCAT('Bình luận mới: ', LEFT(comment_text, 30), '...') as description,
                created_at,
                'comments' as source
            FROM comments 
            ORDER BY created_at DESC
            LIMIT 1
        )
        ORDER BY created_at DESC
        LIMIT 5
    ")->fetchAll(PDO::FETCH_ASSOC);
    
    // Format the response
    $response = [
        'success' => true,
        'data' => [
            'stats' => [
                'totalUsers' => (int)($userStats['total_users'] ?? 0),
                'totalBooks' => (int)($bookStats['total_books'] ?? 0),
                'totalComments' => (int)($commentStats['total_comments'] ?? 0),
                'averageRating' => round($ratingStats['avg_rating'] ?? 0, 1),
                'todayActivities' => (int)(($todayStats['new_users_today'] ?? 0) + ($todayStats['new_comments_today'] ?? 0) + ($todayStats['new_reviews_today'] ?? 0))
            ],
            'recentActivity' => array_map(function($activity) {
                return [
                    'type' => $activity['type'],
                    'description' => $activity['description'],
                    'time' => $activity['created_at'],
                    'source' => $activity['source']
                ];
            }, $recentActivity)
        ]
    ];
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi khi lấy thống kê admin: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>