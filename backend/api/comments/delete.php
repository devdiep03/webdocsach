<?php
// Delete comment API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle DELETE
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['comment_id'])) {
        throw new Exception('Missing comment ID');
    }
    
    $commentId = (int)$input['comment_id'];
    
    if ($commentId <= 0) {
        throw new Exception('Invalid comment ID');
    }
    
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // First check if comment exists and get details
    $checkStmt = $pdo->prepare("
        SELECT c.id, c.comment_text, c.created_at,
               u.username, b.title as book_title
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN books b ON c.book_id = b.id
        WHERE c.id = ?
    ");
    $checkStmt->execute([$commentId]);
    $comment = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$comment) {
        throw new Exception("Comment with ID $commentId not found");
    }
    
    // Delete the comment
    $deleteStmt = $pdo->prepare("DELETE FROM comments WHERE id = ?");
    $deleteStmt->execute([$commentId]);
    
    $rowsDeleted = $deleteStmt->rowCount();
    
    if ($rowsDeleted === 0) {
        throw new Exception("Failed to delete comment");
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => 'Comment deleted successfully',
        'deleted_comment' => [
            'id' => $comment['id'],
            'content' => substr($comment['comment_text'], 0, 50) . '...',
            'username' => $comment['username'],
            'book_title' => $comment['book_title'],
            'created_at' => $comment['created_at']
        ],
        'rows_deleted' => $rowsDeleted
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
