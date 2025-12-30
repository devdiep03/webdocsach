<?php
/**
 * Categories API - GET ALL CATEGORIES FROM DATABASE
 * GET /api/categories/index.php
 */

header('Content-Type: application/json');
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Include required files
require_once '../../config/database.php';

// Only allow GET method
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Initialize database
    $database = new Database();
    $db = $database->getConnection();

    // Query all categories from categories table
    $query = "SELECT c.*, 
                     COUNT(DISTINCT bc.book_id) as book_count
              FROM categories c
              LEFT JOIN book_categories bc ON c.id = bc.category_id
              GROUP BY c.id
              ORDER BY c.created_at DESC";
    
    $stmt = $db->prepare($query);
    $stmt->execute();
    $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Format response
    $formattedCategories = [];
    foreach ($categories as $category) {
        $formattedCategories[] = [
            'id' => (int)$category['id'],
            'name' => $category['name'],
            'description' => $category['description'],
            'image_url' => $category['image_url'] ?? null,
            'is_active' => (int)$category['is_active'],
            'book_count' => (int)$category['book_count'],
            'created_at' => $category['created_at'],
            'created_at_formatted' => date('d/m/Y H:i', strtotime($category['created_at'])),
            'status_text' => $category['is_active'] == 1 ? 'Hoạt động' : 'Tạm dừng'
        ];
    }

    // Return response
    echo json_encode([
        'success' => true,
        'data' => $formattedCategories,
        'total' => count($formattedCategories),
        'message' => 'Categories retrieved successfully'
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log('Categories API Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Internal server error: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>