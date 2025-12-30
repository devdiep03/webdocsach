<?php
// Get analytics data API  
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
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get date range parameter
    $days = isset($_GET['days']) ? (int)$_GET['days'] : 30;
    if ($days <= 0) $days = 30;
    
    // Calculate date range
    $endDate = date('Y-m-d');
    $startDate = date('Y-m-d', strtotime("-{$days} days"));
    
    // Get time-based analytics
    $timeAnalyticsQuery = "
        SELECT 
            HOUR(created_at) as hour,
            COUNT(*) as activity_count,
            AVG(CASE WHEN table_type = 'comments' THEN 1 ELSE 0 END) as comment_ratio
        FROM (
            SELECT created_at, 'books' as table_type FROM books WHERE created_at >= ? AND created_at <= ?
            UNION ALL
            SELECT created_at, 'comments' as table_type FROM comments WHERE created_at >= ? AND created_at <= ?
        ) combined_data
        GROUP BY HOUR(created_at)
        ORDER BY hour
    ";
    
    $timeStmt = $pdo->prepare($timeAnalyticsQuery);
    $timeStmt->execute([$startDate, $endDate, $startDate, $endDate]);
    $timeAnalytics = $timeStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get user demographics analytics
    $userDemographicsQuery = "
        SELECT 
            role,
            COUNT(*) as user_count,
            AVG(TIMESTAMPDIFF(DAY, u.created_at, NOW())) as avg_days_since_joined,
            COUNT(c.id) as total_comments
        FROM users u
        LEFT JOIN comments c ON u.id = c.user_id
        WHERE u.created_at >= ? AND u.created_at <= ?
        GROUP BY role
        ORDER BY user_count DESC
    ";
    
    $demographicsStmt = $pdo->prepare($userDemographicsQuery);
    $demographicsStmt->execute([$startDate, $endDate]);
    $userDemographics = $demographicsStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get book category performance
    $categoryPerformanceQuery = "
        SELECT 
            b.categories,
            COUNT(DISTINCT b.id) as book_count,
            COUNT(c.id) as comment_count,
            COUNT(DISTINCT c.user_id) as unique_commenters
        FROM books b
        LEFT JOIN comments c ON b.id = c.book_id
        WHERE b.created_at >= ? AND b.created_at <= ?
        GROUP BY b.categories
        HAVING book_count > 0
        ORDER BY comment_count DESC
        LIMIT 10
    ";
    
    $categoryStmt = $pdo->prepare($categoryPerformanceQuery);
    $categoryStmt->execute([$startDate, $endDate]);
    $categoryPerformance = $categoryStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get user engagement patterns
    $engagementQuery = "
        SELECT 
            u.id,
            u.username,
            u.role,
            COUNT(c.id) as comment_count,
            COUNT(DISTINCT c.book_id) as books_commented,
            MIN(c.created_at) as first_comment,
            MAX(c.created_at) as last_comment,
            TIMESTAMPDIFF(DAY, MIN(c.created_at), MAX(c.created_at)) as engagement_span_days
        FROM users u
        INNER JOIN comments c ON u.id = c.user_id
        WHERE c.created_at >= ? AND c.created_at <= ?
        GROUP BY u.id, u.username, u.role
        HAVING comment_count > 0
        ORDER BY comment_count DESC, books_commented DESC
        LIMIT 15
    ";
    
    $engagementStmt = $pdo->prepare($engagementQuery);
    $engagementStmt->execute([$startDate, $endDate]);
    $userEngagement = $engagementStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get content quality metrics
    $qualityQuery = "
        SELECT 
            DATE(c.created_at) as date,
            COUNT(*) as total_comments,
            SUM(CASE WHEN LENGTH(c.comment_text) > 50 THEN 1 ELSE 0 END) as quality_comments,
            AVG(LENGTH(c.comment_text)) as avg_comment_length
        FROM comments c
        WHERE c.created_at >= ? AND c.created_at <= ?
        GROUP BY DATE(c.created_at)
        ORDER BY date DESC
        LIMIT 30
    ";
    
    $qualityStmt = $pdo->prepare($qualityQuery);
    $qualityStmt->execute([$startDate, $endDate]);
    $contentQuality = $qualityStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get trending topics/books
    $trendingQuery = "
        SELECT 
            b.id,
            b.title,
            b.author,
            b.categories,
            COUNT(c.id) as recent_comments,
            COUNT(DISTINCT c.user_id) as unique_users,
            MAX(c.created_at) as latest_activity,
            TIMESTAMPDIFF(DAY, b.created_at, NOW()) as book_age_days
        FROM books b
        LEFT JOIN comments c ON b.id = c.book_id AND c.created_at >= ?
        WHERE b.created_at >= ?
        GROUP BY b.id, b.title, b.author, b.categories, b.created_at
        HAVING recent_comments > 0
        ORDER BY recent_comments DESC, unique_users DESC
        LIMIT 10
    ";
    
    $trendingStmt = $pdo->prepare($trendingQuery);
    $trendingStmt->execute([$startDate, $startDate]);
    $trendingBooks = $trendingStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get activity heatmap data (day of week + hour)
    $heatmapQuery = "
        SELECT 
            DAYOFWEEK(created_at) as day_of_week,
            HOUR(created_at) as hour,
            COUNT(*) as activity_count
        FROM (
            SELECT created_at FROM books WHERE created_at >= ? AND created_at <= ?
            UNION ALL
            SELECT created_at FROM comments WHERE created_at >= ? AND created_at <= ?
            UNION ALL
            SELECT created_at FROM users WHERE created_at >= ? AND created_at <= ?
        ) all_activity
        GROUP BY DAYOFWEEK(created_at), HOUR(created_at)
        ORDER BY day_of_week, hour
    ";
    
    $heatmapStmt = $pdo->prepare($heatmapQuery);
    $heatmapStmt->execute([
        $startDate, $endDate, // books
        $startDate, $endDate, // comments
        $startDate, $endDate  // users
    ]);
    $activityHeatmap = $heatmapStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get retention metrics
    $retentionQuery = "
        SELECT 
            WEEK(u.created_at) as signup_week,
            COUNT(DISTINCT u.id) as signups,
            COUNT(DISTINCT c.user_id) as active_in_comments,
            ROUND((COUNT(DISTINCT c.user_id) / COUNT(DISTINCT u.id)) * 100, 2) as retention_rate
        FROM users u
        LEFT JOIN comments c ON u.id = c.user_id AND c.created_at >= u.created_at + INTERVAL 1 WEEK
        WHERE u.created_at >= ? AND u.created_at <= ?
        GROUP BY WEEK(u.created_at)
        HAVING signups > 0
        ORDER BY signup_week DESC
        LIMIT 8
    ";
    
    $retentionStmt = $pdo->prepare($retentionQuery);
    $retentionStmt->execute([$startDate, $endDate]);
    $retentionMetrics = $retentionStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Prepare analytics response
    $analyticsData = [
        'time_analytics' => $timeAnalytics,
        'user_demographics' => $userDemographics,
        'category_performance' => $categoryPerformance,
        'user_engagement' => $userEngagement,
        'content_quality' => $contentQuality,
        'trending_books' => $trendingBooks,
        'activity_heatmap' => $activityHeatmap,
        'retention_metrics' => $retentionMetrics,
        'summary_insights' => [
            'peak_activity_hour' => !empty($timeAnalytics) ? $timeAnalytics[0]['hour'] : 14,
            'most_active_category' => !empty($categoryPerformance) ? $categoryPerformance[0]['categories'] : 'Không xác định',
            'avg_engagement_span' => !empty($userEngagement) ? round(array_sum(array_column($userEngagement, 'engagement_span_days')) / count($userEngagement), 1) : 0,
            'quality_score' => !empty($contentQuality) ? round(array_sum(array_column($contentQuality, 'quality_comments')) / array_sum(array_column($contentQuality, 'total_comments')) * 100, 1) : 0
        ]
    ];
    
    // Success response
    echo json_encode([
        'success' => true,
        'data' => $analyticsData,
        'generated_at' => date('Y-m-d H:i:s'),
        'period' => [
            'start' => $startDate,
            'end' => $endDate,
            'days' => $days
        ]
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'debug_info' => [
            'file' => __FILE__,
            'line' => $e->getLine()
        ]
    ], JSON_UNESCAPED_UNICODE);
}
?>
