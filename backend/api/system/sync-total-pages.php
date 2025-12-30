<?php
/**
 * API endpoint to sync total_pages for all books
 */

mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/Database.php';

function calculateChapterPages($content) {
    if (empty($content)) return 1;
    
    // MATCH FRONTEND LOGIC EXACTLY (JavaScript split method)
    $WORDS_PER_PAGE = 400;
    
    // Use same logic as frontend: split by whitespace
    $words = preg_split('/\s+/', trim($content));
    $words = array_filter($words, function($word) { return strlen($word) > 0; });
    $wordCount = count($words);
    
    return max(1, ceil($wordCount / $WORDS_PER_PAGE));
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only POST method allowed');
    }
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $updated = [];
    $errors = [];
    
    // Get all books
    $stmt = $pdo->query("SELECT id, title, total_pages FROM books ORDER BY id");
    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($books as $book) {
        try {
            // Get chapters for this book
            $chapterStmt = $pdo->prepare("SELECT content FROM book_chapters WHERE book_id = ? ORDER BY id");
            $chapterStmt->execute([$book['id']]);
            $chapters = $chapterStmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (empty($chapters)) {
                continue; // Skip books without chapters
            }
            
            // Calculate total pages
            $totalPages = 0;
            foreach ($chapters as $chapter) {
                $totalPages += calculateChapterPages($chapter['content']);
            }
            
            // Update if different
            if ($totalPages != $book['total_pages']) {
                $updateStmt = $pdo->prepare("UPDATE books SET total_pages = ? WHERE id = ?");
                $updateStmt->execute([$totalPages, $book['id']]);
                
                $updated[] = [
                    'id' => $book['id'],
                    'title' => $book['title'],
                    'old_pages' => $book['total_pages'],
                    'new_pages' => $totalPages
                ];
            }
            
        } catch (Exception $e) {
            $errors[] = [
                'book_id' => $book['id'],
                'error' => $e->getMessage()
            ];
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Sync completed',
        'updated_books' => count($updated),
        'total_books' => count($books),
        'updates' => $updated,
        'errors' => $errors
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    error_log("Sync Total Pages Error: " . $e->getMessage());
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>