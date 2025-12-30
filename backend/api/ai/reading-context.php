<?php
/**
 * AI Reading Context API - Real-time context updates từ Reader
 * Enables AI to understand "đoạn này hay", "chỗ này khó hiểu" queries
 */

session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../classes/ContextMemory.php';

try {
    $userId = $_SESSION['user_id'] ?? null;
    $sessionId = $_SESSION['chat_session'] ?? 'session_' . uniqid();
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Update reading context
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input) {
            throw new Exception('Invalid JSON input');
        }
        
        // Extract context data
        $bookId = $input['book_id'] ?? null;
        $bookTitle = $input['book_title'] ?? null;
        $chapterNumber = $input['chapter_number'] ?? null;
        $chapterTitle = $input['chapter_title'] ?? null;
        $pageNumber = $input['page_number'] ?? null;
        $paragraphIndex = $input['paragraph_index'] ?? null;
        $sentenceIndex = $input['sentence_index'] ?? null;
        $selectedText = $input['selected_text'] ?? null;
        $scrollPercentage = $input['scroll_percentage'] ?? null;
        $currentContent = $input['current_content'] ?? null; // Current visible content
        $readingSpeed = $input['reading_speed'] ?? null; // Words per minute
        $timeSpent = $input['time_spent'] ?? null; // Seconds on current section
        $activityType = $input['activity_type'] ?? 'reading'; // reading, highlighting, noting
        
        if (!$bookId || !$bookTitle) {
            throw new Exception('book_id and book_title are required');
        }
        
        // Initialize context memory
        $contextMemory = new ContextMemory($sessionId);
        
        // Update detailed reading position
        $contextMemory->setReadingPosition(
            $bookTitle, 
            $pageNumber, 
            $chapterNumber, 
            $paragraphIndex, 
            $sentenceIndex
        );
        
        // Update current book context
        $contextMemory->setCurrentBook($bookTitle);
        
        // Store current reading context for AI queries
        $readingContext = [
            'book_id' => $bookId,
            'book_title' => $bookTitle,
            'chapter_number' => $chapterNumber,
            'chapter_title' => $chapterTitle,
            'page_number' => $pageNumber,
            'paragraph_index' => $paragraphIndex,
            'sentence_index' => $sentenceIndex,
            'selected_text' => $selectedText,
            'scroll_percentage' => $scrollPercentage,
            'current_content' => $currentContent,
            'reading_speed' => $readingSpeed,
            'time_spent' => $timeSpent,
            'activity_type' => $activityType,
            'timestamp' => time(),
            'user_id' => $userId
        ];
        
        // Save comprehensive reading context
        $contextMemory->addContext('current_reading_context', $readingContext);
        
        // Store selected text for contextual queries
        if ($selectedText) {
            $contextMemory->addContext('last_selected_text', [
                'text' => $selectedText,
                'location' => [
                    'book_id' => $bookId,
                    'chapter' => $chapterNumber,
                    'page' => $pageNumber,
                    'paragraph' => $paragraphIndex,
                    'sentence' => $sentenceIndex
                ],
                'timestamp' => time(),
                'context' => substr($currentContent, 0, 500) // Surrounding context
            ]);
        }
        
        // Store reading activity patterns for AI insights
        $contextMemory->addContext('reading_activity', [
            'activity_type' => $activityType,
            'reading_speed' => $readingSpeed,
            'time_spent' => $timeSpent,
            'engagement_level' => $this->calculateEngagementLevel($readingSpeed, $timeSpent, $activityType),
            'timestamp' => time()
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Reading context updated successfully',
            'session_id' => $sessionId,
            'context_features' => [
                'contextual_queries_enabled' => true,
                'ai_suggestions' => $this->generateContextualSuggestions($readingContext),
                'reading_insights' => $this->generateReadingInsights($readingContext)
            ]
        ], JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get current reading context
        $contextMemory = new ContextMemory($sessionId);
        $currentContext = $contextMemory->getContext('current_reading_context');
        
        echo json_encode([
            'success' => true,
            'context' => $currentContext,
            'session_id' => $sessionId
        ], JSON_UNESCAPED_UNICODE);
    }

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
}

/**
 * Calculate engagement level based on reading patterns
 */
function calculateEngagementLevel($readingSpeed, $timeSpent, $activityType) {
    $engagement = 'medium';
    
    if ($activityType === 'highlighting' || $activityType === 'noting') {
        $engagement = 'high';
    } elseif ($readingSpeed && $timeSpent) {
        if ($readingSpeed < 150 && $timeSpent > 30) { // Slow, careful reading
            $engagement = 'high';
        } elseif ($readingSpeed > 300 || $timeSpent < 10) { // Fast skimming
            $engagement = 'low';
        }
    }
    
    return $engagement;
}

/**
 * Generate contextual suggestions based on current reading context
 */
function generateContextualSuggestions($context) {
    $suggestions = [];
    
    // Basic contextual queries
    $suggestions[] = "Giải thích đoạn này";
    $suggestions[] = "Tóm tắt phần vừa đọc";
    
    // Content-specific suggestions
    if ($context['selected_text']) {
        $suggestions[] = "Ý nghĩa của đoạn được chọn";
        $suggestions[] = "Liên hệ với nội dung trước đó";
    }
    
    if ($context['activity_type'] === 'highlighting') {
        $suggestions[] = "Tại sao đoạn này quan trọng?";
        $suggestions[] = "Ghi chú cho highlight này";
    }
    
    // Reading progress suggestions
    if ($context['chapter_number']) {
        $suggestions[] = "Tóm tắt chương này";
        $suggestions[] = "Điểm chính của chương";
    }
    
    return $suggestions;
}

/**
 * Generate reading insights for user
 */
function generateReadingInsights($context) {
    $insights = [];
    
    if ($context['reading_speed'] && $context['time_spent']) {
        $wordsRead = ($context['reading_speed'] * $context['time_spent']) / 60;
        $insights[] = "Bạn đã đọc khoảng " . round($wordsRead) . " từ trong phần này";
        
        if ($context['reading_speed'] < 200) {
            $insights[] = "Bạn đang đọc khá chậm và cẩn thận";
        } elseif ($context['reading_speed'] > 300) {
            $insights[] = "Bạn đang đọc khá nhanh";
        }
    }
    
    return $insights;
}
?>