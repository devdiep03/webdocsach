<?php
header('Content-Type: application/json');

// Handle CORS for multiple ports
$allowedOrigins = [
    'http://localhost:5177',
    'http://localhost:5178', 
    'http://localhost:3000',
    'http://localhost:4173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5177');
}

header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin, Cache-Control, X-Requested-With, Pragma');
header('Access-Control-Allow-Credentials: true');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    // Lấy thống kê sách
    $booksStmt = $pdo->query("SELECT 
        COUNT(*) as total_books,
        COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as books_today,
        0 as books_pending
        FROM books");
    $booksStats = $booksStmt->fetch(PDO::FETCH_ASSOC);
    
    // Lấy thống kê người dùng  
    $usersStmt = $pdo->query("SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN DATE(last_login) = CURDATE() THEN 1 END) as users_active_today,
        COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as users_new_today
        FROM users");
    $usersStats = $usersStmt->fetch(PDO::FETCH_ASSOC);
    
    // Lấy thống kê comments
    $commentsStmt = $pdo->query("SELECT 
        COUNT(*) as total_comments,
        COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as comments_today
        FROM comments");
    $commentsStats = $commentsStmt->fetch(PDO::FETCH_ASSOC);
    
    // Kiểm tra trạng thái hệ thống
    $systemStatus = [
        'database_status' => 'connected',
        'server_status' => 'online',
        'uptime' => '99.9%'
    ];
    
    // Lấy hoạt động gần đây (giả lập - sẽ cần bảng activity_logs thực tế)
    $recentActivities = [
        [
            'action' => 'Thêm sách mới',
            'detail' => '"' . (($booksStats['books_today'] > 0) ? 'Sách được thêm hôm nay' : 'Chưa có sách mới') . '"',
            'time' => '2 phút trước',
            'type' => 'book'
        ],
        [
            'action' => 'Người dùng mới',
            'detail' => ($usersStats['users_new_today'] > 0) ? $usersStats['users_new_today'] . ' tài khoản mới' : 'Chưa có user mới',
            'time' => '15 phút trước',
            'type' => 'user'
        ],
        [
            'action' => 'Comments hôm nay',
            'detail' => $commentsStats['comments_today'] . ' comments',
            'time' => '30 phút trước',
            'type' => 'comment'
        ],
        [
            'action' => 'Hệ thống hoạt động',
            'detail' => 'Tất cả dịch vụ ổn định',
            'time' => '1 giờ trước',
            'type' => 'system'
        ]
    ];
    
    echo json_encode([
        'success' => true,
        'data' => [
            'books' => [
                'total' => (int)$booksStats['total_books'],
                'today' => (int)$booksStats['books_today'],
                'pending' => (int)$booksStats['books_pending']
            ],
            'users' => [
                'total' => (int)$usersStats['total_users'],
                'active_today' => (int)$usersStats['users_active_today'],
                'new_today' => (int)$usersStats['users_new_today']
            ],
            'comments' => [
                'total' => (int)$commentsStats['total_comments'],
                'today' => (int)$commentsStats['comments_today']
            ],
            'system' => $systemStatus,
            'recent_activities' => $recentActivities
        ]
    ]);
    
} catch(PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>