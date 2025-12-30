<?php
/**
 * AI Chat API - TRIỆT ĐỂ với kiến trúc hoàn chỉnh
 * 
 * Kiến trúc:
 * 1. QueryRouter - Phân loại câu hỏi
 * 2. DBConnector - Truy vấn CSDL thật
 * 3. ContextMemory - Lưu ngữ cảnh hội thoại
 * 4. AILogicCore - Logic core triệt để
 */

// Set session cookie parameters BEFORE starting session
ini_set('session.cookie_samesite', 'None');
ini_set('session.cookie_secure', false); // Set to true if using HTTPS
ini_set('session.cookie_httponly', true);
ini_set('session.use_cookies', 1);
ini_set('session.use_only_cookies', 1);
ini_set('session.cookie_lifetime', 0);

session_start();

// Debug session info
error_log("Session started: " . session_id());
error_log("Session data before: " . json_encode($_SESSION));

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin, X-Requested-With, Cache-Control, Pragma');
header('Access-Control-Allow-Credentials: true');

// FORCE CACHE BUSTING - TRIỆT ĐỂ không cache
header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');
header('Last-Modified: ' . gmdate('D, d M Y H:i:s') . ' GMT');

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../classes/AILogicCore.php';

// AI Chat Database Helper Functions
class AIChatDB {
    private $pdo;
    
    public function __construct() {
        $database = new Database();
        $this->pdo = $database->getConnection();
    }
    
    // Get or create conversation for user/session
    public function getOrCreateConversation($userId, $sessionId, $bookId = null) {
        // Try to find existing active conversation for this session
        $stmt = $this->pdo->prepare("
            SELECT id FROM ai_conversations 
            WHERE (user_id = ? OR (user_id IS NULL AND title LIKE ?)) 
            AND is_active = 1 
            ORDER BY updated_at DESC LIMIT 1
        ");
        $stmt->execute([$userId, "%session_$sessionId%"]);
        $conversation = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($conversation) {
            return $conversation['id'];
        }
        
        // Create new conversation
        $title = $userId ? "Hội thoại AI" : "Chat session $sessionId";
        $stmt = $this->pdo->prepare("
            INSERT INTO ai_conversations (user_id, book_id, title, total_messages, is_active, created_at, updated_at) 
            VALUES (?, ?, ?, 0, 1, NOW(), NOW())
        ");
        $stmt->execute([$userId, $bookId, $title]);
        
        return $this->pdo->lastInsertId();
    }
    
    // Save message to database
    public function saveMessage($conversationId, $senderType, $messageContent, $messageTokens = 0, $responseTimeMs = null) {
        $stmt = $this->pdo->prepare("
            INSERT INTO ai_messages (conversation_id, sender_type, message_content, message_tokens, response_time_ms, created_at) 
            VALUES (?, ?, ?, ?, ?, NOW())
        ");
        $stmt->execute([$conversationId, $senderType, $messageContent, $messageTokens, $responseTimeMs]);
        
        // Update conversation stats
        $this->updateConversationStats($conversationId);
        
        return $this->pdo->lastInsertId();
    }
    
    // Update conversation statistics
    private function updateConversationStats($conversationId) {
        $stmt = $this->pdo->prepare("
            UPDATE ai_conversations 
            SET total_messages = (
                SELECT COUNT(*) FROM ai_messages WHERE conversation_id = ?
            ),
            last_message_at = NOW(),
            updated_at = NOW()
            WHERE id = ?
        ");
        $stmt->execute([$conversationId, $conversationId]);
    }
    
    // Get recent conversation history
    public function getConversationHistory($conversationId, $limit = 10) {
        $stmt = $this->pdo->prepare("
            SELECT sender_type, message_content, created_at 
            FROM ai_messages 
            WHERE conversation_id = ? 
            ORDER BY created_at DESC 
            LIMIT ?
        ");
        $stmt->execute([$conversationId, $limit]);
        
        return array_reverse($stmt->fetchAll(PDO::FETCH_ASSOC));
    }
    
    // Get user's recent conversations
    public function getUserConversations($userId, $limit = 5) {
        $stmt = $this->pdo->prepare("
            SELECT id, title, total_messages, last_message_at, created_at
            FROM ai_conversations 
            WHERE user_id = ? AND is_active = 1
            ORDER BY updated_at DESC 
            LIMIT ?
        ");
        $stmt->execute([$userId, $limit]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}

try {
    // Clear any previous output buffers and suppress warnings
    while (ob_get_level()) {
        ob_end_clean();
    }
    ob_start();
    
    // Suppress PHP warnings that might interfere with JSON output
    error_reporting(E_ERROR | E_PARSE);
    
    // Get input
    $input = file_get_contents('php://input');
    if ($input === false) {
        throw new Exception("Failed to read input");
    }
    
    // Clean UTF-8 encoding
    $input = mb_convert_encoding($input, 'UTF-8', 'UTF-8');
    
    $data = json_decode($input, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception("Invalid JSON: " . json_last_error_msg());
    }
    
    if (!isset($data['message']) || empty(trim($data['message']))) {
        throw new Exception("Message is required");
    }
    
    $userMessage = trim($data['message']);
    
    // Get session info - prefer explicit session_id from request
    $sessionId = $data['session_id'] ?? ($_SESSION['chat_session'] ?? 'session_' . uniqid() . '_' . time());
    
    // Store session for next request
    $_SESSION['chat_session'] = $sessionId;
    
    // User ID is optional for AI chat - can work without login
    $userId = $_SESSION['user_id'] ?? null; 
    
    // Handle special debug commands
    if ($userMessage === '__GET_CONTEXT__') {
        $aiCore = new AILogicCore($sessionId, $userId);
        $context = $aiCore->getCurrentEntities();
        echo json_encode([
            'success' => true,
            'response' => 'Context information retrieved',
            'source' => 'debug_context',
            'data' => $context,
            'session_id' => $sessionId,
            'timestamp' => time()
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    
    if ($userMessage === '__SHOW_CONTEXT__') {
        $aiCore = new AILogicCore($sessionId, $userId);
        $context = $aiCore->getCurrentEntities();
        
        $contextMessage = "🔍 **Ngữ cảnh hiện tại:**\n\n";
        $contextMessage .= "📚 **Sách hiện tại:** " . ($context['current_book'] ?? 'Chưa có') . "\n";
        $contextMessage .= "✍️ **Tác giả hiện tại:** " . ($context['current_author'] ?? 'Chưa có') . "\n";
        
        if ($context['reading_position']) {
            $pos = $context['reading_position'];
            $contextMessage .= "📖 **Vị trí đọc:** Trang {$pos['page']} - {$pos['book']}\n";
        }
        
        if (!empty($context['recent_conversations'])) {
            $contextMessage .= "\n💬 **Hội thoại gần đây:**\n";
            foreach (array_slice($context['recent_conversations'], -3) as $conv) {
                $contextMessage .= "• " . substr($conv['message'], 0, 50) . "...\n";
            }
        }
        
        echo json_encode([
            'success' => true,
            'response' => $contextMessage,
            'source' => 'context_display',
            'data' => $context,
            'session_id' => $sessionId,
            'timestamp' => time()
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    
    // Initialize AI Chat Database
    $aiChatDB = new AIChatDB();
    
    // Get or create conversation
    $bookId = $data['book_id'] ?? null; // Optional book context
    $conversationId = $aiChatDB->getOrCreateConversation($userId, $sessionId, $bookId);
    
    // Save user message to database
    $startTime = microtime(true);
    $userMessageId = $aiChatDB->saveMessage($conversationId, 'user', $userMessage, strlen($userMessage));
    
    // Debug log
    error_log("🔥 BACKEND - RECEIVED MESSAGE: " . $userMessage);
    error_log("🔥 BACKEND - CONVERSATION ID: " . $conversationId);
    error_log("🔥 BACKEND - USER MESSAGE ID: " . $userMessageId);
    
    // Get conversation history for context
    $conversationHistory = $aiChatDB->getConversationHistory($conversationId, 5);
    
    // Initialize AI Logic Core với session và conversation history
    $aiCore = new AILogicCore($sessionId, $userId);
    
    // Add conversation history to context
    if (!empty($conversationHistory)) {
        $contextMessages = [];
        foreach ($conversationHistory as $msg) {
            if ($msg['sender_type'] === 'user') {
                $contextMessages[] = ['role' => 'user', 'message' => $msg['message_content']];
            } else {
                $contextMessages[] = ['role' => 'ai', 'message' => $msg['message_content']];
            }
        }
        // You can pass this to AILogicCore if it supports conversation history
    }
    
    // Process query với kiến trúc triệt để
    $result = $aiCore->processQuery($userMessage);
    
    // Calculate response time
    $responseTimeMs = (microtime(true) - $startTime) * 1000;
    
    // Save AI response to database
    $aiMessageId = $aiChatDB->saveMessage(
        $conversationId, 
        'ai', 
        $result['response'], 
        strlen($result['response']), 
        round($responseTimeMs)
    );
    
    // Log successful response
    error_log("AI Response SUCCESS: " . substr($result['response'], 0, 100) . "... - AI Message ID: " . $aiMessageId);
    
    // Return response with conversation info
    $result['session_id'] = $sessionId;
    $result['conversation_id'] = $conversationId;
    $result['message_id'] = $aiMessageId;
    $result['response_time_ms'] = round($responseTimeMs);
    $result['timestamp'] = time();
    
    // Clear output buffer and send clean JSON
    ob_clean();
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_IGNORE);
    exit;
    
} catch (Exception $e) {
    error_log("AI Chat TRIỆT ĐỂ Error: " . $e->getMessage());
    
    // Handle UTF-16 surrogate errors specifically
    if (strpos($e->getMessage(), 'UTF-16 surrogate') !== false || 
        strpos($e->getMessage(), 'JSON') !== false) {
        
        $errorResponse = [
            'success' => false,
            'response' => 'Xin lỗi, có lỗi xử lý dữ liệu. Vui lòng thử lại với câu hỏi khác.',
            'source' => 'encoding_error',
            'timestamp' => time()
        ];
    } else {
        $errorResponse = [
            'success' => false,
            'response' => 'Đã xảy ra lỗi khi xử lý câu hỏi của bạn. Vui lòng thử lại.',
            'source' => 'system_error',
            'error' => $e->getMessage(),
            'timestamp' => time()
        ];
    }
    
    // Clear output buffer and send clean JSON
    ob_clean();
    echo json_encode($errorResponse, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_IGNORE);
    exit;
}
?>