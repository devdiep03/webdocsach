<?php
/**
 * Update Category API
 * PUT /api/categories/update.php
 */

header('Content-Type: application/json');
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: PUT, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Include required files
require_once '../../config/database.php';

// Allow PUT and POST methods
if (!in_array($_SERVER['REQUEST_METHOD'], ['PUT', 'POST'])) {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    if (empty($input['id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'ID danh mục là bắt buộc']);
        exit;
    }

    // Initialize database
    $database = new Database();
    $db = $database->getConnection();

    // Check if category exists
    $checkQuery = "SELECT * FROM categories WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $input['id']);
    $checkStmt->execute();
    $currentCategory = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$currentCategory) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Không tìm thấy danh mục']);
        exit;
    }

    // Check if name already exists for other categories (only if name is being updated)
    if (!empty($input['name']) && $input['name'] !== $currentCategory['name']) {
        $nameCheckQuery = "SELECT id FROM categories WHERE name = :name AND id != :id";
        $nameCheckStmt = $db->prepare($nameCheckQuery);
        $nameCheckStmt->bindParam(':name', $input['name']);
        $nameCheckStmt->bindParam(':id', $input['id']);
        $nameCheckStmt->execute();
        
        if ($nameCheckStmt->rowCount() > 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Tên danh mục đã tồn tại']);
            exit;
        }
    }

    // Update category with provided fields or keep existing values
    $query = "UPDATE categories SET 
              name = :name, 
              description = :description, 
              is_active = :is_active 
              WHERE id = :id";
    
    $stmt = $db->prepare($query);
    
    $id = $input['id'];
    $name = $input['name'] ?? $currentCategory['name'];
    $description = $input['description'] ?? $currentCategory['description'];
    $is_active = isset($input['is_active']) ? $input['is_active'] : $currentCategory['is_active'];
    
    $stmt->bindParam(':id', $id);
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':is_active', $is_active);
    
    if ($stmt->execute()) {
        // Get the updated category
        $getQuery = "SELECT * FROM categories WHERE id = :id";
        $getStmt = $db->prepare($getQuery);
        $getStmt->bindParam(':id', $input['id']);
        $getStmt->execute();
        $category = $getStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'message' => 'Cập nhật danh mục thành công',
            'data' => $category
        ], JSON_UNESCAPED_UNICODE);
    } else {
        throw new Exception('Không thể cập nhật danh mục');
    }

} catch (Exception $e) {
    error_log('Update Category API Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi hệ thống: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>