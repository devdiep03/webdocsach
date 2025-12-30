<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");

    if (!isset($_GET['book_id']) || empty($_GET['book_id'])) {
        throw new Exception('Book ID is required');
    }

    $bookId = (int)$_GET['book_id'];

    // Get chapters for this book
    $stmt = $pdo->prepare("
        SELECT id, chapter_number, title, content, word_count
        FROM book_chapters 
        WHERE book_id = ? 
        ORDER BY chapter_number ASC
    ");
    
    $stmt->execute([$bookId]);
    $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Keep content as plain text - no HTML conversion needed

    if (empty($chapters)) {
        // Return empty array if no chapters found
        echo json_encode([
            'success' => true,
            'data' => [],
            'message' => 'No chapters found for this book'
        ], JSON_UNESCAPED_UNICODE);
    } else {
        echo json_encode([
            'success' => true,
            'data' => $chapters
        ], JSON_UNESCAPED_UNICODE);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>