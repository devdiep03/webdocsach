<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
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

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON input']);
    exit;
}

// Validate required fields
$required_fields = ['book_id', 'title'];
foreach ($required_fields as $field) {
    if (!isset($input[$field]) || empty($input[$field])) {
        http_response_code(400);
        echo json_encode(['error' => "Missing required field: $field"]);
        exit;
    }
}

$book_id = intval($input['book_id']);
$title = trim($input['title']);
$content = isset($input['content']) ? trim($input['content']) : '';

// Auto-calculate pages_count from content (400 words = 1 page)
// Use universal word count function to support Vietnamese and all languages
$word_count = count_words_universal($content);
$pages_count = max(1, ceil($word_count / 400));

// Validate data
if ($book_id <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid book_id']);
    exit;
}

if ($pages_count <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Pages count must be greater than 0']);
    exit;
}

try {
    // Kiểm tra xem sách có tồn tại không
    $check_stmt = $conn->prepare("SELECT id FROM books WHERE id = ?");
    $check_stmt->execute([$book_id]);
    
    if ($check_stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['error' => 'Book not found']);
        exit;
    }
    
    // Lấy số thứ tự tiếp theo
    $chapter_number = get_next_chapter_order($book_id, $conn);
    
    // Thêm chương mới - tính toán reading time (1 từ = 0.4 giây đọc)
    $reading_time_minutes = max(1, ceil($word_count * 0.4 / 60));
    
    $stmt = $conn->prepare("INSERT INTO book_chapters (book_id, title, content, word_count, reading_time_minutes, chapter_number, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())");
    
    if ($stmt->execute([$book_id, $title, $content, $word_count, $reading_time_minutes, $chapter_number])) {
        $chapter_id = $conn->lastInsertId();
        
        // Cập nhật thống kê sách
        $stats_updated = update_book_stats_after_chapter_change($book_id, $conn);
        
        if (!$stats_updated) {
            error_log("Warning: Failed to update book stats after adding chapter $chapter_id");
        }
        
        // Lấy thông tin chương vừa thêm
        $get_stmt = $conn->prepare("SELECT * FROM book_chapters WHERE id = ?");
        $get_stmt->execute([$chapter_id]);
        $chapter = $get_stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'message' => 'Chapter added successfully',
            'chapter' => $chapter,
            'stats_updated' => $stats_updated
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to add chapter']);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>