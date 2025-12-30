<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Origin");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $database = new Database();
        $db = $database->getConnection();

        // Lấy danh sách sách có bình luận kèm thống kê
        $query = "SELECT 
                    b.id,
                    b.title,
                    b.author,
                    b.cover_image_url as cover_image,
                    b.categories,
                    b.is_active,
                    COUNT(c.id) as total_comments,
                    SUM(CASE WHEN c.status = 'pending' THEN 1 ELSE 0 END) as pending_comments,
                    SUM(CASE WHEN c.status = 'approved' THEN 1 ELSE 0 END) as approved_comments,
                    SUM(CASE WHEN c.status = 'rejected' THEN 1 ELSE 0 END) as rejected_comments,
                    MAX(c.created_at) as latest_comment_date
                  FROM books b
                  INNER JOIN comments c ON b.id = c.book_id
                  GROUP BY b.id, b.title, b.author, b.cover_image_url, b.categories, b.is_active
                  ORDER BY latest_comment_date DESC";

        $stmt = $db->prepare($query);
        $stmt->execute();
        
        $books = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $books[] = [
                'id' => (int)$row['id'],
                'title' => $row['title'],
                'author' => $row['author'],
                'cover_image' => $row['cover_image'],
                'categories' => $row['categories'],
                'is_active' => (bool)$row['is_active'],
                'total_comments' => (int)$row['total_comments'],
                'pending_comments' => (int)($row['pending_comments'] ?? 0),
                'approved_comments' => (int)($row['approved_comments'] ?? 0),
                'rejected_comments' => (int)($row['rejected_comments'] ?? 0),
                'latest_comment_date' => $row['latest_comment_date']
            ];
        }

        echo json_encode([
            'success' => true,
            'data' => [
                'books' => $books,
                'total_books' => count($books),
                'total_comments' => array_sum(array_column($books, 'total_comments'))
            ]
        ]);

    } catch (Exception $e) {
        echo json_encode([
            'success' => false,
            'error' => 'Database error: ' . $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'success' => false,
        'error' => 'Invalid request method'
    ]);
}
?>