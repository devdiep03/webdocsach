<?php
/**
 * NEW ADMIN COMMENTS API - For admin to manage comments
 */

header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $method = $_SERVER['REQUEST_METHOD'];
    
    switch ($method) {
        case 'GET':
            // Get ALL comments for admin (pending, approved, rejected)
            $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
            $search = isset($_GET['search']) ? $_GET['search'] : '';
            $status = isset($_GET['status']) ? $_GET['status'] : 'all';
            $offset = ($page - 1) * $limit;
            
            $whereClause = "WHERE c.status != 'deleted'";
            $params = [];
            
            if (!empty($search)) {
                $whereClause .= " AND (c.comment_text LIKE ? OR u.username LIKE ? OR b.title LIKE ?)";
                $searchParam = "%$search%";
                $params = [$searchParam, $searchParam, $searchParam];
            }
            
            if ($status !== 'all') {
                $whereClause .= " AND c.status = ?";
                $params[] = $status;
            }
            
            // Count total comments
            $countStmt = $pdo->prepare("
                SELECT COUNT(*) 
                FROM comments c 
                LEFT JOIN users u ON c.user_id = u.id 
                LEFT JOIN books b ON c.book_id = b.id 
                $whereClause
            ");
            $countStmt->execute($params);
            $totalComments = $countStmt->fetchColumn();
            
            // Get comments list
            $stmt = $pdo->prepare("
                SELECT 
                    c.id, 
                    c.comment_text, 
                    c.status, 
                    c.created_at,
                    u.username, 
                    u.email,
                    b.title as book_title, 
                    b.id as book_id
                FROM comments c 
                LEFT JOIN users u ON c.user_id = u.id 
                LEFT JOIN books b ON c.book_id = b.id 
                $whereClause 
                ORDER BY 
                    CASE WHEN c.status = 'pending' THEN 1 ELSE 2 END,
                    c.created_at DESC 
                LIMIT ? OFFSET ?
            ");
            $params[] = $limit;
            $params[] = $offset;
            $stmt->execute($params);
            $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'comments' => $comments,
                    'pagination' => [
                        'current_page' => $page,
                        'total_pages' => ceil($totalComments / $limit),
                        'total_comments' => $totalComments,
                        'limit' => $limit
                    ]
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'PUT':
            // Approve/Reject comment
            $raw_input = file_get_contents('php://input');
            $input = json_decode($raw_input, true);
            $comment_id = $input['id'] ?? null;
            $new_status = $input['status'] ?? null; // 'approved' or 'rejected'
            
            // DEBUG: Log the request
            error_log("ADMIN APPROVE REQUEST: comment_id=$comment_id, new_status=$new_status");
            error_log("RAW INPUT: " . $raw_input);
            
            if (!$comment_id || !$new_status) {
                throw new Exception('Missing comment ID or status');
            }
            
            if (!in_array($new_status, ['approved', 'rejected'])) {
                throw new Exception('Invalid status. Must be approved or rejected');
            }
            
            // Get comment info before updating
            $stmt = $pdo->prepare("
                SELECT c.*, u.username, u.email, b.title as book_title
                FROM comments c
                JOIN users u ON c.user_id = u.id
                JOIN books b ON c.book_id = b.id
                WHERE c.id = ?
            ");
            $stmt->execute([$comment_id]);
            $comment = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$comment) {
                throw new Exception('Comment not found');
            }
            
            // Update comment status
            $stmt = $pdo->prepare("UPDATE comments SET status = ?, updated_at = NOW() WHERE id = ?");
            $result = $stmt->execute([$new_status, $comment_id]);
            $affected_rows = $stmt->rowCount();
            
            // DEBUG: Log the update result
            error_log("UPDATE RESULT: result=$result, affected_rows=$affected_rows");
            
            // Send notification to user
            $action_text = $new_status === 'approved' ? 'được duyệt' : 'bị từ chối';
            $message = $new_status === 'approved' 
                ? "Bình luận của bạn cho sách \"{$comment['book_title']}\" đã được duyệt và hiển thị công khai."
                : "Bình luận của bạn cho sách \"{$comment['book_title']}\" không được duyệt. Vui lòng kiểm tra nội dung.";
            
            $stmt = $pdo->prepare("
                INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read, created_at)
                VALUES (?, 'comment', ?, ?, 'system', ?, 0, NOW())
            ");
            $stmt->execute([
                $comment['user_id'],
                "Bình luận đã {$action_text}",
                $message,
                $comment_id
            ]);
            
            echo json_encode([
                'success' => true,
                'message' => "Đã {$action_text} bình luận thành công",
                'data' => [
                    'comment_id' => $comment_id,
                    'new_status' => $new_status
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Delete comment (set status to deleted)
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['id'])) {
                throw new Exception('Thiếu ID bình luận');
            }
            
            $stmt = $pdo->prepare("UPDATE comments SET status = 'deleted', updated_at = NOW() WHERE id = ?");
            $stmt->execute([$input['id']]);
            
            echo json_encode([
                'success' => true,
                'message' => 'Xóa bình luận thành công'
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            throw new Exception('Phương thức không được hỗ trợ');
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>