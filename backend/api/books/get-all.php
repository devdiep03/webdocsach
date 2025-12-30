<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    $book_id = isset($_GET['id']) ? intval($_GET['id']) : (isset($_GET['book_id']) ? intval($_GET['book_id']) : null);
    $include_chapters = isset($_GET['include_chapters']) && $_GET['include_chapters'] === 'true';
    
    // Build query - include both naming conventions for compatibility
    if ($book_id) {
        $stmt = $pdo->prepare("
              SELECT *, 
              (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as chapter_count,
              COALESCE(total_pages, 0) as page_count,
              (SELECT COUNT(*) FROM book_chapters bc2 WHERE bc2.book_id = books.id) as total_chapters
              FROM books WHERE id = ?
        ");
        $stmt->execute([$book_id]);
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } else {
        $stmt = $pdo->query("
              SELECT *, 
              (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as chapter_count,
              COALESCE(total_pages, 0) as page_count,
              (SELECT COUNT(*) FROM book_chapters bc2 WHERE bc2.book_id = books.id) as total_chapters
              FROM books ORDER BY id
        ");
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Calculate actual pages from chapters content for each book
    foreach ($books as &$book) {
        $calculated_pages = 0;
        $WORDS_PER_PAGE = 400;
        
        // Get chapters for this book
        $chaptersStmt = $pdo->prepare("SELECT content FROM book_chapters WHERE book_id = ?");
        $chaptersStmt->execute([$book['id']]);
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
    }
    
    // Database data is now properly encoded - no manual fixes needed
    
    // Add chapters if requested
    if ($include_chapters && !empty($books)) {
        foreach ($books as &$book) {
            $stmt = $pdo->prepare("SELECT * FROM book_chapters WHERE book_id = ? ORDER BY chapter_number");
            $stmt->execute([$book['id']]);
            $book['chapters'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        }
    }
    
    echo json_encode([
        'success' => true,
        'books' => $books,
        'total' => count($books)
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("Get books error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>
