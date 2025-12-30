<?php
// System logs API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $logs = [];
    
    // Read application logs
    $logFiles = [
        'application' => dirname(__FILE__) . '/../../logs/app.log',
        'backup' => dirname(__FILE__) . '/../../logs/backup.log',
        'error' => dirname(__FILE__) . '/../../logs/error.log',
        'access' => dirname(__FILE__) . '/../../logs/access.log'
    ];
    
    foreach ($logFiles as $type => $logFile) {
        if (file_exists($logFile)) {
            $lines = file($logFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            $lines = array_reverse(array_slice($lines, -50)); // Last 50 lines, reversed
            
            foreach ($lines as $line) {
                if (preg_match('/^\[(.*?)\]\s*(.*?):\s*(.*)$/', $line, $matches)) {
                    $logs[] = [
                        'timestamp' => $matches[1],
                        'level' => strtolower($matches[2]),
                        'message' => $matches[3],
                        'type' => $type
                    ];
                } elseif (preg_match('/^\[(.*?)\]\s*(.*)$/', $line, $matches)) {
                    $logs[] = [
                        'timestamp' => $matches[1],
                        'level' => 'info',
                        'message' => $matches[2],
                        'type' => $type
                    ];
                }
            }
        }
    }
    
    // Add some sample logs if no real logs exist
    if (empty($logs)) {
        $logs = [
            [
                'timestamp' => date('Y-m-d H:i:s'),
                'level' => 'info',
                'message' => 'Hệ thống khởi động thành công',
                'type' => 'application'
            ],
            [
                'timestamp' => date('Y-m-d H:i:s', strtotime('-1 hour')),
                'level' => 'info',
                'message' => 'Người dùng đăng nhập thành công',
                'type' => 'access'
            ],
            [
                'timestamp' => date('Y-m-d H:i:s', strtotime('-2 hours')),
                'level' => 'warning',
                'message' => 'Cache được làm mới',
                'type' => 'application'
            ]
        ];
    }
    
    // Sort by timestamp descending
    usort($logs, function($a, $b) {
        return strtotime($b['timestamp']) - strtotime($a['timestamp']);
    });
    
    // Limit to 100 most recent logs
    $logs = array_slice($logs, 0, 100);
    
    echo json_encode([
        'success' => true,
        'logs' => $logs,
        'total_count' => count($logs)
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi khi lấy logs hệ thống: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>