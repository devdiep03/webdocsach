<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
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

if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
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
if (!isset($input['chapter_id']) || empty($input['chapter_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required field: chapter_id']);
    exit;
}

$chapter_id = intval($input['chapter_id']);

if ($chapter_id <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid chapter_id']);
    exit;
}

try {
    // Lấy thông tin chương và book_id trước khi xóa
    $get_stmt = $conn->prepare("SELECT book_id, title, chapter_number FROM book_chapters WHERE id = ?");
    $get_stmt->execute([$chapter_id]);
    
    if ($get_stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['error' => 'Chapter not found']);
        exit;
    }
    
    $chapter_info = $get_stmt->fetch(PDO::FETCH_ASSOC);
    $book_id = $chapter_info['book_id'];
    $chapter_title = $chapter_info['title'];
    $chapter_number = $chapter_info['chapter_number'];
    
    // Bắt đầu transaction
    $conn->beginTransaction();
    
    try {
        // Xóa chương
        $delete_stmt = $conn->prepare("DELETE FROM book_chapters WHERE id = ?");
        
        if (!$delete_stmt->execute([$chapter_id])) {
            throw new Exception('Failed to delete chapter');
        }
        
        // Sắp xếp lại thứ tự chương
        $reorder_success = reorder_chapters_after_delete($book_id, $conn);
        if (!$reorder_success) {
            throw new Exception('Failed to reorder chapters after delete');
        }
        
        // Cập nhật thống kê sách
        $stats_updated = update_book_stats_after_chapter_change($book_id, $conn);
        if (!$stats_updated) {
            // Không throw exception ở đây vì đây chỉ là warning
            error_log("Warning: Failed to update book stats after deleting chapter $chapter_id");
        }
        
        // Commit transaction
        $conn->commit();
        
        echo json_encode([
            'success' => true,
            'message' => "Chapter '$chapter_title' deleted successfully",
            'deleted_chapter' => [
                'id' => $chapter_id,
                'title' => $chapter_title,
                'chapter_number' => $chapter_number
            ],
            'reorder_success' => $reorder_success,
            'stats_updated' => $stats_updated
        ]);
        
    } catch (Exception $e) {
        // Rollback transaction
        $conn->rollBack();
        throw $e;
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>