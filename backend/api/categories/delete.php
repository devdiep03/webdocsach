<?php
/**
 * Delete Category API
 * DELETE /api/categories/delete.php
 */

header('Content-Type: application/json');
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: DELETE, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Include required files
require_once '../../config/database.php';

// Allow DELETE and POST methods
if (!in_array($_SERVER['REQUEST_METHOD'], ['DELETE', 'POST'])) {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Get input (from query params or JSON body)
    $categoryId = null;
    
    if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
        $categoryId = $_GET['id'] ?? null;
    } else {
        $input = json_decode(file_get_contents('php://input'), true);
        $categoryId = $input['id'] ?? null;
    }
    
    // Validate required fields
    if (empty($categoryId)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'ID danh mục là bắt buộc']);
        exit;
    }

    // Initialize database
    $database = new Database();
    $db = $database->getConnection();

    // Check if category exists
    $checkQuery = "SELECT id, name FROM categories WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $categoryId);
    $checkStmt->execute();
    $category = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$category) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Không tìm thấy danh mục']);
        exit;
    }

    // Check if category is being used by any books via book_categories junction table
    $bookCheckQuery = "SELECT COUNT(*) as count FROM book_categories WHERE category_id = :id";
    $bookCheckStmt = $db->prepare($bookCheckQuery);
    $bookCheckStmt->bindParam(':id', $categoryId);
    $bookCheckStmt->execute();
    $bookCount = $bookCheckStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($bookCount['count'] > 0) {
        http_response_code(400);
        echo json_encode([
            'success' => false, 
            'message' => 'Không thể xóa danh mục này vì đang được sử dụng bởi ' . $bookCount['count'] . ' cuốn sách. Vui lòng xóa liên kết sách trước.'
        ]);
        exit;
    }

    // Delete category
    $deleteQuery = "DELETE FROM categories WHERE id = :id";
    $deleteStmt = $db->prepare($deleteQuery);
    $deleteStmt->bindParam(':id', $categoryId);
    
    if ($deleteStmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Xóa danh mục thành công'
        ], JSON_UNESCAPED_UNICODE);
    } else {
        throw new Exception('Không thể xóa danh mục');
    }

} catch (Exception $e) {
    error_log('Delete Category API Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi hệ thống: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>