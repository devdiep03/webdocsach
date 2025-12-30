<?php
/**
 * Reading Statistics API
 * GET /api/reading/statistics.php
 */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    // Get user ID from request
    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    
    if (!$user_id) {
        echo json_encode(['success' => false, 'message' => 'User ID is required']);
        exit;
    }
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get reading statistics
        
        // 1. Total books read/reading
        $sql = "SELECT 
                    COUNT(CASE WHEN progress_percentage >= 100 THEN 1 END) as books_completed,
                    COUNT(CASE WHEN progress_percentage > 0 AND progress_percentage < 100 THEN 1 END) as books_reading,
                    COUNT(*) as total_books_started,
                    SUM(reading_time_minutes) as total_reading_minutes,
                    AVG(progress_percentage) as average_progress
                FROM reading_sessions 
                WHERE user_id = ?";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id]);
        $stats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // 2. Reading streak (consecutive days)
        $sql = "SELECT COUNT(DISTINCT DATE(last_read_at)) as reading_days
                FROM reading_sessions 
                WHERE user_id = ? 
                AND last_read_at >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id]);
        $streak_data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // 3. Reading activity by day (last 7 days)
        $sql = "SELECT 
                    DATE(last_read_at) as date,
                    SUM(reading_time_minutes) as total_minutes,
                    COUNT(DISTINCT book_id) as books_read
                FROM reading_sessions 
                WHERE user_id = ? 
                AND last_read_at >= DATE_SUB(CURRENT_DATE, INTERVAL 7 DAY)
                GROUP BY DATE(last_read_at)
                ORDER BY date DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id]);
        $daily_activity = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // 4. Most read categories
        $sql = "SELECT 
                    c.name as category,
                    COUNT(rs.id) as sessions_count,
                    SUM(rs.reading_time_minutes) as total_time
                FROM reading_sessions rs
                JOIN books b ON rs.book_id = b.id
                JOIN book_categories bc ON b.id = bc.book_id
                JOIN categories c ON bc.category_id = c.id
                WHERE rs.user_id = ?
                GROUP BY c.id, c.name
                ORDER BY total_time DESC
                LIMIT 5";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id]);
        $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // 5. Recently read books
        $sql = "SELECT 
                    b.id, b.title, b.author, b.cover_image_url,
                    rs.progress_percentage, rs.current_page, b.total_pages,
                    rs.last_read_at
                FROM reading_sessions rs
                JOIN books b ON rs.book_id = b.id
                WHERE rs.user_id = ?
                ORDER BY rs.last_read_at DESC
                LIMIT 5";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id]);
        $recent_books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'overview' => [
                    'books_completed' => (int)$stats['books_completed'],
                    'books_reading' => (int)$stats['books_reading'],
                    'total_books_started' => (int)$stats['total_books_started'],
                    'total_reading_hours' => round($stats['total_reading_minutes'] / 60, 1),
                    'average_progress' => round($stats['average_progress'], 1),
                    'reading_streak_days' => (int)$streak_data['reading_days']
                ],
                'daily_activity' => $daily_activity,
                'favorite_categories' => $categories,
                'recent_books' => $recent_books
            ]
        ], JSON_UNESCAPED_UNICODE);
        
    } else {
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>