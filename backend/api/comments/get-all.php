<?php
// Get all comments API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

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
    
    // Get comments with user and book info
    $stmt = $pdo->prepare("
        SELECT 
            c.id,
            c.comment_text as content,
            c.status,
            c.created_at,
            c.updated_at,
            u.username as user_name,
            u.full_name,
            b.title as book_title,
            DATE_FORMAT(c.created_at, '%d/%m/%Y %H:%i') as formatted_date
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN books b ON c.book_id = b.id
        ORDER BY c.created_at DESC
    ");
    $stmt->execute();
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get stats with status column
    $statsStmt = $pdo->prepare("
        SELECT 
            COUNT(*) as total_comments,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_comments,
            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_comments,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_comments,
            SUM(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as comments_this_week,
            SUM(CASE WHEN MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) THEN 1 ELSE 0 END) as comments_this_month
        FROM comments
    ");
    $statsStmt->execute();
    $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
    
    // Success response
    echo json_encode([
        'success' => true,
        'data' => [
            'comments' => $comments,
            'stats' => $stats
        ]
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
