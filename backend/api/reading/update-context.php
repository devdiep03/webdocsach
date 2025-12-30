<?php
/**
 * Update Reading Context API - Enhanced cho AI awareness
 * Nhận detailed reading position từ Reader component
 */

session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../classes/ContextMemory.php';
require_once __DIR__ . '/../classes/ReadingPositionTracker.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only POST method allowed');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }

    // Validate required fields
    $userId = $_SESSION['user_id'] ?? $input['user_id'] ?? null;
    $sessionId = $_SESSION['chat_session'] ?? $input['session_id'] ?? 'session_' . uniqid();
    
    $bookTitle = $input['book_title'] ?? null;
    $bookId = $input['book_id'] ?? null;
    $chapter = $input['chapter'] ?? null;
    $page = $input['page'] ?? null;
    $paragraph = $input['paragraph'] ?? null; // New
    $sentence = $input['sentence'] ?? null;   // New
    $selectedText = $input['selected_text'] ?? null; // New - for "đoạn này hay"
    $scrollPosition = $input['scroll_position'] ?? null; // New - for precise location

    if (!$bookTitle || (!$page && !$chapter)) {
        throw new Exception('book_title and (page or chapter) are required');
    }

    // Initialize Context Memory
    $contextMemory = new ContextMemory($sessionId);
    
    // Update detailed reading position
    $contextMemory->setReadingPosition($bookTitle, $page, $chapter, $paragraph, $sentence);
    
    // Update current book context
    $contextMemory->setCurrentBook($bookTitle);
    
    // Save selected text if provided (for contextual queries)
    if ($selectedText) {
        $contextMemory->addContext('last_selected_text', [
            'text' => $selectedText,
            'location' => [
                'chapter' => $chapter,
                'page' => $page,
                'paragraph' => $paragraph,
                'sentence' => $sentence
            ],
            'timestamp' => time()
        ]);
    }
    
    // Save scroll position for precise location tracking
    if ($scrollPosition !== null) {
        $contextMemory->addContext('scroll_position', [
            'position' => $scrollPosition,
            'chapter' => $chapter,
            'timestamp' => time()
        ]);
    }
    
    // Also update database reading position if user is logged in
    $dbUpdateResult = null;
    if ($userId && $bookId) {
        try {
            $tracker = new ReadingPositionTracker();
            $dbUpdateResult = $tracker->updatePosition($userId, $bookId, $page, $chapter, $sessionId);
        } catch (Exception $e) {
            error_log("Database update failed: " . $e->getMessage());
            // Continue without failing the whole request
        }
    }
    
    // Prepare response
    $response = [
        'success' => true,
        'message' => 'Reading context updated successfully',
        'data' => [
            'session_id' => $sessionId,
            'current_location' => $contextMemory->getCurrentReadingLocation(),
            'book_context' => $contextMemory->getCurrentBook(),
            'db_update' => $dbUpdateResult
        ]
    ];
    
    // Add contextual suggestions if this looks like a significant reading moment
    if ($selectedText || $paragraph) {
        $response['data']['ai_suggestions'] = [
            'can_ask_about' => [
                "Giải thích đoạn này",
                "Tóm tắt phần vừa đọc", 
                "Ý nghĩa của đoạn văn này",
                "Liên hệ với nội dung trước đó"
            ],
            'contextual_queries_enabled' => true
        ];
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
}
?>