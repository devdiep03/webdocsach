<?php
/**
 * AI System Health and Admin API
 * Web Đọc Sách AI - Backend
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Origin, Cache-Control, X-Requested-With, Pragma');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../classes/AILogicCore.php';

try {
    // Admin functions không được hỗ trợ với AILogicCore
    // AIService đã deprecated vì tạo 8 bảng không cần thiết
    throw new Exception('Admin API đã bị vô hiệu hóa. AIService không còn được sử dụng.');
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
    
    // Check if user is admin
    if (!$ai_service->permission_manager->isAdmin($ai_service->user_role)) {
        throw new Exception('Admin access required');
    }
    
    $action = $_GET['action'] ?? $_POST['action'] ?? 'health';
    
    switch ($action) {
        case 'health':
            // Get system health metrics
            $health = $ai_service->getSystemHealth();
            $result = [
                'status' => 'success',
                'health' => $health
            ];
            break;
            
        case 'performance':
            // Get query performance statistics
            $days = $_GET['days'] ?? 7;
            $performance = $ai_service->audit_logger->getQueryPerformanceStats($days);
            $result = [
                'status' => 'success',
                'performance' => $performance,
                'period_days' => $days
            ];
            break;
            
        case 'sessions':
            // Get session analytics
            $days = $_GET['days'] ?? 7;
            $sessions = $ai_service->audit_logger->getSessionAnalytics($days);
            $result = [
                'status' => 'success',
                'sessions' => $sessions,
                'period_days' => $days
            ];
            break;
            
        case 'audit_logs':
            // Get audit logs with filtering
            $filters = [
                'user_id' => $_GET['filter_user_id'] ?? null,
                'log_type' => $_GET['log_type'] ?? null,
                'level' => $_GET['level'] ?? null,
                'session_id' => $_GET['session_id'] ?? null,
                'date_from' => $_GET['date_from'] ?? null,
                'date_to' => $_GET['date_to'] ?? null
            ];
            
            $limit = min(1000, max(10, $_GET['limit'] ?? 100));
            $offset = max(0, $_GET['offset'] ?? 0);
            
            $logs = $ai_service->audit_logger->getAuditLogs($filters, $limit, $offset);
            $result = [
                'status' => 'success',
                'logs' => $logs,
                'filters' => $filters,
                'pagination' => [
                    'limit' => $limit,
                    'offset' => $offset
                ]
            ];
            break;
            
        case 'vector_stats':
            // Get vector database statistics
            $stats = $ai_service->vector_retriever->getIndexStats();
            $result = [
                'status' => 'success',
                'vector_stats' => $stats
            ];
            break;
            
        case 'permission_stats':
            // Get access statistics
            $days = $_GET['days'] ?? 7;
            $access_stats = $ai_service->permission_manager->getAccessStats($days);
            $result = [
                'status' => 'success',
                'access_stats' => $access_stats,
                'period_days' => $days
            ];
            break;
            
        case 'clean_logs':
            // Clean old logs (POST only)
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
                throw new Exception('POST method required for log cleanup');
            }
            
            $cleanup_result = $ai_service->cleanOldLogs();
            $result = [
                'status' => 'success',
                'cleanup_result' => $cleanup_result
            ];
            break;
            
        case 'system_config':
            // Get system configuration
            $config = [
                'rate_limits' => $ai_service->rate_limits,
                'openai_configured' => !empty(OPENAI_API_KEY),
                'vector_search_enabled' => !empty(OPENAI_API_KEY),
                'log_retention_days' => $ai_service->audit_logger->log_retention_days ?? 90
            ];
            
            $result = [
                'status' => 'success',
                'config' => $config
            ];
            break;
            
        default:
            throw new Exception('Unknown action: ' . $action);
    }
    
    // Return successful response
    echo json_encode([
        'success' => true,
        'data' => $result,
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    // Return error response
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => [
            'message' => $e->getMessage(),
            'code' => $e->getCode()
        ],
        'timestamp' => date('c')
    ], JSON_UNESCAPED_UNICODE);
}

?>