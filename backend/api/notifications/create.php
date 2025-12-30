<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../../config/database.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Chỉ chấp nhận POST request');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('JSON parsing error: ' . json_last_error_msg());
    }
    
    if (!$input) {
        throw new Exception('No data received or empty data');
    }

    $user_id = isset($input['user_id']) ? (int)$input['user_id'] : null;
    $type = isset($input['type']) ? trim($input['type']) : null;
    $title = isset($input['title']) ? trim($input['title']) : null;
    $message = isset($input['message']) ? trim($input['message']) : null;
    $related_type = isset($input['related_type']) ? trim($input['related_type']) : null;
    $related_id = isset($input['related_id']) ? (int)$input['related_id'] : null;

    // Validate required fields
    if (!$user_id || !$type || !$message) {
        throw new Exception('Thiếu thông tin bắt buộc: user_id, type, message');
    }

    // Valid notification types
    $valid_types = ['book_update', 'comment', 'review', 'system', 'course_update', 'assignment', 'user_action'];
    if (!in_array($type, $valid_types)) {
        throw new Exception('Loại thông báo không hợp lệ');
    }

    // Valid related types (based on database ENUM)
    $valid_related_types = ['book', 'user', 'achievement', 'system'];
    if ($related_type && !in_array($related_type, $valid_related_types)) {
        $related_type = 'system'; // Default to system if invalid
    }
    
    // If related_type is null, set it to system as default
    if (!$related_type) {
        $related_type = 'system';
    }

    $database = new Database();
    $pdo = $database->getConnection();

    // Insert notification
    $query = "INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read, created_at, updated_at) 
              VALUES (:user_id, :type, :title, :message, :related_type, :related_id, 0, NOW(), NOW())";
    
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $stmt->bindParam(':type', $type, PDO::PARAM_STR);
    $stmt->bindParam(':title', $title, PDO::PARAM_STR);
    $stmt->bindParam(':message', $message, PDO::PARAM_STR);
    $stmt->bindParam(':related_type', $related_type, PDO::PARAM_STR);
    $stmt->bindParam(':related_id', $related_id, PDO::PARAM_INT);
    
    $stmt->execute();
    
    $notification_id = $pdo->lastInsertId();
    
    // Get the created notification with user info
    $selectQuery = "SELECT 
                      n.*,
                      u.full_name as user_name,
                      u.avatar_url as user_avatar
                    FROM notifications n 
                    LEFT JOIN users u ON n.user_id = u.id 
                    WHERE n.id = :notification_id";
    
    $selectStmt = $pdo->prepare($selectQuery);
    $selectStmt->bindParam(':notification_id', $notification_id, PDO::PARAM_INT);
    $selectStmt->execute();
    
    $notification = $selectStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($notification) {
        // Format notification for response
        $formatted_notification = [
            'id' => (int)$notification['id'],
            'message' => $notification['message'],
            'type' => $notification['type'],
            'title' => $notification['title'],
            'is_read' => (bool)$notification['is_read'],
            'created_at' => $notification['created_at'],
            'user_name' => $notification['user_name'] ?: 'System',
            'user_avatar' => $notification['user_avatar'],
            'related_type' => $notification['related_type'],
            'related_id' => $notification['related_id']
        ];

        echo json_encode([
            'success' => true,
            'message' => 'Thông báo đã được tạo thành công',
            'data' => $formatted_notification
        ], JSON_UNESCAPED_UNICODE);
    } else {
        throw new Exception('Không thể lấy thông tin thông báo vừa tạo');
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>