<?php
/**
 * Book Detail API
 * GET /api/books/detail.php?id={book_id}
 */

header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: *');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit();
}

// Only allow GET method
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    // Database connection with explicit charset
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");

    // Check if book ID is provided
    if (!isset($_GET['id']) || empty($_GET['id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Book ID is required'], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $book_id = (int)$_GET['id'];

    // Get book details with chapter count
    $sql = "SELECT 
                b.id,
                b.title,
                b.author,
                b.description,
                b.cover_image_url,
                b.categories,
                COALESCE(bc.chapter_count, 0) as chapter_count,
                COALESCE(b.total_pages, 0) as page_count,
                COALESCE(bc.chapter_count, 0) as total_chapters,
                COALESCE(b.total_pages, 0) as total_pages,

                b.difficulty_level,
                b.language
            FROM books b
            LEFT JOIN (
                SELECT book_id, COUNT(*) as chapter_count
                FROM book_chapters
                GROUP BY book_id
            ) bc ON b.id = bc.book_id
            WHERE b.id = :book_id";
    
    $stmt = $pdo->prepare($sql);
    $stmt->bindParam(':book_id', $book_id);
    $stmt->execute();
    $book_data = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$book_data) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Book not found'], JSON_UNESCAPED_UNICODE);
        exit();
    }

    // Get book reviews
    $reviews_query = "SELECT r.*, u.username, u.full_name, u.avatar_url
                     FROM reviews r
                     JOIN users u ON r.user_id = u.id
                     WHERE r.book_id = :book_id
                     ORDER BY r.created_at DESC
                     LIMIT 10";
    
    $stmt = $pdo->prepare($reviews_query);
    $stmt->bindParam(':book_id', $book_id);
    $stmt->execute();
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Get related books (same categories)
    $related_query = "SELECT DISTINCT b.id, b.title, b.author, b.cover_image_url
                     FROM books b
                     JOIN book_categories bc ON b.id = bc.book_id
                     WHERE bc.category_id IN (
                         SELECT category_id FROM book_categories WHERE book_id = :book_id
                     )
                     AND b.id != :book_id
                     ORDER BY b.created_at DESC
                     LIMIT 6";
    
    $stmt = $pdo->prepare($related_query);
    $stmt->bindParam(':book_id', $book_id);
    $stmt->execute();
    $related_books = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calculate actual pages from chapters content
    $calculated_pages = 0;
    $WORDS_PER_PAGE = 400;
    
    // Get chapters for this book
    $chaptersStmt = $pdo->prepare("SELECT content FROM book_chapters WHERE book_id = ?");
    $chaptersStmt->execute([$book_id]);
    $bookChapters = $chaptersStmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (!empty($bookChapters)) {
        foreach ($bookChapters as $chapter) {
            if (!empty($chapter["content"])) {
                $words = str_word_count(strip_tags($chapter["content"]));
                $pages_in_chapter = max(1, ceil($words / $WORDS_PER_PAGE));
                $calculated_pages += $pages_in_chapter;
            } else {
                $calculated_pages += 1; // Empty chapter = 1 page
            }
        }
    }
    
    // Sử dụng total_pages từ database (đã được cập nhật đúng)
    // Chỉ tính lại nếu database chưa có giá trị
    if ($book_data['total_pages'] > 0) {
        // Dùng giá trị từ database (đã cập nhật đúng)
        $book_data['page_count'] = $book_data['total_pages'];
        $book_data['calculated_from_chapters'] = false;
    } else if ($calculated_pages > 0) {
        // Fallback: tính từ chapters nếu database trống
        $book_data['total_pages'] = $calculated_pages;
        $book_data['page_count'] = $calculated_pages;
        $book_data['calculated_from_chapters'] = true;
    } else {
        $book_data['calculated_from_chapters'] = false;
    }

    // Prepare response
    $response_data = [
        'success' => true,
        'data' => [
            'book' => $book_data,
            'reviews' => $reviews,
            'related_books' => $related_books
        ]
    ];

    echo json_encode($response_data, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()], JSON_UNESCAPED_UNICODE);
}

?>