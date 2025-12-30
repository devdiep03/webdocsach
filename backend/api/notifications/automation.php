<?php
/**
 * API để quản lý Daily Notifications Automation
 * Cho phép admin trigger automation và xem logs
 */

// Handle CORS for multiple ports
$allowedOrigins = [
    'http://localhost:5177',
    'http://localhost:5178', 
    'http://localhost:3000',
    'http://localhost:4173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5177');
}

header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Origin, Cache-Control, X-Requested-With, Pragma");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Set UTF-8 encoding
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    $method = $_SERVER['REQUEST_METHOD'];
    
    if ($method === 'POST') {
        // Trigger daily notifications manually
        $input = json_decode(file_get_contents('php://input'), true);
        $action = $input['action'] ?? '';
        
        if ($action === 'trigger_daily_notifications') {
            // Chạy automation ngay lập tức
            ob_start();
            include 'daily-notifications.php';
            $output = ob_get_clean();
            
            $result = json_decode($output, true);
            
            if ($result && $result['success']) {
                echo json_encode([
                    'success' => true,
                    'message' => 'Daily notifications đã được tạo thành công',
                    'data' => $result
                ], JSON_UNESCAPED_UNICODE);
            } else {
                throw new Exception('Failed to create daily notifications');
            }
        } else {
            throw new Exception('Invalid action');
        }
        
    } else if ($method === 'GET') {
        $action = $_GET['action'] ?? 'stats';
        
        if ($action === 'stats') {
            // Lấy thống kê notifications
            $today = date('Y-m-d');
            
            // Thống kê hôm nay
            $today_stats = $pdo->prepare("
                SELECT 
                    type,
                    COUNT(*) as count
                FROM notifications 
                WHERE DATE(created_at) = ?
                GROUP BY type
            ");
            $today_stats->execute([$today]);
            $today_data = $today_stats->fetchAll(PDO::FETCH_ASSOC);
            
            // Tổng số notifications hôm nay
            $total_today = $pdo->prepare("SELECT COUNT(*) as total FROM notifications WHERE DATE(created_at) = ?");
            $total_today->execute([$today]);
            $total_today_count = $total_today->fetch(PDO::FETCH_ASSOC)['total'];
            
            // Thống kê 7 ngày qua
            $week_stats = $pdo->prepare("
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as count
                FROM notifications 
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                GROUP BY DATE(created_at)
                ORDER BY date DESC
            ");
            $week_stats->execute();
            $week_data = $week_stats->fetchAll(PDO::FETCH_ASSOC);
            
            // Đọc logs nếu có
            $log_file = __DIR__ . '/../../logs/daily-notifications.log';
            $logs = [];
            if (file_exists($log_file)) {
                $log_content = file_get_contents($log_file);
                $log_lines = explode("\n", $log_content);
                $logs = array_filter(array_slice(array_reverse($log_lines), 0, 20)); // 20 logs gần nhất
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'today' => [
                        'total' => (int)$total_today_count,
                        'by_type' => $today_data,
                        'date' => $today
                    ],
                    'week_trend' => $week_data,
                    'logs' => $logs,
                    'automation_status' => 'active'
                ]
            ], JSON_UNESCAPED_UNICODE);
            
        } else if ($action === 'preview') {
            // Preview notifications sẽ được tạo (không thực sự tạo)
            $today = date('Y-m-d');
            $dayOfWeek = date('l');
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
            
            // Lấy số lượng users
            $user_count = $pdo->query("SELECT COUNT(*) FROM users WHERE role != 'admin'")->fetchColumn();
            
            $preview_notifications = [
                [
                    'type' => 'system',
                    'title' => "🌅 Chào ngày mới $currentDay!",
                    'description' => 'Thông báo chào buổi sáng cho tất cả users',
                    'estimated_count' => $user_count
                ],
                [
                    'type' => 'reading_reminder',
                    'title' => 'Lời nhắc đọc sách',
                    'description' => 'Nhắc nhở users chưa đọc sách hôm nay',
                    'estimated_count' => 'Tùy thuộc vào hoạt động'
                ],
                [
                    'type' => 'achievement',
                    'title' => 'Phần thưởng streak',
                    'description' => 'Chúc mừng users có streak đặc biệt',
                    'estimated_count' => 'Tùy thuộc vào streak'
                ]
            ];
            
            if ($currentDay === 'Thứ Hai') {
                $preview_notifications[] = [
                    'type' => 'system',
                    'title' => 'Reading Tip của tuần',
                    'description' => 'Tips đọc sách hữu ích',
                    'estimated_count' => $user_count
                ];
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'date' => $today,
                    'day' => $currentDay,
                    'user_count' => $user_count,
                    'preview_notifications' => $preview_notifications
                ]
            ], JSON_UNESCAPED_UNICODE);
        }
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>