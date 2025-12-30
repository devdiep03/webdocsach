<?php
/**
 * Daily Notifications Automation System
 * Tự động tạo các thông báo hàng ngày cho người dùng
 * 
 * Chạy script này bằng cron job hàng ngày:
 * 0 8 * * * php /path/to/daily-notifications.php
 */

header('Content-Type: application/json; charset=utf-8');

require_once '../../config/database.php';

// Chỉ cho phép chạy từ command line hoặc localhost
if (php_sapi_name() !== 'cli' && $_SERVER['REMOTE_ADDR'] !== '127.0.0.1' && $_SERVER['REMOTE_ADDR'] !== '::1') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Set UTF-8 encoding
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    $today = date('Y-m-d');
    $dayOfWeek = date('l'); // Monday, Tuesday, etc.
    $dayOfWeekVN = [
        'Monday' => 'Thứ Hai',
        'Tuesday' => 'Thứ Ba', 
        'Wednesday' => 'Thứ Tư',
        'Thursday' => 'Thứ Năm',
        'Friday' => 'Thứ Sáu',
        'Saturday' => 'Thứ Bảy',
        'Sunday' => 'Chủ Nhật'
    ];
    
    $currentDay = $dayOfWeekVN[$dayOfWeek];
    $notifications_created = 0;
    
    // Lấy tất cả user đang hoạt động
    $users_stmt = $pdo->prepare("
        SELECT id, username, full_name, created_at 
        FROM users 
        WHERE role != 'admin'
    ");
    $users_stmt->execute();
    $users = $users_stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($users as $user) {
        $user_id = $user['id'];
        
        // 1. THÔNG BÁO CHÀO NGÀY MỚI
        $greeting_messages = [
            'Thứ Hai' => 'Chào buổi sáng! Bắt đầu tuần mới với việc đọc sách nhé! 💪',
            'Thứ Ba' => 'Chào buổi sáng! Hôm nay hãy tiếp tục hành trình đọc sách của bạn! 📚',
            'Thứ Tư' => 'Chào buổi sáng! Giữa tuần rồi, đọc sách để nạp năng lượng thôi! ⚡',
            'Thứ Năm' => 'Chào buổi sáng! Sắp cuối tuần rồi, cố gắng hoàn thành mục tiêu đọc nhé! 🎯',
            'Thứ Sáu' => 'Chào buổi sáng! Cuối tuần đến rồi, đọc sách để thư giãn nhé! 😌',
            'Thứ Bảy' => 'Chào cuối tuần! Thời gian tuyệt vời để đọc những cuốn sách yêu thích! 📖',
            'Chủ Nhật' => 'Chúc mừng Chủ Nhật! Hãy tận hưởng thời gian đọc sách thư thái! ☕📚'
        ];
        
        createNotification($pdo, $user_id, 'system', "🌅 Chào ngày mới $currentDay!", $greeting_messages[$currentDay]);
        $notifications_created++;
        
        // 2. KIỂM TRA READING STREAK
        $streak_stmt = $pdo->prepare("
            SELECT COUNT(DISTINCT DATE(created_at)) as consecutive_days
            FROM reading_sessions 
            WHERE user_id = ? 
            AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
            ORDER BY created_at DESC
        ");
        $streak_stmt->execute([$user_id]);
        $streak_data = $streak_stmt->fetch(PDO::FETCH_ASSOC);
        $streak_days = $streak_data['consecutive_days'] ?? 0;
        
        if ($streak_days > 0) {
            $streak_messages = [
                1 => "🔥 Streak 1 ngày! Hãy tiếp tục để xây dựng thói quen đọc!",
                3 => "🔥 Tuyệt vời! Bạn đã đọc 3 ngày liên tiếp! Hãy duy trì nhé!",
                7 => "🔥 Amazing! 1 tuần streak! Bạn đang làm rất tốt!",
                14 => "🔥 Không thể tin được! 2 tuần streak! Bạn là reading champion!",
                30 => "🔥 LEGENDARY! 30 ngày streak! Bạn đã trở thành master reader!"
            ];
            
            if (isset($streak_messages[$streak_days])) {
                createNotification($pdo, $user_id, 'achievement', "Phần thưởng streak", $streak_messages[$streak_days]);
                $notifications_created++;
            } else if ($streak_days % 5 == 0 && $streak_days > 0) {
                createNotification($pdo, $user_id, 'achievement', "Phần thưởng streak", "🔥 Tuyệt vời! Bạn đã đọc sách $streak_days ngày liên tiếp!");
                $notifications_created++;
            }
        }
        
        // 3. LỜI NHẮC ĐỌC SÁCH (nếu chưa đọc hôm nay)
        $today_reading_stmt = $pdo->prepare("
            SELECT COUNT(*) as today_count 
            FROM reading_sessions 
            WHERE user_id = ? AND DATE(created_at) = CURDATE()
        ");
        $today_reading_stmt->execute([$user_id]);
        $today_reading = $today_reading_stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($today_reading['today_count'] == 0) {
            $reminder_messages = [
                "📚 Đừng quên đọc sách mỗi ngày để duy trì streak nhé!",
                "📖 Hôm nay bạn chưa đọc sách gì cả. Hãy dành ít thời gian để đọc nhé!",
                "📝 Đọc sách giúp phát triển bản thân. Bắt đầu ngay hôm nay!",
                "🎯 Mục tiêu đọc sách hàng ngày đang chờ bạn hoàn thành!",
                "🌟 Mỗi trang sách là một bước tiến. Hãy bắt đầu đọc ngay!"
            ];
            
            $random_message = $reminder_messages[array_rand($reminder_messages)];
            createNotification($pdo, $user_id, 'reading_reminder', "Lời nhắc đọc sách", $random_message);
            $notifications_created++;
        }
        
        // 4. THÔNG BÁO SÁCH MỚI (ngẫu nhiên cho một số user)
        if (rand(1, 5) == 1) { // 20% chance
            $new_books_stmt = $pdo->prepare("
                SELECT title, author 
                FROM books 
                WHERE is_active = 1 
                AND created_at >= DATE_SUB(NOW(), INTERVAL 3 DAY)
                ORDER BY created_at DESC 
                LIMIT 1
            ");
            $new_books_stmt->execute();
            $new_book = $new_books_stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($new_book) {
                createNotification($pdo, $user_id, 'new_book', "📚 Sách mới được thêm!", 
                    "Sách mới: \"{$new_book['title']}\" của {$new_book['author']} đã có trên hệ thống. Hãy khám phá ngay!");
                $notifications_created++;
            }
        }
        
        // 5. TIP ĐỌNG SÁCH (weekly - chỉ thứ 2)
        if ($currentDay === 'Thứ Hai') {
            $reading_tips = [
                "💡 Tip: Đọc sách vào buổi sáng giúp não bộ hoạt động hiệu quả hơn!",
                "💡 Tip: Ghi chép những ý tưởng hay khi đọc để nhớ lâu hơn!",
                "💡 Tip: Đặt mục tiêu đọc 15-30 phút mỗi ngày để xây dựng thói quen!",
                "💡 Tip: Chọn nơi yên tĩnh và thoải mái để tập trung đọc tốt hơn!",
                "💡 Tip: Thảo luận về sách với bạn bè để hiểu sâu hơn nội dung!"
            ];
            
            $random_tip = $reading_tips[array_rand($reading_tips)];
            createNotification($pdo, $user_id, 'system', "Reading Tip của tuần", $random_tip);
            $notifications_created++;
        }
    }
    
    // Log kết quả
    $log_message = date('Y-m-d H:i:s') . " - Daily notifications created: $notifications_created for " . count($users) . " users\n";
    file_put_contents(__DIR__ . '/../../logs/daily-notifications.log', $log_message, FILE_APPEND);
    
    echo json_encode([
        'success' => true,
        'message' => "Daily notifications automation completed",
        'users_processed' => count($users),
        'notifications_created' => $notifications_created,
        'date' => $today,
        'day' => $currentDay
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    $error_message = date('Y-m-d H:i:s') . " - ERROR: " . $e->getMessage() . "\n";
    file_put_contents(__DIR__ . '/../../logs/daily-notifications.log', $error_message, FILE_APPEND);
    
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}

/**
 * Tạo notification cho user
 */
function createNotification($pdo, $user_id, $type, $title, $message) {
    try {
        // Kiểm tra xem notification tương tự đã tồn tại hôm nay chưa
        $check_stmt = $pdo->prepare("
            SELECT COUNT(*) as count 
            FROM notifications 
            WHERE user_id = ? AND type = ? AND title = ? 
            AND DATE(created_at) = CURDATE()
        ");
        $check_stmt->execute([$user_id, $type, $title]);
        $exists = $check_stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($exists['count'] > 0) {
            return false; // Đã tồn tại, không tạo duplicate
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO notifications (user_id, type, title, message, is_read, status, created_at, updated_at) 
            VALUES (?, ?, ?, ?, FALSE, 'unread', NOW(), NOW())
        ");
        
        return $stmt->execute([$user_id, $type, $title, $message]);
    } catch (Exception $e) {
        error_log("Error creating notification: " . $e->getMessage());
        return false;
    }
}
?>