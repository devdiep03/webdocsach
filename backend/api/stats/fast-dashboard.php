<?php
// Fast lightweight dashboard stats - only essential queries
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: public, max-age=60'); // Cache 1 minute

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Single ultra-fast query for core stats
    $stmt = $pdo->query("
        SELECT 
            COUNT(*) as total_books,
            COALESCE(SUM(total_pages), 0) as total_pages
        FROM books 
        WHERE is_active = 1
    ");
    $bookStats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Count total chapters from book_chapters table
    $totalChapters = $pdo->query("SELECT COUNT(*) FROM book_chapters")->fetchColumn();
    
    // Quick additional stats (separate small queries)
    $userCount = $pdo->query("SELECT COUNT(*) FROM users WHERE is_active = 1")->fetchColumn();
    $commentCount = $pdo->query("SELECT COUNT(*) FROM comments")->fetchColumn();
    $favoriteCount = $pdo->query("SELECT COUNT(*) FROM favorites")->fetchColumn();
    
    $response = [
        'success' => true,
        'data' => [
            'stats' => [
                'totalBooks' => (int)$bookStats['total_books'],
                'totalUsers' => (int)$userCount,
                'totalViews' => (int)$viewsSum,
                'totalChapters' => (int)$totalChapters, 
                'totalPages' => (int)$bookStats['total_pages'],
                'totalComments' => (int)$commentCount,
                'totalFavorites' => (int)$favoriteCount,
                'averageRating' => 'Loading...', // Defer heavy calculation
                'todayActivity' => 'Loading...'
            ],
            'recentActivities' => [] // Skip heavy queries for speed
        ],
        'loadTime' => microtime(true) - $_SERVER['REQUEST_TIME_FLOAT']
    ];
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Fast API Error: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>