<?php
/**
 * AI Chat History API - Lấy lịch sử hội thoại
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin, X-Requested-With');
header('Access-Control-Allow-Credentials: true');

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

session_start();

require_once __DIR__ . '/../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $userId = $_SESSION['user_id'] ?? null;
    $method = $_SERVER['REQUEST_METHOD'];
    
    if ($method === 'GET') {
        // Get user's conversations list
        if ($userId) {
            $stmt = $pdo->prepare("
                SELECT 
                    c.id,
                    c.title,
                    c.total_messages,
                    c.last_message_at,
                    c.created_at,
                    (SELECT message_content FROM ai_messages 
                     WHERE conversation_id = c.id 
                     ORDER BY created_at DESC LIMIT 1) as last_message
                FROM ai_conversations c
                WHERE c.user_id = ? AND c.is_active = 1
                ORDER BY c.updated_at DESC
                LIMIT 20
            ");
            $stmt->execute([$userId]);
            $conversations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'conversations' => $conversations,
                'total' => count($conversations)
            ], JSON_UNESCAPED_UNICODE);
        } else {
            echo json_encode([
                'success' => false,
                'error' => 'User not logged in'
            ], JSON_UNESCAPED_UNICODE);
        }
        
    } elseif ($method === 'POST') {
        // Get specific conversation messages
        $input = json_decode(file_get_contents('php://input'), true);
        $conversationId = $input['conversation_id'] ?? null;
        
        if (!$conversationId) {
            throw new Exception('Conversation ID is required');
        }
        
        // Verify user owns this conversation (or allow if no user)
        if ($userId) {
            $stmt = $pdo->prepare("
                SELECT c.id FROM ai_conversations c 
                WHERE c.id = ? AND (c.user_id = ? OR c.user_id IS NULL)
            ");
            $stmt->execute([$conversationId, $userId]);
            if (!$stmt->fetch()) {
                throw new Exception('Conversation not found or access denied');
            }
        }
        
        // Get conversation messages
        $stmt = $pdo->prepare("
            SELECT 
                m.id,
                m.sender_type,
                m.message_content,
                m.message_tokens,
                m.response_time_ms,
                m.created_at
            FROM ai_messages m
            WHERE m.conversation_id = ?
            ORDER BY m.created_at ASC
        ");
        $stmt->execute([$conversationId]);
        $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get conversation info
        $stmt = $pdo->prepare("
            SELECT title, total_messages, created_at, last_message_at
            FROM ai_conversations 
            WHERE id = ?
        ");
        $stmt->execute([$conversationId]);
        $conversation = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'conversation' => $conversation,
            'messages' => $messages,
            'total_messages' => count($messages)
        ], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>