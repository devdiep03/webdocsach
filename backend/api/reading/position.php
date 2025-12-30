<?php
/**
 * Reading Position API - Cập nhật vị trí đọc của user
 * 
 * Endpoints:
 * POST: Update reading position
 * GET: Get current reading position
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

require_once __DIR__ . '/../classes/ReadingPositionTracker.php';
require_once __DIR__ . '/../classes/AILogicCore.php';

try {
    $userId = $_SESSION['user_id'] ?? null;
    $sessionId = $_SESSION['chat_session'] ?? 'session_' . uniqid();
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Update reading position
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['book_title']) || !isset($input['page'])) {
            throw new Exception('book_title and page are required');
        }
        
        $bookTitle = $input['book_title'];
        $page = intval($input['page']);
        $chapter = $input['chapter'] ?? null;
        
        // Update via AI Core to maintain context
        $aiCore = new AILogicCore($sessionId, $userId);
        $result = $aiCore->setReadingPosition($bookTitle, $page, $chapter);
        
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get current reading position
        if (!$userId) {
            throw new Exception('User must be logged in');
        }
        
        $bookTitle = $_GET['book_title'] ?? null;
        $tracker = new ReadingPositionTracker();
        
        if ($bookTitle) {
            // Get position for specific book
            $dbConnector = new DBConnector();
            $bookResult = $dbConnector->getBookByTitle($bookTitle);
            
            if ($bookResult['success'] && !empty($bookResult['data'])) {
                $bookId = $bookResult['data'][0]['id'];
                $result = $tracker->getCurrentPosition($userId, $bookId);
            } else {
                $result = [
                    'success' => false,
                    'message' => 'Book not found'
                ];
            }
        } else {
            // Get reading suggestions
            $result = $tracker->suggestContinueReading($userId);
        }
        
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } else {
        throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    error_log("Reading Position API Error: " . $e->getMessage());
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>