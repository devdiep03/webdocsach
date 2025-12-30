<?php
/**
 * Comment Moderation API
 * Web Đọc Sách - Backend
 */

require_once '../config/database.php';

header('Content-Type: application/json; charset=utf-8');

// Setup CORS
if (isset($_SERVER['HTTP_ORIGIN'])) {
    header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
    header('Access-Control-Allow-Credentials: true');
}

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD']))
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']))
        header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");
    exit(0);
}

// Kết nối database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed']);
    exit;
}

$action = $_POST['action'] ?? $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'submit_comment':
            submitComment($db);
            break;
            
        case 'get_pending_comments':
            getPendingComments($db);
            break;
            
        case 'moderate_comment':
            moderateComment($db);
            break;
            
        case 'get_user_comments':
            getUserComments($db);
            break;
            
        case 'get_approved_comments':
            getApprovedComments($db);
            break;
            
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

/**
 * Submit new comment (user)
 */
function submitComment($db) {
    $book_id = $_POST['book_id'] ?? null;
    $user_id = $_POST['user_id'] ?? null;
    $comment_text = $_POST['comment_text'] ?? '';
    $parent_comment_id = $_POST['parent_comment_id'] ?? null;
    
    // Validation
    if (empty($book_id) || empty($user_id) || empty($comment_text)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Missing required fields']);
        return;
    }
    
    // Check if user exists and is active
    $stmt = $db->prepare("SELECT id, username FROM users WHERE id = ? AND status = 'active'");
    $stmt->execute([$user_id]);
    if ($stmt->rowCount() === 0) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'User not found or inactive']);
        return;
    }
    
    // Check if book exists
    $stmt = $db->prepare("SELECT id, title FROM books WHERE id = ?");
    $stmt->execute([$book_id]);
    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Book not found']);
        return;
    }
    
    // Insert comment with pending status
    $stmt = $db->prepare("
        INSERT INTO comments (book_id, user_id, parent_comment_id, comment_text, status) 
        VALUES (?, ?, ?, ?, 'pending')
    ");
    
    if ($stmt->execute([$book_id, $user_id, $parent_comment_id, $comment_text])) {
        $comment_id = $db->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Bạn đã gửi bình luận thành công, vui lòng chờ admin duyệt.',
            'comment_id' => $comment_id
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to submit comment']);
    }
}

/**
 * Get pending comments for admin
 */
function getPendingComments($db) {
    $user_id = $_GET['user_id'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    // Check if user is admin
    if (!isAdmin($db, $user_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    $stmt = $db->prepare("
        SELECT 
            c.id,
            c.book_id,
            c.user_id,
            c.parent_comment_id,
            c.comment_text,
            c.status,
            c.created_at,
            u.username,
            u.full_name,
            b.title as book_title
        FROM comments c
        JOIN users u ON c.user_id = u.id
        JOIN books b ON c.book_id = b.id
        WHERE c.status = 'pending'
        ORDER BY c.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $stmt->execute([$limit, $offset]);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM comments WHERE status = 'pending'");
    $stmt->execute();
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    echo json_encode([
        'success' => true,
        'data' => [
            'comments' => $comments,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Moderate comment (approve/reject)
 */
function moderateComment($db) {
    $comment_id = $_POST['comment_id'] ?? null;
    $action = $_POST['moderate_action'] ?? ''; // 'approve' or 'reject'
    $moderator_id = $_POST['moderator_id'] ?? null;
    $reason = $_POST['reason'] ?? '';
    
    // Validation
    if (empty($comment_id) || empty($action) || empty($moderator_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Missing required fields']);
        return;
    }
    
    if (!in_array($action, ['approve', 'reject'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
        return;
    }
    
    // Check if moderator is admin
    if (!isAdmin($db, $moderator_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    // Get comment info
    $stmt = $db->prepare("
        SELECT c.*, u.username, b.title as book_title 
        FROM comments c
        JOIN users u ON c.user_id = u.id
        JOIN books b ON c.book_id = b.id
        WHERE c.id = ?
    ");
    $stmt->execute([$comment_id]);
    $comment = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$comment) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Comment not found']);
        return;
    }
    
    $db->beginTransaction();
    
    try {
        // Update comment status
        $new_status = $action === 'approve' ? 'approved' : 'rejected';
        $stmt = $db->prepare("UPDATE comments SET status = ? WHERE id = ?");
        $stmt->execute([$new_status, $comment_id]);
        
        // Log moderation action
        $stmt = $db->prepare("
            INSERT INTO moderation_logs (content_type, content_id, moderator_id, action, reason, old_status, new_status)
            VALUES ('comment', ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$comment_id, $moderator_id, $action, $reason, $comment['status'], $new_status]);
        
        // Send notification to user
        $message = $action === 'approve' 
            ? 'Bình luận của bạn đã được duyệt và hiển thị công khai.'
            : 'Bình luận của bạn không được duyệt. Vui lòng kiểm tra lại nội dung.';
        
        $stmt = $db->prepare("
            INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
            VALUES (?, 'comment', ?, ?, 'system', ?, 0)
        ");
        $stmt->execute([
            $comment['user_id'],
            $action === 'approve' ? 'Bình luận đã được duyệt' : 'Bình luận bị từ chối',
            $message,
            $comment_id
        ]);
        
        $db->commit();
        
        echo json_encode([
            'success' => true,
            'message' => $action === 'approve' ? 'Comment approved successfully' : 'Comment rejected successfully',
            'data' => [
                'comment_id' => $comment_id,
                'new_status' => $new_status,
                'action' => $action
            ]
        ]);
        
    } catch (Exception $e) {
        $db->rollBack();
        throw $e;
    }
}

/**
 * Get user's own comments with status
 */
function getUserComments($db) {
    $user_id = $_GET['user_id'] ?? null;
    $status_filter = $_GET['status'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    if (empty($user_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'User ID required']);
        return;
    }
    
    $where_clause = "WHERE c.user_id = ?";
    $params = [$user_id];
    
    if ($status_filter && in_array($status_filter, ['pending', 'approved', 'rejected'])) {
        $where_clause .= " AND c.status = ?";
        $params[] = $status_filter;
    }
    
    $stmt = $db->prepare("
        SELECT 
            c.id,
            c.book_id,
            c.comment_text,
            c.status,
            c.created_at,
            c.updated_at,
            b.title as book_title
        FROM comments c
        JOIN books b ON c.book_id = b.id
        $where_clause
        ORDER BY c.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $params[] = $limit;
    $params[] = $offset;
    $stmt->execute($params);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get status counts
    $stmt = $db->prepare("
        SELECT 
            status,
            COUNT(*) as count
        FROM comments 
        WHERE user_id = ?
        GROUP BY status
    ");
    $stmt->execute([$user_id]);
    $status_counts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => [
            'comments' => $comments,
            'status_counts' => $status_counts,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Get approved comments for public display
 */
function getApprovedComments($db) {
    $book_id = $_GET['book_id'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    if (empty($book_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Book ID required']);
        return;
    }
    
    $stmt = $db->prepare("
        SELECT 
            c.id,
            c.comment_text,
            c.created_at,
            c.parent_comment_id,
            u.username,
            u.full_name
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.book_id = ? AND c.status = 'approved'
        ORDER BY c.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $stmt->execute([$book_id, $limit, $offset]);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM comments WHERE book_id = ? AND status = 'approved'");
    $stmt->execute([$book_id]);
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    echo json_encode([
        'success' => true,
        'data' => [
            'comments' => $comments,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Check if user is admin
 */
function isAdmin($db, $user_id) {
    if (empty($user_id)) return false;
    
    $stmt = $db->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    return $user && $user['role'] === 'admin';
}

?>