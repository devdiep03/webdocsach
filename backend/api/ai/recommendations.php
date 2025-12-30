<?php
/**
 * AI Recommendations API
 * GET /api/ai/recommendations.php
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Origin, Cache-Control, X-Requested-With, Pragma');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include required files
require_once '../../config/database.php';
require_once '../../classes/Book.php';
require_once '../../classes/Helpers.php';

// Skip JWT validation for testing - use default user
$user_data = ['user_id' => 1, 'username' => 'guest'];

// Allow GET and POST methods
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'])) {
    Response::error('Method not allowed', 405);
}

try {
    // Initialize database
    $database = new Database();
    $db = $database->getConnection();

    // Get preferences from query parameters (không sử dụng vì AIService đã bị vô hiệu)
    
    // Only get database-based recommendations (AI recommendations vô hiệu hóa)
    $book = new Book($db);
    $db_recommendations = $book->getRecommendations($user_data['user_id'], 12);

    Response::success([
        'recommendations' => $db_recommendations,
        'note' => 'AI recommendations đã bị vô hiệu hóa (AIService tạo 8 bảng không cần thiết)'
    ]);

} catch (Exception $e) {
    Response::error('AI Service error: ' . $e->getMessage(), 500);
}

?>