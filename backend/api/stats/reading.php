<?php
/**
 * Reading Stats API - Thống kê đọc của user
 * 
 * Endpoints:
 * GET: Get reading statistics and suggestions
 */

session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../classes/ReadingPositionTracker.php';
require_once __DIR__ . '/../classes/BookmarkManager.php';

try {
    $userId = $_SESSION['user_id'] ?? null;
    
    if (!$userId) {
        throw new Exception('User must be logged in');
    }
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $tracker = new ReadingPositionTracker();
        $bookmarkManager = new BookmarkManager();
        
        // Get reading stats
        $readingStats = $tracker->getReadingStats($userId);
        $bookmarkStats = $bookmarkManager->getBookmarkStats($userId);
        $suggestions = $tracker->suggestContinueReading($userId);
        
        $response = [
            'success' => true,
            'data' => [
                'reading_stats' => $readingStats['data'] ?? [],
                'bookmark_stats' => $bookmarkStats['data'] ?? [],
                'suggestions' => $suggestions['data'] ?? []
            ],
            'message' => 'Thống kê đọc và gợi ý'
        ];
        
        // Add formatted summary
        $summary = [];
        if ($readingStats['success']) {
            $summary[] = $readingStats['message'];
        }
        if ($bookmarkStats['success']) {
            $summary[] = $bookmarkStats['message'];
        }
        if ($suggestions['success'] && !empty($suggestions['data'])) {
            $summary[] = "Gợi ý đọc tiếp: " . count($suggestions['data']) . " cuốn sách";
        }
        
        $response['summary'] = implode("\n", $summary);
        
        echo json_encode($response, JSON_UNESCAPED_UNICODE);
        
    } else {
        throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    error_log("Reading Stats API Error: " . $e->getMessage());
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>