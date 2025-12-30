<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit();
}

require_once __DIR__ . '/../helpers/book_helpers.php';

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Check for include_chapters param
    $includeChapters = isset($_GET['include_chapters']) && $_GET['include_chapters'] == 'true';
    // Support both 'id' and 'book_id' parameters
    $bookId = isset($_GET['id']) ? intval($_GET['id']) : (isset($_GET['book_id']) ? intval($_GET['book_id']) : null);

    // Simple query to get books with categories (exclude deleted books)
    $sql = "SELECT 
                id,
                title,
                author,
                description,
                cover_image_url,
                COALESCE(total_pages, 0) as total_pages,
                (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as chapters,
                (SELECT COUNT(*) FROM book_chapters bc2 WHERE bc2.book_id = books.id) as chapter_count,
                (SELECT COUNT(*) FROM book_chapters bc3 WHERE bc3.book_id = books.id) as total_chapters,
                difficulty_level,
                language,
                categories,
                COALESCE(total_pages, 0) as page_count
            FROM books 
            WHERE title NOT LIKE '[DELETED]%'";
    
    // Filter by book_id if provided
    if ($bookId) {
        $sql .= " AND id = :book_id";
    }
    
    $sql .= " ORDER BY id ASC";

    $stmt = $pdo->prepare($sql);
    
    // Bind book_id parameter if provided
    if ($bookId) {
        $stmt->bindParam(':book_id', $bookId, PDO::PARAM_INT);
    }
    
    $stmt->execute();
    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Process each book
    $baseUrl = "http://localhost/webdocsach/backend";
    
    foreach ($books as &$book) {
        // Calculate actual pages from chapters content
        $calculated_pages = 0;
        $WORDS_PER_PAGE = 400;

        // Get chapters for this book
        $chapterFields = $includeChapters ? "id, title, content, word_count, chapter_number, created_at" : "content";
        $chaptersStmt = $pdo->prepare("SELECT $chapterFields FROM book_chapters WHERE book_id = ? ORDER BY chapter_number ASC");
        $chaptersStmt->execute([$book['id']]);
        $bookChapters = $chaptersStmt->fetchAll(PDO::FETCH_ASSOC);

        if (!empty($bookChapters)) {
            foreach ($bookChapters as $chapter) {
                if (!empty($chapter["content"])) {
                    $words = count_words_universal($chapter["content"]);
                    $pages_in_chapter = max(1, ceil($words / $WORDS_PER_PAGE));
                    $calculated_pages += $pages_in_chapter;
                } else {
                    $calculated_pages += 1; // Empty chapter = 1 page
                }
            }
        }

        // Sử dụng total_pages từ database (đã được cập nhật đúng)
        if ($book['total_pages'] > 0) {
            // Dùng giá trị từ database (đã cập nhật đúng)
            $book['page_count'] = $book['total_pages'];
            $book['calculated_from_chapters'] = false;
        } else if ($calculated_pages > 0) {
            // Fallback: tính từ chapters nếu database trống
            $book['total_pages'] = $calculated_pages;
            $book['page_count'] = $calculated_pages;
            $book['calculated_from_chapters'] = true;
        } else {
            $book['calculated_from_chapters'] = false;
        }

        // If includeChapters param is set, add chapters array to book
        if ($includeChapters) {
            $book['chapters'] = $bookChapters;
        }
        
        // Process cover image URL - don't set default image
        if ($book['cover_image_url'] && !filter_var($book['cover_image_url'], FILTER_VALIDATE_URL)) {
            $book['cover_image_url'] = $baseUrl . $book['cover_image_url'];
        }
        // If no cover_image_url, leave it as null for frontend to handle
        
        // Ensure numeric fields are properly typed
        $book['average_rating'] = floatval($book['average_rating'] ?? 0);
        $book['total_ratings'] = intval($book['total_ratings'] ?? 0);
        $book['total_views'] = intval($book['total_views'] ?? 0);
        
        // Convert categories from string to array
        if (!empty($book['categories'])) {
            $book['categories'] = array_map('trim', explode(',', $book['categories']));
        } else {
            $book['categories'] = ['Chưa phân loại'];
        }
    }
    
    $response = [
        'success' => true,
        'books' => $books,
        'total' => count($books),
        'message' => 'Books with categories included',
        'timestamp' => date('Y-m-d H:i:s')
    ];
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>