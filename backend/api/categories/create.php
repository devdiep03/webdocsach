<?php
/**
 * Create Category API
 * POST /api/categories/create.php
 */

header('Content-Type: application/json');
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Include required files
require_once '../../config/database.php';

// Only allow POST method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    if (empty($input['name'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Tên danh mục là bắt buộc']);
        exit;
    }

    // Initialize database
    $database = new Database();
    $db = $database->getConnection();

    // Check if category name already exists
    $checkQuery = "SELECT id FROM categories WHERE name = :name";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':name', $input['name']);
    $checkStmt->execute();
    
    if ($checkStmt->rowCount() > 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Tên danh mục đã tồn tại']);
        exit;
    }

    // Insert new category (without image_url if column doesn't exist)
    $query = "INSERT INTO categories (name, description, is_active) 
              VALUES (:name, :description, :is_active)";
    
    $stmt = $db->prepare($query);
    
    $name = $input['name'];
    $description = $input['description'] ?? null;
    $is_active = $input['is_active'] ?? 1;
    
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':is_active', $is_active);
    
    if ($stmt->execute()) {
        $categoryId = $db->lastInsertId();
        
        // Get the created category
        $getQuery = "SELECT * FROM categories WHERE id = :id";
        $getStmt = $db->prepare($getQuery);
        $getStmt->bindParam(':id', $categoryId);
        $getStmt->execute();
        $category = $getStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'message' => 'Tạo danh mục thành công',
            'data' => $category
        ], JSON_UNESCAPED_UNICODE);
    } else {
        throw new Exception('Không thể tạo danh mục');
    }

} catch (Exception $e) {
    error_log('Create Category API Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi hệ thống: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>