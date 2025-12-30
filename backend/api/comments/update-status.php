<?php
// Update comment status API (approve/reject comments)
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get input data
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }
    
    $comment_id = isset($input['comment_id']) ? (int)$input['comment_id'] : null;
    $status = isset($input['status']) ? $input['status'] : null;
    
    // Validate inputs
    if (!$comment_id) {
        throw new Exception('Comment ID is required');
    }
    
    $allowed_statuses = ['pending', 'approved', 'rejected'];
    if (!in_array($status, $allowed_statuses)) {
        throw new Exception('Invalid status. Allowed: pending, approved, rejected');
    }
    
    // Check if comment exists
    $checkStmt = $pdo->prepare("SELECT id, comment_text, status FROM comments WHERE id = ?");
    $checkStmt->execute([$comment_id]);
    $comment = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$comment) {
        throw new Exception('Comment not found');
    }
    
    // Update comment status
    $updateStmt = $pdo->prepare("
        UPDATE comments 
        SET status = ?, updated_at = NOW() 
        WHERE id = ?
    ");
    $updateStmt->execute([$status, $comment_id]);
    
    if ($updateStmt->rowCount() === 0) {
        throw new Exception('Failed to update comment status');
    }
    
    // Log the moderation action (optional - you can create a moderation_logs table later)
    $action_message = '';
    switch ($status) {
        case 'approved':
            $action_message = 'Bình luận đã được duyệt';
            break;
        case 'rejected':
            $action_message = 'Bình luận đã bị từ chối';
            break;
        case 'pending':
            $action_message = 'Bình luận đã được đặt về trạng thái chờ duyệt';
            break;
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => $action_message,
        'data' => [
            'comment_id' => $comment_id,
            'old_status' => $comment['status'],
            'new_status' => $status,
            'updated_at' => date('Y-m-d H:i:s')
        ]
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'debug_info' => [
            'file' => __FILE__,
            'line' => $e->getLine()
        ]
    ], JSON_UNESCAPED_UNICODE);
}
?>