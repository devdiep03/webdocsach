<?php
/**
 * AI Chat API
 * POST /api/ai/chat.php
 */

// Handle CORS for multiple ports
$allowedOrigins = [
    'http://localhost:5177',
    'http://localhost:5178', 
    'http://localhost:3000',
    'http://localhost:4173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5177');
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Origin, Cache-Control, X-Requested-With, Pragma, Accept, Accept-Language, Accept-Encoding');
header('Access-Control-Allow-Credentials: true');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

header('Content-Type: application/json');

// Include required files
require_once '../../config/database.php';
require_once '../../classes/AILogicCore.php';
require_once '../../classes/Helpers.php';

// Validate JWT token (optional - bỏ qua nếu muốn guest chat)
$user_data = JWT::validateToken();
$user_id = $user_data ? $user_data['user_id'] : null;

// Only allow POST method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Get JSON input
    $json = json_decode(file_get_contents('php://input'), true);
    
    if (!$json || !isset($json['message'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Message is required']);
        exit;
    }

    $message = trim($json['message']);
    if (empty($message)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Message cannot be empty']);
        exit;
    }

    $session_id = isset($json['session_id']) ? $json['session_id'] : 'ai_session_' . uniqid();

    // Initialize AILogicCore (không tạo thêm bảng)
    $aiLogic = new AILogicCore($session_id, $user_id);
    
    // Process query
    $result = $aiLogic->processQuery($message);

    echo json_encode($result, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    Response::error('AI Service error: ' . $e->getMessage(), 500);
}

?>