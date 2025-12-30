<?php
/**
 * ChatHistoryLogger - Lưu chat history vào database
 */
class ChatHistoryLogger {
    private $conn;
    
    public function __construct($db = null) {
        if ($db) {
            $this->conn = $db;
        } else {
            require_once __DIR__ . '/../config/database.php';
            $database = new Database();
            $this->conn = $database->getConnection();
        }
    }
    
    /**
     * Lưu conversation và messages
     */
    public function saveChat($sessionId, $userId, $userMessage, $aiResponse, $processingTimeMs = 0) {
        try {
            // 1. Tìm hoặc tạo conversation
            $conversationId = $this->getOrCreateConversation($sessionId, $userId);
            
            // 2. Lưu user message
            $this->saveMessage($conversationId, 'user', $userMessage, $sessionId);
            
            // 3. Lưu AI response
            $this->saveMessage($conversationId, 'ai', $aiResponse, $sessionId, $processingTimeMs);
            
            // 4. Update conversation metadata
            $this->updateConversation($conversationId);
            
            return true;
        } catch (Exception $e) {
            error_log("ChatHistoryLogger Error: " . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Lấy hoặc tạo conversation
     */
    private function getOrCreateConversation($sessionId, $userId) {
        // Tìm conversation hiện tại
        $stmt = $this->conn->prepare("
            SELECT id FROM ai_conversations 
            WHERE session_id = ? AND user_id = ? AND is_active = 1
            ORDER BY created_at DESC LIMIT 1
        ");
        $stmt->execute([$sessionId, $userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result) {
            return $result['id'];
        }
        
        // Tạo conversation mới
        $stmt = $this->conn->prepare("
            INSERT INTO ai_conversations 
            (session_id, user_id, title, total_messages, total_queries, total_errors, is_active, created_at, updated_at) 
            VALUES (?, ?, ?, 0, 0, 0, 1, NOW(), NOW())
        ");
        $title = "Chat Session " . date('Y-m-d H:i:s');
        $stmt->execute([$sessionId, $userId, $title]);
        
        return $this->conn->lastInsertId();
    }
    
    /**
     * Lưu message
     */
    private function saveMessage($conversationId, $senderType, $messageContent, $sessionId, $responseTimeMs = 0) {
        $stmt = $this->conn->prepare("
            INSERT INTO ai_messages 
            (conversation_id, sender_type, message_content, response_time_ms, session_id, created_at) 
            VALUES (?, ?, ?, ?, ?, NOW())
        ");
        $stmt->execute([
            $conversationId, 
            $senderType, 
            $messageContent, 
            $responseTimeMs,
            $sessionId
        ]);
    }
    
    /**
     * Update conversation metadata
     */
    private function updateConversation($conversationId) {
        $stmt = $this->conn->prepare("
            UPDATE ai_conversations 
            SET 
                total_messages = (SELECT COUNT(*) FROM ai_messages WHERE conversation_id = ?),
                total_queries = (SELECT COUNT(*) FROM ai_messages WHERE conversation_id = ? AND sender_type = 'user'),
                last_message_at = NOW(),
                last_activity = NOW(),
                updated_at = NOW()
            WHERE id = ?
        ");
        $stmt->execute([$conversationId, $conversationId, $conversationId]);
    }
    
    /**
     * Lấy history của user
     */
    public function getUserHistory($userId, $limit = 50) {
        $stmt = $this->conn->prepare("
            SELECT 
                c.id as conversation_id,
                c.session_id,
                c.title,
                c.total_messages,
                c.created_at,
                c.updated_at,
                (SELECT message_content FROM ai_messages 
                 WHERE conversation_id = c.id 
                 ORDER BY created_at ASC LIMIT 1) as first_message
            FROM ai_conversations c
            WHERE c.user_id = ? AND c.is_active = 1
            ORDER BY c.updated_at DESC
            LIMIT ?
        ");
        $stmt->execute([$userId, $limit]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    /**
     * Lấy messages của conversation
     */
    public function getConversationMessages($conversationId) {
        $stmt = $this->conn->prepare("
            SELECT 
                id,
                sender_type,
                message_content,
                response_time_ms,
                created_at
            FROM ai_messages
            WHERE conversation_id = ?
            ORDER BY created_at ASC
        ");
        $stmt->execute([$conversationId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
?>