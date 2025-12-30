<?php
// Bulk update comment status API (approve/reject multiple comments)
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
    
    $comment_ids = isset($input['comment_ids']) ? $input['comment_ids'] : [];
    $status = isset($input['status']) ? $input['status'] : null;
    
    // Validate inputs
    if (empty($comment_ids) || !is_array($comment_ids)) {
        throw new Exception('Comment IDs array is required');
    }
    
    $allowed_statuses = ['pending', 'approved', 'rejected'];
    if (!in_array($status, $allowed_statuses)) {
        throw new Exception('Invalid status. Allowed: pending, approved, rejected');
    }
    
    // Validate all comment IDs are integers
    $comment_ids = array_map('intval', $comment_ids);
    $comment_ids = array_filter($comment_ids, function($id) { return $id > 0; });
    
    if (empty($comment_ids)) {
        throw new Exception('No valid comment IDs provided');
    }
    
    // Start transaction
    $pdo->beginTransaction();
    
    try {
        // Check which comments exist
        $placeholders = str_repeat('?,', count($comment_ids) - 1) . '?';
        $checkStmt = $pdo->prepare("
            SELECT id, comment_text, status 
            FROM comments 
            WHERE id IN ($placeholders)
        ");
        $checkStmt->execute($comment_ids);
        $existingComments = $checkStmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($existingComments)) {
            throw new Exception('No comments found with the provided IDs');
        }
        
        // Update all existing comments
        $updateStmt = $pdo->prepare("
            UPDATE comments 
            SET status = ?, updated_at = NOW() 
            WHERE id IN ($placeholders)
        ");
        
        $updateParams = array_merge([$status], $comment_ids);
        $updateStmt->execute($updateParams);
        
        $updatedCount = $updateStmt->rowCount();
        
        // Commit transaction
        $pdo->commit();
        
        // Prepare response message
        $action_message = '';
        switch ($status) {
            case 'approved':
                $action_message = "Đã duyệt $updatedCount bình luận";
                break;
            case 'rejected':
                $action_message = "Đã từ chối $updatedCount bình luận";
                break;
            case 'pending':
                $action_message = "Đã đặt $updatedCount bình luận về trạng thái chờ duyệt";
                break;
        }
        
        // Success response
        echo json_encode([
            'success' => true,
            'message' => $action_message,
            'data' => [
                'requested_ids' => $comment_ids,
                'updated_count' => $updatedCount,
                'found_count' => count($existingComments),
                'new_status' => $status,
                'updated_at' => date('Y-m-d H:i:s'),
                'updated_comments' => array_column($existingComments, 'id')
            ]
        ], JSON_UNESCAPED_UNICODE);
        
    } catch (Exception $e) {
        // Rollback transaction on error
        $pdo->rollBack();
        throw $e;
    }
    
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