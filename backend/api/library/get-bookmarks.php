<?php
/**
 * Get all favorites của user
 */

mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception("Database connection failed");
    }

    // Lấy user_id từ query params
    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    
    if (!$user_id) {
        throw new Exception('User ID is required');
    }

    // Query: Lấy tất cả favorites của user
    $query = "
        SELECT 
            bm.id,
            bm.user_id,
            bm.book_id,
            bm.created_at,
            b.title as book_title,
            b.author as book_author,
            b.cover_image_url
        FROM favorites bm
        JOIN books b ON bm.book_id = b.id
        WHERE bm.user_id = :user_id
        ORDER BY bm.created_at DESC
    ";
    
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $stmt->execute();
    
    $favorites = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => $favorites,
        'count' => count($favorites)
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("Get Favorites Error: " . $e->getMessage());
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
