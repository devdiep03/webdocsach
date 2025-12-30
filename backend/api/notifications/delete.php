<?php
// Delete notifications API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: DELETE, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only DELETE or POST method allowed');
    }

    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid input data');
    }

    // Database connection
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    $deletedCount = 0;
    $deletedNotifications = [];

    // Method 1: Delete by notification IDs
    if (isset($input['notification_ids']) && is_array($input['notification_ids'])) {
        $ids = array_map('intval', $input['notification_ids']);
        $ids = array_filter($ids, function($id) { return $id > 0; });
        
        if (!empty($ids)) {
            // Get notifications info before deleting
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $stmt = $pdo->prepare("SELECT id, title, message, created_at FROM notifications WHERE id IN ($placeholders)");
            $stmt->execute($ids);
            $deletedNotifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Delete notifications
            $stmt = $pdo->prepare("DELETE FROM notifications WHERE id IN ($placeholders)");
            $stmt->execute($ids);
            $deletedCount = $stmt->rowCount();
        }
    }
    // Method 2: Delete by pattern matching
    else if (isset($input['delete_patterns'])) {
        $patterns = $input['delete_patterns'];
        $whereConditions = [];
        $params = [];
        
        // Delete notifications about reviews and comments moderation
        if (isset($patterns['review_moderation']) && $patterns['review_moderation'] === true) {
            $whereConditions[] = "(title LIKE ? OR title LIKE ? OR title LIKE ? OR title LIKE ? OR title LIKE ?)";
            $params = array_merge($params, [
                '%đánh giá%duyệt%',
                '%đánh giá%cập nhật%',
                '%review%moderation%',
                '%bình luận%duyệt%',
                '%comment%moderation%'
            ]);
        }
        
        // Delete by specific titles
        if (isset($patterns['titles']) && is_array($patterns['titles'])) {
            foreach ($patterns['titles'] as $title) {
                $whereConditions[] = "title LIKE ?";
                $params[] = "%$title%";
            }
        }
        
        // Delete by specific messages
        if (isset($patterns['messages']) && is_array($patterns['messages'])) {
            foreach ($patterns['messages'] as $message) {
                $whereConditions[] = "message LIKE ?";
                $params[] = "%$message%";
            }
        }
        
        if (!empty($whereConditions)) {
            $whereClause = implode(' OR ', $whereConditions);
            
            // Get notifications info before deleting
            $stmt = $pdo->prepare("SELECT id, title, message, created_at FROM notifications WHERE $whereClause");
            $stmt->execute($params);
            $deletedNotifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Delete notifications
            $stmt = $pdo->prepare("DELETE FROM notifications WHERE $whereClause");
            $stmt->execute($params);
            $deletedCount = $stmt->rowCount();
        }
    }
    // Method 3: Delete all notifications about review/comment moderation
    else if (isset($input['delete_all_moderation']) && $input['delete_all_moderation'] === true) {
        // Get notifications info before deleting
        $stmt = $pdo->prepare("
            SELECT id, title, message, created_at 
            FROM notifications 
            WHERE title LIKE '%đánh giá%' 
               OR title LIKE '%bình luận%' 
               OR message LIKE '%duyệt%'
               OR message LIKE '%moderation%'
               OR message LIKE '%cập nhật đánh giá%'
               OR message LIKE '%gửi bình luận%'
               OR message LIKE '%gửi đánh giá%'
        ");
        $stmt->execute();
        $deletedNotifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Delete notifications
        $stmt = $pdo->prepare("
            DELETE FROM notifications 
            WHERE title LIKE '%đánh giá%' 
               OR title LIKE '%bình luận%' 
               OR message LIKE '%duyệt%'
               OR message LIKE '%moderation%'
               OR message LIKE '%cập nhật đánh giá%'
               OR message LIKE '%gửi bình luận%'
               OR message LIKE '%gửi đánh giá%'
        ");
        $stmt->execute();
        $deletedCount = $stmt->rowCount();
    }
    
    if ($deletedCount === 0) {
        throw new Exception('No notifications found to delete or invalid parameters');
    }
    
    // Get remaining notifications count
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM notifications");
    $stmt->execute();
    $remainingCount = $stmt->fetchColumn();
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => "Successfully deleted $deletedCount notifications",
        'data' => [
            'deleted_count' => $deletedCount,
            'remaining_count' => $remainingCount,
            'deleted_notifications' => array_map(function($notif) {
                return [
                    'id' => $notif['id'],
                    'title' => $notif['title'],
                    'message' => substr($notif['message'], 0, 100) . '...',
                    'created_at' => $notif['created_at']
                ];
            }, $deletedNotifications)
        ]
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>