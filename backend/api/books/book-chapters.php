<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $book_id = isset($_GET['book_id']) ? (int)$_GET['book_id'] : 0;
    $chapter_number = isset($_GET['chapter']) ? (int)$_GET['chapter'] : 0;
    
    if (!$book_id) {
        throw new Exception('Thiếu book_id');
    }
    
    if ($chapter_number) {
        // Lấy một chương cụ thể
        $stmt = $pdo->prepare("
            SELECT bc.*, b.title as book_title, b.author
            FROM book_chapters bc 
            JOIN books b ON bc.book_id = b.id 
            WHERE bc.book_id = ? AND bc.chapter_number = ?
        ");
        $stmt->execute([$book_id, $chapter_number]);
        $chapter = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$chapter) {
            throw new Exception('Không tìm thấy chương');
        }
        
        // Lấy thông tin chương trước và sau
        $prevStmt = $pdo->prepare("SELECT chapter_number, title FROM book_chapters WHERE book_id = ? AND chapter_number < ? ORDER BY chapter_number DESC LIMIT 1");
        $prevStmt->execute([$book_id, $chapter_number]);
        $prevChapter = $prevStmt->fetch(PDO::FETCH_ASSOC);
        
        $nextStmt = $pdo->prepare("SELECT chapter_number, title FROM book_chapters WHERE book_id = ? AND chapter_number > ? ORDER BY chapter_number ASC LIMIT 1");
        $nextStmt->execute([$book_id, $chapter_number]);
        $nextChapter = $nextStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'chapter' => $chapter,
                'navigation' => [
                    'prev' => $prevChapter,
                    'next' => $nextChapter
                ]
            ]
        ], JSON_UNESCAPED_UNICODE);
        
    } else {
        // Lấy danh sách tất cả chương
        $stmt = $pdo->prepare("
            SELECT bc.*, b.title as book_title, b.author, b.total_pages,
                   (SELECT COUNT(*) FROM book_chapters WHERE book_id = b.id) as total_chapters
            FROM book_chapters bc 
            JOIN books b ON bc.book_id = b.id 
            WHERE bc.book_id = ? 
            ORDER BY bc.chapter_number
        ");
        $stmt->execute([$book_id]);
        $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($chapters)) {
            throw new Exception('Sách không có chương nào');
        }
        
        // Tính toán thống kê
        $totalWords = array_sum(array_column($chapters, 'word_count'));
        $bookInfo = $chapters[0]; // Lấy thông tin sách từ chương đầu tiên
        
        echo json_encode([
            'success' => true,
            'data' => [
                'book_info' => [
                    'id' => $book_id,
                    'title' => $bookInfo['book_title'],
                    'author' => $bookInfo['author'],
                    'total_pages' => $bookInfo['total_pages'],
                    'total_chapters' => $bookInfo['total_chapters'],
                    'total_words' => $totalWords
                ],
                'chapters' => $chapters,
                'stats' => [
                    'chapter_count' => count($chapters),
                    'avg_words_per_chapter' => round($totalWords / count($chapters))
                ]
            ]
        ], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>