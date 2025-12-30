<?php
/**
 * Enhanced AI Chat API - Main endpoint for AI queries
 * Web Đọc Sách AI - Backend
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Origin, Cache-Control, X-Requested-With, Pragma');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Start session for context memory
session_start();

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../classes/AILogicCore.php';
require_once __DIR__ . '/../../classes/ChatHistoryLogger.php';

try {
    // Get request data
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }
    
    // Validate required fields
    if (empty($input['message'])) {
        throw new Exception('Message is required');
    }
    
    // Extract parameters
    $message = trim($input['message']);
    $user_id = $input['user_id'] ?? null;
    $session_id = $input['session_id'] ?? 'ai_session_' . uniqid();
    $book_id = $input['book_id'] ?? null;
    $action = $input['action'] ?? 'query';
    
    // Initialize AILogicCore (không tạo bảng)
    $aiLogic = new AILogicCore($session_id, $user_id);
    
    // Handle different actions
    switch ($action) {
        case 'query':
            // Main AI query processing
            $result = $aiLogic->processQuery($message);
            break;
            
        case 'confirm':
        case 'feedback':
        case 'explanation':
        case 'index_book':
            // Các action này không còn được hỗ trợ với AILogicCore
            throw new Exception('Action không được hỗ trợ: ' . $action);
            
        default:
            throw new Exception('Unknown action: ' . $action);
    }
    
    // Lưu chat history vào database
    if ($result['success'] && isset($result['response'])) {
        try {
            $chatLogger = new ChatHistoryLogger();
            $processingTime = $result['processing_time_ms'] ?? 0;
            $chatLogger->saveChat($session_id, $user_id, $message, $result['response'], $processingTime);
        } catch (Exception $logError) {
            error_log("❌ Chat history logging failed: " . $logError->getMessage());
        }
    }
    
    // Return successful response
    error_log("🎯 FINAL RESPONSE: " . json_encode($result));
    echo json_encode([
        'success' => true,
        'data' => $result,
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    // Return error response
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
}
?>