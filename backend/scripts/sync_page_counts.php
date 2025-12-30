<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Database connection
    $host = 'localhost';
    $dbname = 'webdocsach';
    $username = 'root';
    $password = '';

    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Get all books with chapters
    $stmt = $pdo->prepare("
        SELECT b.id, b.title, b.total_pages as current_pages,
               GROUP_CONCAT(c.word_count) as chapter_word_counts
        FROM books b 
        LEFT JOIN book_chapters c ON b.id = c.book_id 
        GROUP BY b.id, b.title, b.total_pages
        ORDER BY b.id
    ");
    $stmt->execute();
    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $updates = [];
    
    foreach ($books as $book) {
        $currentPages = intval($book['current_pages']);
        $calculatedPages = 0;
        
        if ($book['chapter_word_counts']) {
            $wordCounts = explode(',', $book['chapter_word_counts']);
            foreach ($wordCounts as $wordCount) {
                $words = intval($wordCount) ?: 0;
                $pages = max(1, ceil($words / 400)); // 400 words per page
                $calculatedPages += $pages;
            }
        } else {
            $calculatedPages = 1; // Default for books without chapters
        }
        
        if ($currentPages !== $calculatedPages) {
            // Update the book's total_pages
            $updateStmt = $pdo->prepare("UPDATE books SET total_pages = ? WHERE id = ?");
            $updateStmt->execute([$calculatedPages, $book['id']]);
            
            $updates[] = [
                'id' => $book['id'],
                'title' => $book['title'],
                'old_pages' => $currentPages,
                'new_pages' => $calculatedPages
            ];
        }
    }

    echo json_encode([
        'success' => true,
        'message' => 'Page counts synchronized successfully',
        'updates' => $updates,
        'total_books_updated' => count($updates)
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>