<?php
/**
 * Admin Moderation Dashboard API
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
        case 'get_moderation_stats':
            getModerationStats($db);
            break;
            
        case 'get_moderation_queue':
            getModerationQueue($db);
            break;
            
        case 'get_moderation_history':
            getModerationHistory($db);
            break;
            
        case 'bulk_moderate':
            bulkModerate($db);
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
 * Get moderation statistics for admin dashboard
 */
function getModerationStats($db) {
    $user_id = $_GET['user_id'] ?? null;
    
    // Check if user is admin
    if (!isAdmin($db, $user_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    // Get comment stats
    $stmt = $db->prepare("
        SELECT 
            status,
            COUNT(*) as count
        FROM comments 
        GROUP BY status
    ");
    $stmt->execute();
    $comment_stats = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get review stats
    $stmt = $db->prepare("
        SELECT 
            status,
            COUNT(*) as count
        FROM reviews 
        GROUP BY status
    ");
    $stmt->execute();
    $review_stats = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get pending counts
    $stmt = $db->prepare("
        SELECT 
            (SELECT COUNT(*) FROM comments WHERE status = 'pending') as pending_comments,
            (SELECT COUNT(*) FROM reviews WHERE status = 'pending') as pending_reviews
    ");
    $stmt->execute();
    $pending_counts = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Get daily moderation activity (last 7 days)
    $stmt = $db->prepare("
        SELECT 
            DATE(created_at) as date,
            content_type,
            action,
            COUNT(*) as count
        FROM moderation_logs 
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY DATE(created_at), content_type, action
        ORDER BY date DESC
    ");
    $stmt->execute();
    $daily_activity = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => [
            'comment_stats' => $comment_stats,
            'review_stats' => $review_stats,
            'pending_counts' => $pending_counts,
            'daily_activity' => $daily_activity
        ]
    ]);
}

/**
 * Get combined moderation queue (comments + reviews)
 */
function getModerationQueue($db) {
    $user_id = $_GET['user_id'] ?? null;
    $content_type = $_GET['content_type'] ?? 'all'; // 'all', 'comment', 'review'
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    // Check if user is admin
    if (!isAdmin($db, $user_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    $where_clause = "WHERE status = 'pending'";
    $params = [];
    
    if ($content_type !== 'all') {
        $where_clause .= " AND content_type = ?";
        $params[] = $content_type;
    }
    
    $stmt = $db->prepare("
        SELECT * FROM moderation_queue 
        $where_clause
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $params[] = $limit;
    $params[] = $offset;
    $stmt->execute($params);
    $queue = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $count_params = array_slice($params, 0, -2); // Remove limit and offset
    $stmt = $db->prepare("
        SELECT COUNT(*) as total FROM moderation_queue 
        $where_clause
    ");
    $stmt->execute($count_params);
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    echo json_encode([
        'success' => true,
        'data' => [
            'queue' => $queue,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Get moderation history
 */
function getModerationHistory($db) {
    $user_id = $_GET['user_id'] ?? null;
    $moderator_id = $_GET['moderator_id'] ?? null;
    $content_type = $_GET['content_type'] ?? null;
    $action = $_GET['action_filter'] ?? null;
    $limit = intval($_GET['limit'] ?? 50);
    $offset = intval($_GET['offset'] ?? 0);
    
    // Check if user is admin
    if (!isAdmin($db, $user_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    $where_conditions = [];
    $params = [];
    
    if ($moderator_id) {
        $where_conditions[] = "ml.moderator_id = ?";
        $params[] = $moderator_id;
    }
    
    if ($content_type && in_array($content_type, ['comment', 'review'])) {
        $where_conditions[] = "ml.content_type = ?";
        $params[] = $content_type;
    }
    
    if ($action && in_array($action, ['approve', 'reject'])) {
        $where_conditions[] = "ml.action = ?";
        $params[] = $action;
    }
    
    $where_clause = !empty($where_conditions) ? 'WHERE ' . implode(' AND ', $where_conditions) : '';
    
    $stmt = $db->prepare("
        SELECT 
            ml.*,
            u.username as moderator_name,
            CASE 
                WHEN ml.content_type = 'comment' THEN 
                    (SELECT CONCAT(u2.username, ' - ', b.title) 
                     FROM comments c 
                     JOIN users u2 ON c.user_id = u2.id 
                     JOIN books b ON c.book_id = b.id 
                     WHERE c.id = ml.content_id)
                WHEN ml.content_type = 'review' THEN 
                    (SELECT CONCAT(u2.username, ' - ', b.title) 
                     FROM reviews r 
                     JOIN users u2 ON r.user_id = u2.id 
                     JOIN books b ON r.book_id = b.id 
                     WHERE r.id = ml.content_id)
            END as content_info
        FROM moderation_logs ml
        JOIN users u ON ml.moderator_id = u.id
        $where_clause
        ORDER BY ml.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $params[] = $limit;
    $params[] = $offset;
    $stmt->execute($params);
    $history = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => [
            'history' => $history,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Bulk moderate multiple items
 */
function bulkModerate($db) {
    $items = $_POST['items'] ?? []; // [{type: 'comment', id: 1}, {type: 'review', id: 2}]
    $action = $_POST['action'] ?? ''; // 'approve' or 'reject'
    $moderator_id = $_POST['moderator_id'] ?? null;
    $reason = $_POST['reason'] ?? '';
    
    // Validation
    if (empty($items) || empty($action) || empty($moderator_id)) {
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
    
    $db->beginTransaction();
    
    try {
        $results = [];
        $new_status = $action === 'approve' ? 'approved' : 'rejected';
        
        foreach ($items as $item) {
            $type = $item['type'] ?? '';
            $id = $item['id'] ?? '';
            
            if (!in_array($type, ['comment', 'review']) || empty($id)) {
                continue;
            }
            
            $table = $type === 'comment' ? 'comments' : 'reviews';
            
            // Get current item info
            $stmt = $db->prepare("SELECT * FROM $table WHERE id = ?");
            $stmt->execute([$id]);
            $current_item = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$current_item) {
                continue;
            }
            
            // Update status
            $stmt = $db->prepare("UPDATE $table SET status = ? WHERE id = ?");
            $stmt->execute([$new_status, $id]);
            
            // Log moderation action
            $stmt = $db->prepare("
                INSERT INTO moderation_logs (content_type, content_id, moderator_id, action, reason, old_status, new_status)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$type, $id, $moderator_id, $action, $reason, $current_item['status'], $new_status]);
            
            // Send notification to user
            $message = $action === 'approve' 
                ? ($type === 'comment' ? 'Bình luận của bạn đã được duyệt và hiển thị công khai.' : 'Đánh giá của bạn đã được duyệt và hiển thị công khai.')
                : ($type === 'comment' ? 'Bình luận của bạn không được duyệt. Vui lòng kiểm tra lại nội dung.' : 'Đánh giá của bạn không được duyệt. Vui lòng kiểm tra lại nội dung.');
            
            $stmt = $db->prepare("
                INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
                VALUES (?, ?, ?, ?, 'system', ?, 0)
            ");
            $stmt->execute([
                $current_item['user_id'],
                $type,
                $action === 'approve' ? ucfirst($type) . ' đã được duyệt' : ucfirst($type) . ' bị từ chối',
                $message,
                $id
            ]);
            
            $results[] = [
                'type' => $type,
                'id' => $id,
                'status' => 'success',
                'new_status' => $new_status
            ];
        }
        
        $db->commit();
        
        echo json_encode([
            'success' => true,
            'message' => 'Bulk moderation completed',
            'data' => [
                'processed_items' => count($results),
                'results' => $results
            ]
        ]);
        
    } catch (Exception $e) {
        $db->rollBack();
        throw $e;
    }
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