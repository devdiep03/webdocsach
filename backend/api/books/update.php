<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin, Authorization, Cache-Control, Pragma');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

require_once __DIR__ . '/../../config/database.php';

try {
    // Tạo kết nối database
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        error_log('Database connection failed in update-book.php');
        echo json_encode(['success' => false, 'message' => 'Không thể kết nối database']);
        exit();
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    // Debug: Log received data
    error_log('Update book received data: ' . json_encode($input));
    
    if (!$input) {
        echo json_encode(['success' => false, 'message' => 'Dữ liệu không hợp lệ']);
        exit();
    }

    $book_id = $input['book_id'] ?? null;
    $title = trim($input['title'] ?? '');
    $author = trim($input['author'] ?? '');
    $description = trim($input['description'] ?? '');
    $categories = trim($input['categories'] ?? '');
    $cover_image_url = trim($input['cover_image_url'] ?? '');
    $file_path = trim($input['file_path'] ?? '');
    $chapter_count = isset($input['chapter_count']) && $input['chapter_count'] !== '' ? (int)$input['chapter_count'] : null;
    $page_count = isset($input['page_count']) && $input['page_count'] !== '' ? (int)$input['page_count'] : null;
    // average_rating removed
    // total_views removed

    // Debug: Log extracted values
    error_log('Extracted values - book_id: ' . $book_id . ', title: ' . $title . ', file_path: ' . $file_path);

    if (!$book_id) {
        echo json_encode(['success' => false, 'message' => 'ID sách không hợp lệ']);
        exit();
    }

    if (empty($title) || empty($author)) {
        echo json_encode(['success' => false, 'message' => 'Tên sách và tác giả không được để trống']);
        exit();
    }

    // Kiểm tra sách có tồn tại không
    $checkSql = "SELECT id FROM books WHERE id = ?";
    $checkStmt = $pdo->prepare($checkSql);
    $checkStmt->execute([$book_id]);
    
    if (!$checkStmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Sách không tồn tại']);
        exit();
    }

    // The `books` table schema uses `total_pages` (not `page_count`) and does not have `chapter_count` or `ai_summary`.
    // Map incoming `page_count` => `total_pages` and do not try to update non-existent columns.
    $sql = "UPDATE books SET 
                title = ?, 
                author = ?, 
                description = ?, 
                categories = ?, 
                cover_image_url = ?, 
                total_pages = ?,
                updated_at = NOW()
            WHERE id = ?";

    $stmt = $pdo->prepare($sql);
    $result = $stmt->execute([
        $title,
        $author, 
        $description,
        $categories,
        $cover_image_url,
        $page_count,
        $book_id
    ]);

    if ($result && $stmt->rowCount() > 0) {
        echo json_encode(['success' => true, 'message' => 'Cập nhật sách thành công']);
    } else if ($result && $stmt->rowCount() === 0) {
        echo json_encode(['success' => true, 'message' => 'Không có thay đổi nào']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Không thể cập nhật sách']);
    }

} catch (PDOException $e) {
    error_log('PDO Error in update-book.php: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Lỗi database: ' . $e->getMessage()]);
} catch (Exception $e) {
    error_log('General Error in update-book.php: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Lỗi server: ' . $e->getMessage()]);
}
?>