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

        // Lấy book_id từ query parameter
        $book_id = isset($_GET['book_id']) ? (int)$_GET['book_id'] : 0;
        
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

        // Lấy danh sách đánh giá của sách
        $reviews_query = "SELECT 
                            r.id,
                            r.rating,
                            r.review_text,
                            r.created_at,
                            r.updated_at,
                            u.username,
                            u.full_name,
                            u.email as user_email,
                            u.id as user_id
                          FROM reviews r
                          LEFT JOIN users u ON r.user_id = u.id
                          WHERE r.book_id = :book_id
                          ORDER BY r.created_at DESC";

        $reviews_stmt = $db->prepare($reviews_query);
        $reviews_stmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
        $reviews_stmt->execute();
        
        $reviews = [];
        while ($row = $reviews_stmt->fetch(PDO::FETCH_ASSOC)) {
            $reviews[] = [
                'id' => (int)$row['id'],
                'rating' => (int)$row['rating'],
                'review_text' => $row['review_text'],
                'created_at' => $row['created_at'],
                'updated_at' => $row['updated_at'],
                'user_id' => (int)$row['user_id'],
                'username' => $row['username'],
                'user_name' => $row['full_name'] ?: $row['username'], // Ưu tiên full_name, fallback về username
                'full_name' => $row['full_name'],
                'user_email' => $row['user_email']
            ];
        }

        // Thống kê đánh giá
        $stats = [
            'total' => count($reviews),
            'rating_5' => count(array_filter($reviews, fn($r) => $r['rating'] === 5)),
            'rating_4' => count(array_filter($reviews, fn($r) => $r['rating'] === 4)),
            'rating_3' => count(array_filter($reviews, fn($r) => $r['rating'] === 3)),
            'rating_2' => count(array_filter($reviews, fn($r) => $r['rating'] === 2)),
            'rating_1' => count(array_filter($reviews, fn($r) => $r['rating'] === 1)),
            'average_rating' => count($reviews) > 0 ? round(array_sum(array_column($reviews, 'rating')) / count($reviews), 1) : 0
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
                'reviews' => $reviews,
                'stats' => $stats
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