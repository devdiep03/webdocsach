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

        // Lấy danh sách sách có đánh giá kèm thống kê
        $query = "SELECT 
                    b.id,
                    b.title,
                    b.author,
                    b.cover_image_url as cover_image,
                    b.categories,
                    b.is_active,
                    COUNT(r.id) as total_reviews,
                    COUNT(CASE WHEN r.rating >= 4 THEN 1 END) as good_reviews,
                    COUNT(CASE WHEN r.rating = 3 THEN 1 END) as average_reviews,
                    COUNT(CASE WHEN r.rating <= 2 THEN 1 END) as poor_reviews,
                    MAX(r.created_at) as latest_review_date,
                    AVG(r.rating) as calculated_avg_rating
                  FROM books b
                  INNER JOIN reviews r ON b.id = r.book_id
                  GROUP BY b.id, b.title, b.author, b.cover_image_url, b.categories, b.is_active
                  ORDER BY latest_review_date DESC";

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
                'total_reviews' => (int)$row['total_reviews'],
                'good_reviews' => (int)$row['good_reviews'],
                'average_reviews' => (int)$row['average_reviews'],
                'poor_reviews' => (int)$row['poor_reviews'],
                'latest_review_date' => $row['latest_review_date'],
                'calculated_avg_rating' => round((float)$row['calculated_avg_rating'], 1)
            ];
        }

        echo json_encode([
            'success' => true,
            'data' => [
                'books' => $books,
                'total_books' => count($books),
                'total_reviews' => array_sum(array_column($books, 'total_reviews')),
                'total_good' => array_sum(array_column($books, 'good_reviews')),
                'total_average' => array_sum(array_column($books, 'average_reviews')),
                'total_poor' => array_sum(array_column($books, 'poor_reviews'))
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