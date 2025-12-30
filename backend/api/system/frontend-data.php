<?php
/**
 * API thống nhất cho Frontend Dashboard
 * Trả về dữ liệu với format nhất quán
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    $endpoint = $_GET['endpoint'] ?? '';
    
    switch ($endpoint) {
        case 'dashboard_stats':
            // Dashboard stats
            $stats = [
                'totalBooks' => (int)$pdo->query("SELECT COUNT(*) FROM books WHERE is_active = 1")->fetchColumn(),
                'totalUsers' => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE is_active = 1")->fetchColumn(),
            // Sum chapter counts from book_chapters to reflect actual inserted chapters
            'totalChapters' => (int)$pdo->query("SELECT COALESCE(SUM((SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id)), 0) FROM books WHERE is_active = 1")->fetchColumn(),
                'totalPages' => (int)$pdo->query("SELECT SUM(COALESCE(total_pages, 0)) FROM books WHERE is_active = 1")->fetchColumn(),
                'totalComments' => (int)$pdo->query("SELECT COUNT(*) FROM comments")->fetchColumn(),
                'todayActivity' => (int)$pdo->query("SELECT COUNT(*) FROM comments WHERE DATE(created_at) = CURDATE()")->fetchColumn()
            ];
            
            // Recent activities
            $activities_stmt = $pdo->query("
                (SELECT 'book' as type, CONCAT('Sách mới: ', title) as action, title as name, created_at as time 
                 FROM books WHERE is_active = 1 ORDER BY created_at DESC LIMIT 3)
                UNION ALL
                (SELECT 'comment' as type, 'Bình luận mới' as action, CONCAT('Comment #', id) as name, created_at as time 
                 FROM comments ORDER BY created_at DESC LIMIT 3)
                ORDER BY time DESC LIMIT 5
            ");
            $activities = $activities_stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'stats' => $stats,
                    'recentActivities' => $activities
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'books':
            // All books
            $stmt = $pdo->prepare("
                SELECT id, title, author, description, cover_image_url, categories, is_active, created_at,
                       (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as chapter_count,
                       COALESCE(total_pages, 0) as page_count,
                       COALESCE(total_pages, 0) as total_pages
                FROM books 
                ORDER BY created_at DESC
            ");
            $stmt->execute();
            $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Database data is now properly encoded - no manual fixes needed
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'books' => $books,
                    'total' => count($books),
                    'active' => count(array_filter($books, fn($b) => $b['is_active'] == 1))
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'users':
            // All users
            $stmt = $pdo->prepare("
                SELECT id, username, email, full_name, role, is_active, 
                       created_at, last_login
                FROM users 
                ORDER BY created_at DESC
            ");
            $stmt->execute();
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'users' => $users,
                    'total' => count($users),
                    'active' => count(array_filter($users, fn($u) => $u['is_active'] == 1)),
                    'admins' => count(array_filter($users, fn($u) => $u['role'] === 'admin')),
                    'regular_users' => count(array_filter($users, fn($u) => $u['role'] === 'user'))
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'comments':
            // All comments
            $stmt = $pdo->query("
                SELECT c.id, c.comment_text, c.status, c.created_at,
                       u.username, u.full_name,
                       b.title as book_title
                FROM comments c
                LEFT JOIN users u ON c.user_id = u.id
                LEFT JOIN books b ON c.book_id = b.id
                ORDER BY c.created_at DESC
                LIMIT 50
            ");
            $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'comments' => $comments,
                    'total' => count($comments),
                    'approved' => count(array_filter($comments, fn($c) => $c['status'] == 'approved')),
                    'pending' => count(array_filter($comments, fn($c) => $c['status'] == 'pending')),
                    'rejected' => count(array_filter($comments, fn($c) => $c['status'] == 'rejected'))
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'overview':
            // Tổng quan cho trang chính
            $overview = [
                'books' => [
                    'total' => (int)$pdo->query("SELECT COUNT(*) FROM books")->fetchColumn(),
                    'active' => (int)$pdo->query("SELECT COUNT(*) FROM books WHERE is_active = 1")->fetchColumn()
                ],
                'users' => [
                    'total' => (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn(),
                    'active' => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE is_active = 1")->fetchColumn(),
                    'admins' => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn(),
                    'users' => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'user'")->fetchColumn()
                ],
                'engagement' => [
                    'total_comments' => (int)$pdo->query("SELECT COUNT(*) FROM comments")->fetchColumn(),
                    'today_activity' => (int)$pdo->query("SELECT COUNT(*) FROM comments WHERE DATE(created_at) = CURDATE()")->fetchColumn()
                ]
            ];
            
            echo json_encode([
                'success' => true,
                'data' => $overview
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            throw new Exception('Invalid endpoint. Available: dashboard_stats, books, users, comments, overview');
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>