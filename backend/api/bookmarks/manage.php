<?php
/**
 * Bookmarks API - Quản lý bookmarks của user
 * 
 * Endpoints:
 * POST: Create bookmark
 * GET: Get user bookmarks  
 * PUT: Update bookmark
 * DELETE: Delete bookmark
 */

session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../classes/BookmarkManager.php';
require_once __DIR__ . '/../classes/DBConnector.php';

try {
    $userId = $_SESSION['user_id'] ?? null;
    
    if (!$userId) {
        throw new Exception('User must be logged in');
    }
    
    $bookmarkManager = new BookmarkManager();
    $dbConnector = new DBConnector();
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Create bookmark
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['book_title']) || !isset($input['page'])) {
            throw new Exception('book_title and page are required');
        }
        
        // Get book ID
        $bookResult = $dbConnector->getBookByTitle($input['book_title']);
        if (!$bookResult['success'] || empty($bookResult['data'])) {
            throw new Exception('Book not found');
        }
        
        $bookId = $bookResult['data'][0]['id'];
        $page = intval($input['page']);
        $chapter = $input['chapter'] ?? null;
        $note = $input['note'] ?? null;
        $type = $input['type'] ?? 'bookmark';
        $paragraphText = $input['paragraph_text'] ?? null;
        
        $result = $bookmarkManager->createBookmark($userId, $bookId, $page, $chapter, $paragraphText, $note, $type);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get bookmarks
        $bookTitle = $_GET['book_title'] ?? null;
        $bookId = null;
        
        if ($bookTitle) {
            $bookResult = $dbConnector->getBookByTitle($bookTitle);
            if ($bookResult['success'] && !empty($bookResult['data'])) {
                $bookId = $bookResult['data'][0]['id'];
            }
        }
        
        $result = $bookmarkManager->getUserBookmarks($userId, $bookId);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Update bookmark
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['bookmark_id']) || !isset($input['note'])) {
            throw new Exception('bookmark_id and note are required');
        }
        
        $result = $bookmarkManager->updateBookmarkNote($userId, $input['bookmark_id'], $input['note']);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
        // Delete bookmark
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['bookmark_id'])) {
            throw new Exception('bookmark_id is required');
        }
        
        $result = $bookmarkManager->deleteBookmark($userId, $input['bookmark_id']);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        
    } else {
        throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    error_log("Bookmarks API Error: " . $e->getMessage());
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>