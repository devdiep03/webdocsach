<?php
// get-reading-history.php - API lấy lịch sử đọc của user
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

    // Lấy parameters
    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    $book_id = isset($_GET['book_id']) ? (int)$_GET['book_id'] : null;
    $days = isset($_GET['days']) ? (int)$_GET['days'] : 30; // Mặc định 30 ngày gần nhất
    $group_by = isset($_GET['group_by']) ? $_GET['group_by'] : 'date'; // date, week, month

    if (!$user_id) {
        echo json_encode([
            'success' => false,
            'message' => 'User ID is required'
        ]);
        exit;
    }

    // Xây dựng WHERE clause cho reading_sessions (chỉ đếm phiên đọc thực)
    $whereConditions = ['rs.user_id = :user_id', 'rs.reading_time_minutes > 0'];
    $params = [':user_id' => $user_id];

    if ($book_id) {
        $whereConditions[] = 'rs.book_id = :book_id';
        $params[':book_id'] = $book_id;
    }

    if ($days > 0) {
        $whereConditions[] = 'DATE(rs.last_read_at) >= DATE_SUB(CURDATE(), INTERVAL :days DAY)';
        $params[':days'] = $days;
    }

    $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);

    // Query lấy lịch sử đọc chi tiết từ reading_sessions
    $detailQuery = "
        SELECT 
            rs.id,
            DATE(rs.last_read_at) as session_date,
            rs.reading_time_minutes,
            rs.current_page as pages_read,
            0 as progress_before,
            rs.progress_percentage as progress_after,
            'Unknown' as reading_location,
            5 as mood_rating,
            '' as notes,
            rs.created_at,
            b.id as book_id,
            b.title as book_title,
            b.author as book_author,
            b.cover_image_url,
            b.total_pages
        FROM reading_sessions rs
        INNER JOIN books b ON rs.book_id = b.id
        $whereClause
        ORDER BY rs.last_read_at DESC, rs.created_at DESC
        LIMIT 100
    ";

    $detailStmt = $pdo->prepare($detailQuery);
    foreach ($params as $key => $value) {
        $detailStmt->bindValue($key, $value);
    }
    $detailStmt->execute();
    $readingHistory = $detailStmt->fetchAll(PDO::FETCH_ASSOC);

    // Query thống kê theo nhóm thời gian từ reading_sessions
    $groupByField = '';
    switch ($group_by) {
        case 'week':
            $groupByField = 'YEARWEEK(rs.last_read_at)';
            break;
        case 'month':
            $groupByField = 'DATE_FORMAT(rs.last_read_at, "%Y-%m")';
            break;
        default:
            $groupByField = 'DATE(rs.last_read_at)';
            break;
    }

    $statsQuery = "
        SELECT 
            $groupByField as period,
            DATE(rs.last_read_at) as session_date,
            COUNT(*) as total_sessions,
            SUM(rs.reading_time_minutes) as total_reading_time,
            SUM(rs.current_page) as total_pages_read,
            AVG(rs.reading_time_minutes) as avg_session_time,
            AVG(5) as avg_mood_rating,
            COUNT(DISTINCT rs.book_id) as books_read_count
        FROM reading_sessions rs
        $whereClause
        GROUP BY $groupByField
        ORDER BY rs.last_read_at DESC
        LIMIT 50
    ";

    $statsStmt = $pdo->prepare($statsQuery);
    foreach ($params as $key => $value) {
        $statsStmt->bindValue($key, $value);
    }
    $statsStmt->execute();
    $periodStats = $statsStmt->fetchAll(PDO::FETCH_ASSOC);

    // Thống kê tổng quan từ reading_sessions
    $overallStatsQuery = "
        SELECT 
            COUNT(*) as total_sessions,
            SUM(rs.reading_time_minutes) as total_reading_time,
            SUM(rs.current_page) as total_pages_read,
            AVG(rs.reading_time_minutes) as avg_session_time,
            AVG(5) as avg_mood_rating,
            COUNT(DISTINCT rs.book_id) as unique_books_read,
            MIN(DATE(rs.created_at)) as first_reading_date,
            MAX(DATE(rs.last_read_at)) as last_reading_date,
            1 as current_streak_days,
            (SELECT COUNT(*) FROM personal_library pl WHERE pl.user_id = rs.user_id AND pl.status = 'completed') as completed_books
        FROM reading_sessions rs
        $whereClause
    ";

    $overallStmt = $pdo->prepare($overallStatsQuery);
    foreach ($params as $key => $value) {
        $overallStmt->bindValue($key, $value);
    }
    $overallStmt->execute();
    $overallStats = $overallStmt->fetch(PDO::FETCH_ASSOC);

    // Sách được đọc nhiều nhất trong khoảng thời gian từ reading_sessions
    $topBooksQuery = "
        SELECT 
            b.id,
            b.title,
            b.author,
            b.cover_image_url,
            COUNT(*) as session_count,
            SUM(rs.reading_time_minutes) as total_time,
            SUM(rs.current_page) as total_pages,
            MAX(DATE(rs.last_read_at)) as last_read_date
        FROM reading_sessions rs
        INNER JOIN books b ON rs.book_id = b.id
        $whereClause
        GROUP BY rs.book_id
        ORDER BY total_time DESC, session_count DESC
        LIMIT 10
    ";

    $topBooksStmt = $pdo->prepare($topBooksQuery);
    foreach ($params as $key => $value) {
        $topBooksStmt->bindValue($key, $value);
    }
    $topBooksStmt->execute();
    $topBooks = $topBooksStmt->fetchAll(PDO::FETCH_ASSOC);

    // Xử lý dữ liệu trả về từ reading_sessions
    foreach ($readingHistory as &$session) {
        $session['progress_change'] = $session['progress_after'] - $session['progress_before'];
        $session['session_date'] = date('Y-m-d', strtotime($session['session_date']));
        $session['created_at'] = date('Y-m-d H:i:s', strtotime($session['created_at']));
    }

    // Format overall stats
    if ($overallStats) {
        $overallStats['avg_session_time'] = round($overallStats['avg_session_time'], 1);
        $overallStats['avg_mood_rating'] = round($overallStats['avg_mood_rating'], 1);
        $overallStats['reading_speed_pages_per_hour'] = 
            $overallStats['total_reading_time'] > 0 ? 
            round($overallStats['total_pages_read'] / ($overallStats['total_reading_time'] / 60), 1) : 0;
    }

    echo json_encode([
        'success' => true,
        'data' => [
            'reading_sessions' => $readingHistory,
            'period_stats' => $periodStats,
            'overall_stats' => $overallStats,
            'top_books' => $topBooks,
            'filter' => [
                'user_id' => $user_id,
                'book_id' => $book_id,
                'days' => $days,
                'group_by' => $group_by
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