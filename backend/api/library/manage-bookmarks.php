<?php
/**
 * Library Bookmarks Management API
 * Manages bookmarks for specific books in user's library
 */

session_start();

// CORS headers for frontend access
mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../../config/database.php';

try {
    // Get database connection
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception("Database connection failed");
    }

    // Get parameters from URL or JSON input
    $userId = $_GET['user_id'] ?? null;
    $bookId = $_GET['book_id'] ?? null;
    
    // For POST/PUT/DELETE requests, also check JSON input
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        $input = json_decode(file_get_contents('php://input'), true);
        $userId = $userId ?? $input['user_id'] ?? null;
        $bookId = $bookId ?? $input['book_id'] ?? null;
    }
    
    if (!$userId || !$bookId) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Both user_id and book_id are required',
            'error' => 'Both user_id and book_id are required'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            // Get all bookmarks for specific user and book
            $stmt = $pdo->prepare("
                SELECT b.*, bm.created_at as bookmarked_at 
                FROM favorites bm 
                JOIN books b ON bm.book_id = b.id 
                WHERE bm.user_id = ? AND bm.book_id = ?
                ORDER BY bm.created_at DESC
            ");
            $stmt->execute([$userId, $bookId]);
            $bookmarks = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $bookmarks,
                'count' => count($bookmarks)
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'POST':
            // Create new bookmark
            $input = json_decode(file_get_contents('php://input'), true);
            
            // Check if already bookmarked
            $stmt = $pdo->prepare("SELECT id FROM favorites WHERE user_id = ? AND book_id = ?");
            $stmt->execute([$userId, $bookId]);
            if ($stmt->fetch()) {
                echo json_encode([
                    'success' => false,
                    'message' => 'Book already bookmarked'
                ], JSON_UNESCAPED_UNICODE);
                break;
            }

            // Add bookmark
            $stmt = $pdo->prepare("INSERT INTO favorites (user_id, book_id, created_at) VALUES (?, ?, NOW())");
            $stmt->execute([$userId, $bookId]);

            echo json_encode([
                'success' => true,
                'message' => 'Book bookmarked successfully'
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Remove bookmark
            $stmt = $pdo->prepare("DELETE FROM favorites WHERE user_id = ? AND book_id = ?");
            $result = $stmt->execute([$userId, $bookId]);

            if ($stmt->rowCount() > 0) {
                echo json_encode([
                    'success' => true,
                    'message' => 'Bookmark removed successfully'
                ], JSON_UNESCAPED_UNICODE);
            } else {
                echo json_encode([
                    'success' => false,
                    'message' => 'Bookmark not found'
                ], JSON_UNESCAPED_UNICODE);
            }
            break;
            
        default:
            throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    error_log("Library Bookmarks API Error: " . $e->getMessage());
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>