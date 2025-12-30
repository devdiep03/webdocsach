<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Cache-Control, Pragma, Expires");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../../config/database.php';

try {
    // Set UTF-8 encoding for proper Vietnamese characters
    header('Content-Type: application/json; charset=utf-8');
    
    // Debug log để kiểm tra
    error_log("NEW get-notifications.php accessed at " . date('Y-m-d H:i:s') . " - Version 3.0");
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Ensure UTF-8 connection
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("SET CHARACTER SET utf8mb4");
    
    // Get user info - For now using default but should get from auth
    // Get current user ID from request - check both GET and POST/PUT
    $current_user_id = null;
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $current_user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    } else if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // For PUT requests, get user_id from the JSON body
        $input = json_decode(file_get_contents('php://input'), true);
        $current_user_id = isset($input['user_id']) ? (int)$input['user_id'] : null;
        
        // Also check URL parameters as fallback
        if (!$current_user_id) {
            $current_user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
        }
    }
    
    if (!$current_user_id) {
        echo json_encode(['success' => false, 'message' => 'User ID is required']);
        exit;
    }
    
    // Get user role from database
    $user_query = $pdo->prepare("SELECT role FROM users WHERE id = ?");
    $user_query->execute([$current_user_id]);
    $user_data = $user_query->fetch(PDO::FETCH_ASSOC);
    $current_user_role = $user_data ? $user_data['role'] : 'user';
    
    // TODO: Get real user info from authentication
    // Example: $user_info = getCurrentUser(); $current_user_id = $user_info['id']; $current_user_role = $user_info['role'];
    
    // For testing, let's check if we want to test admin view
    if (isset($_GET['test_admin']) && $_GET['test_admin'] === 'true') {
        $current_user_role = 'admin';
        error_log("🔧 Testing admin view");
    }
    
    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Handle mark all as read (completed)
        $input = json_decode(file_get_contents('php://input'), true);
        $mark_all_read = $input['mark_all_read'] ?? false;
        
        if ($mark_all_read) {
            // Mark all notifications as read (đã đọc hết)
            if ($current_user_role === 'admin') {
                // Admin: mark all admin notifications as read
                $stmt = $pdo->prepare("UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE");
                $result = $stmt->execute([$current_user_id]);
                $affected_rows = $stmt->rowCount();
                error_log("🔄 Admin mark all read - Affected rows: $affected_rows");
            } else {
                // Regular user: mark only their notifications as read
                $stmt = $pdo->prepare("UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE");
                $result = $stmt->execute([$current_user_id]);
                $affected_rows = $stmt->rowCount();
                error_log("🔄 User mark all read - User ID: $current_user_id, Affected rows: $affected_rows");
            }
            
            if ($result) {
                echo json_encode([
                    'success' => true, 
                    'message' => "All notifications marked as read (updated: $affected_rows)",
                    'updated_count' => $affected_rows
                ], JSON_UNESCAPED_UNICODE);
            } else {
                echo json_encode([
                    'success' => false, 
                    'message' => 'Failed to update notifications'
                ], JSON_UNESCAPED_UNICODE);
            }
            exit();
        }
        
        // Handle individual notification mark as read
        if (isset($input['notification_id'])) {
            $notification_id = (int)$input['notification_id'];
            $stmt = $pdo->prepare("UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?");
            $stmt->execute([$notification_id, $current_user_id]);
            
            echo json_encode([
                'success' => true, 
                'message' => 'Notification marked as read'
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }
    }
    
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        throw new Exception('Chỉ chấp nhận GET hoặc PUT request');
    }

    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
    $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;

    // Build notifications query based on user role
    if ($current_user_role === 'admin') {
        // Admin sees only THEIR OWN notifications (like regular users)
        // Each admin has their own notification stream
        $query = "
            SELECT 
                n.id,
                n.type,
                n.title,
                n.message,
                n.related_type,
                n.related_id,
                n.is_read,
                n.created_at,
                u.username as author
            FROM notifications n
            LEFT JOIN users u ON n.user_id = u.id
            WHERE n.user_id = ?
            ORDER BY 
                CASE WHEN n.is_read = 0 THEN 0 ELSE 1 END,
                n.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $query_params = [$current_user_id, $limit, $offset];
        error_log("📊 Admin view: showing personal notifications for admin $current_user_id");
    } else {
        // Regular user sees only personal notifications
        // This includes: comments on their books, replies to their comments, system notifications specifically for them
        $query = "
            SELECT DISTINCT
                n.id,
                n.type,
                n.title,
                n.message,
                n.related_type,
                n.related_id,
                n.is_read,
                n.created_at,
                'System' as author
            FROM notifications n
            WHERE n.user_id = ? 
            AND (
                -- Personal system notifications
                n.type IN ('achievement', 'reading_reminder', 'system')
                OR 
                -- Comments on books the user has interacted with
                (n.type = 'comment' AND n.related_type = 'comment' AND 
                 n.related_id IN (
                     SELECT c.book_id FROM comments c 
                     JOIN personal_library pl ON c.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                -- Reviews on books the user has read/is reading
                (n.type = 'review' AND n.related_type = 'review' AND 
                 n.related_id IN (
                     SELECT r.book_id FROM reviews r 
                     JOIN personal_library pl ON r.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                -- New books (all users might be interested)
                (n.type = 'new_book')
            )
            ORDER BY n.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $query_params = [$current_user_id, $current_user_id, $current_user_id, $limit, $offset];
        error_log("📊 User view: showing personal notifications only");
    }

    // Execute the query
    $stmt = $pdo->prepare($query);
    $stmt->execute($query_params);
    $recentActivity = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Debug log
    error_log("📊 Notifications fetched: " . count($recentActivity) . " items for role: $current_user_role");

    // Format notifications cho frontend
    $formatted_notifications = [];
    $unread_count = 0;
    
    foreach ($recentActivity as $activity) {
        $is_read = (bool)$activity['is_read'];
        
        if (!$is_read) {
            $unread_count++;
        }

        $formatted_notifications[] = [
            'id' => (int)$activity['id'],
            'message' => mb_convert_encoding($activity['message'], 'UTF-8', 'UTF-8'),
            'type' => $activity['type'],
            'title' => mb_convert_encoding($activity['title'], 'UTF-8', 'UTF-8'),
            'is_read' => $is_read,
            'status' => $is_read ? 'read' : 'unread', // Use is_read to determine status
            'created_at' => $activity['created_at'],
            'user_name' => $activity['author'] ?? 'Administrator',
            'user_avatar' => null,
            'related_type' => $activity['related_type'],
            'related_id' => (int)$activity['related_id']
        ];
    }

    // Đếm thông báo chưa đọc và đã đọc theo role
    if ($current_user_role === 'admin') {
        // Count for admin - only THEIR OWN notifications
        $unread_stmt = $pdo->prepare("
            SELECT COUNT(*) as unread_count 
            FROM notifications n 
            WHERE n.user_id = ? AND n.is_read = 0
        ");
        $unread_stmt->execute([$current_user_id]);
        
        $completed_stmt = $pdo->prepare("
            SELECT COUNT(*) as completed_count 
            FROM notifications n 
            WHERE n.user_id = ? AND n.is_read = 1
        ");
        $completed_stmt->execute([$current_user_id]);
    } else {
        // Count for regular users - use is_read field
        $unread_stmt = $pdo->prepare("
            SELECT COUNT(DISTINCT n.id) as unread_count 
            FROM notifications n
            WHERE n.user_id = ? AND n.is_read = 0
            AND (
                n.type IN ('achievement', 'reading_reminder', 'system')
                OR 
                (n.type = 'comment' AND n.related_type = 'comment' AND 
                 n.related_id IN (
                     SELECT c.book_id FROM comments c 
                     JOIN personal_library pl ON c.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                (n.type = 'review' AND n.related_type = 'review' AND 
                 n.related_id IN (
                     SELECT r.book_id FROM reviews r 
                     JOIN personal_library pl ON r.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                (n.type = 'new_book')
            )
        ");
        $unread_stmt->execute([$current_user_id, $current_user_id, $current_user_id]);
        
        $completed_stmt = $pdo->prepare("
            SELECT COUNT(DISTINCT n.id) as completed_count 
            FROM notifications n
            WHERE n.user_id = ? AND n.is_read = 1
            AND (
                n.type IN ('achievement', 'reading_reminder', 'system')
                OR 
                (n.type = 'comment' AND n.related_type = 'comment' AND 
                 n.related_id IN (
                     SELECT c.book_id FROM comments c 
                     JOIN personal_library pl ON c.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                (n.type = 'review' AND n.related_type = 'review' AND 
                 n.related_id IN (
                     SELECT r.book_id FROM reviews r 
                     JOIN personal_library pl ON r.book_id = pl.book_id 
                     WHERE pl.user_id = ?
                 ))
                OR
                (n.type = 'new_book')
            )
        ");
        $completed_stmt->execute([$current_user_id, $current_user_id, $current_user_id]);
    }
    
    $unread_data = $unread_stmt->fetch(PDO::FETCH_ASSOC);
    $completed_data = $completed_stmt->fetch(PDO::FETCH_ASSOC);
    
    $unread_count = (int)$unread_data['unread_count'];
    $completed_count = (int)$completed_data['completed_count']; 
    $total_count = $unread_count + $completed_count;

    // Log để debug
    error_log("Role: $current_user_role, Unread: $unread_count, Completed: $completed_count, Total: $total_count");
    
    echo json_encode([
        'success' => true,
        'data' => [
            'notifications' => $formatted_notifications,
            'unread_count' => $unread_count,
            'read_count' => $completed_count, // Frontend expects 'read_count'
            'completed_count' => $completed_count, // Keep for backward compatibility
            'total_count' => $total_count,
            'total' => count($formatted_notifications),
            'has_more' => count($formatted_notifications) === $limit,
            'user_role' => $current_user_role,
            'user_id' => $current_user_id
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("Error in get-notifications.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>