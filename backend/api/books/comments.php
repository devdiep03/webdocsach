<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Origin");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $database = new Database();
        $db = $database->getConnection();

        // Lấy book_id từ query parameter
        $book_id = isset($_GET['book_id']) ? (int)$_GET['book_id'] : 0;
        $is_admin_view = isset($_GET['admin']) && $_GET['admin'] === '1';
        
        if ($book_id <= 0) {
            echo json_encode([
                'success' => false,
                'error' => 'book_id is required'
            ]);
            exit;
        }

        // Lấy thông tin sách
        $book_query = "SELECT id, title, author, cover_image_url as cover_image, categories 
                       FROM books WHERE id = :book_id";
        $book_stmt = $db->prepare($book_query);
        $book_stmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
        $book_stmt->execute();
        $book = $book_stmt->fetch(PDO::FETCH_ASSOC);

        if (!$book) {
            echo json_encode([
                'success' => false,
                'error' => 'Book not found'
            ]);
            exit;
        }

        // Lấy danh sách bình luận của sách
        // Admin: lấy tất cả | User thường: chỉ lấy approved
        $status_filter = $is_admin_view ? "" : "AND c.status = 'approved'";
        
        $comments_query = "SELECT 
                            c.id,
                            c.comment_text as content,
                            c.status,
                            c.created_at,
                            c.updated_at,
                            u.full_name,
                            u.username,
                            u.role,
                            u.email as user_email,
                            u.id as user_id
                          FROM comments c
                          LEFT JOIN users u ON c.user_id = u.id
                          WHERE c.book_id = :book_id $status_filter
                          ORDER BY c.created_at DESC";

        $comments_stmt = $db->prepare($comments_query);
        $comments_stmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
        $comments_stmt->execute();
        
        $comments = [];
        while ($row = $comments_stmt->fetch(PDO::FETCH_ASSOC)) {
            $comments[] = [
                'id' => (int)$row['id'],
                'comment_text' => $row['content'], // Frontend expects comment_text
                'status' => $row['status'], // Lấy status thật từ database
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
                'user_id' => (int)$row['user_id'],
                'full_name' => $row['full_name'], // Frontend expects full_name
                'username' => $row['username'], // Frontend expects username as fallback
                'role' => $row['role'], // Add user role for admin detection
                'user_email' => $row['user_email']
            ];
        }

        // Thống kê bình luận theo status thật
        $stats = [
            'total' => count($comments),
            'pending' => count(array_filter($comments, fn($c) => $c['status'] === 'pending')),
            'approved' => count(array_filter($comments, fn($c) => $c['status'] === 'approved')),
            'rejected' => count(array_filter($comments, fn($c) => $c['status'] === 'rejected'))
        ];

        echo json_encode([
            'success' => true,
            'data' => [
                'book' => [
                    'id' => (int)$book['id'],
                    'title' => $book['title'],
                    'author' => $book['author'],
                    'cover_image' => $book['cover_image'],
                    'categories' => $book['categories']
                ],
                'comments' => $comments,
                'total_comments' => count($comments), // Chỉ đếm approved comments
                'stats' => $stats
            ]
        ]);

    } catch (Exception $e) {
        echo json_encode([
            'success' => false,
            'error' => 'Database error: ' . $e->getMessage()
        ]);
    }
} elseif ($method === 'POST') {
    // Handle POST request - Add new comment
    try {
        $database = new Database();
        $db = $database->getConnection();
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $book_id = $input['book_id'] ?? null;
        $comment_text = trim($input['comment_text'] ?? '');
        $user_id = $input['user_id'] ?? null;
        
        if (!$book_id || !$comment_text || !$user_id) {
            echo json_encode([
                'success' => false,
                'message' => 'Thiếu thông tin bắt buộc'
            ]);
            exit;
        }
        
        if (strlen($comment_text) < 3) {
            echo json_encode([
                'success' => false,
                'message' => 'Bình luận phải có ít nhất 3 ký tự'
            ]);
            exit;
        }
        
        // Verify user exists
        $stmt = $db->prepare("SELECT id FROM users WHERE id = ? AND is_active = 1");
        $stmt->execute([$user_id]);
        if (!$stmt->fetch()) {
            echo json_encode([
                'success' => false,
                'message' => 'Người dùng không hợp lệ'
            ]);
            exit;
        }
        
        // Insert comment with pending status
        $stmt = $db->prepare("
            INSERT INTO comments (book_id, user_id, comment_text, status, created_at, updated_at)
            VALUES (?, ?, ?, 'pending', NOW(), NOW())
        ");
        $stmt->execute([$book_id, $user_id, $comment_text]);
        $comment_id = $db->lastInsertId();
        
        // Get the created comment
        $stmt = $db->prepare("
            SELECT c.*, u.username, u.full_name
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.id = ?
        ");
        $stmt->execute([$comment_id]);
        $comment = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'message' => 'Bình luận đã được gửi',
            'data' => $comment
        ]);
        
    } catch (Exception $e) {
        echo json_encode([
            'success' => false,
            'message' => 'Lỗi: ' . $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'success' => false,
        'error' => 'Invalid request method'
    ]);
}
?>