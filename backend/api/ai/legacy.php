<?php
/**
 * AI Legacy Compatibility API - Wrapper for existing endpoints
 * Web Đọc Sách AI - Backend
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../classes/AILogicCore.php';

try {
    // Legacy API không được hỗ trợ với AILogicCore
    // AIService đã deprecated vì tạo 8 bảng không cần thiết
    throw new Exception('Legacy API đã bị vô hiệu hóa. Vui lòng sử dụng chat-enhanced.php hoặc chat.php');
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
    
    // Handle different legacy actions
    switch ($action) {
        case 'chat':
            // Legacy chat method
            $message = $input['message'] ?? '';
            $book_id = $input['book_id'] ?? null;
            $context_data = $input['context_data'] ?? null;
            
            if (empty($message)) {
                throw new Exception('Message is required');
            }
            
            $result = $ai_service->chatWithAI($user_id, $message, $book_id, $context_data);
            break;
            
        case 'recommendations':
            // Legacy book recommendations
            $preferences = $input['preferences'] ?? [];
            
            $response = $ai_service->getBookRecommendations($user_id, $preferences);
            $result = [
                'recommendations' => $response
            ];
            break;
            
        case 'summarize':
            // Legacy summarize content
            $book_id = $input['book_id'] ?? null;
            $section = $input['section'] ?? 'whole';
            $page_range = $input['page_range'] ?? null;
            
            if (!$book_id) {
                throw new Exception('Book ID is required for summarization');
            }
            
            $summary = $ai_service->summarizeContent($book_id, $section, $page_range);
            $result = [
                'summary' => $summary
            ];
            break;
            
        case 'quiz':
            // Legacy generate quiz
            $book_id = $input['book_id'] ?? null;
            $difficulty = $input['difficulty'] ?? 'medium';
            $num_questions = $input['num_questions'] ?? 5;
            
            if (!$book_id) {
                throw new Exception('Book ID is required for quiz generation');
            }
            
            $quiz = $ai_service->generateQuiz($book_id, $difficulty, $num_questions);
            $result = [
                'quiz' => $quiz
            ];
            break;
            
        default:
            throw new Exception('Unknown action: ' . $action);
    }
    
    // Return successful response in legacy format
    echo json_encode([
        'success' => true,
        'data' => $result,
        'timestamp' => time()
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    // Return error response in legacy format
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'timestamp' => time()
    ], JSON_UNESCAPED_UNICODE);
}

?>