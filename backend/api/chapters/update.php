<?php
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

require_once '../../config/database.php';
require_once __DIR__ . '/../helpers/book_helpers.php';

// Initialize database connection
$database = new Database();
$conn = $database->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON data');
    }
    
    $chapter_id = $input['chapter_id'] ?? null;
    $title = $input['title'] ?? null;
    $content = $input['content'] ?? null;
    
    if (!$chapter_id || !$title || !$content) {
        throw new Exception('Missing required fields: chapter_id, title, content');
    }
    
    // Calculate word count and reading time using universal word count
    $word_count = count_words_universal($content);
    $reading_time_minutes = max(1, ceil($word_count * 0.4 / 60));
    
    // Get book_id before update
    $get_book_stmt = $conn->prepare("SELECT book_id FROM book_chapters WHERE id = ?");
    $get_book_stmt->execute([$chapter_id]);
    
    if ($get_book_stmt->rowCount() === 0) {
        throw new Exception('Chapter not found');
    }
    
    $book_id = $get_book_stmt->fetch(PDO::FETCH_ASSOC)['book_id'];
    
    // Update chapter with word_count and reading_time_minutes
    $stmt = $conn->prepare("UPDATE book_chapters SET title = ?, content = ?, word_count = ?, reading_time_minutes = ? WHERE id = ?");
    $result = $stmt->execute([$title, $content, $word_count, $reading_time_minutes, $chapter_id]);
    
    if ($result && $stmt->rowCount() > 0) {
        // Use helper function to update book stats
        $stats_updated = update_book_stats_after_chapter_change($book_id, $conn);
        
        if (!$stats_updated) {
            error_log("Warning: Failed to update book stats after updating chapter $chapter_id");
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Chapter updated successfully',
            'data' => [
                'chapter_id' => $chapter_id,
                'word_count' => $word_count,
                'reading_time_minutes' => $reading_time_minutes,
                'stats_updated' => $stats_updated
            ]
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Chapter not found or no changes made'
        ]);
    }
    
} catch (Exception $e) {
    error_log("Update chapter error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>