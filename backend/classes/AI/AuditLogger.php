<?php
/**
 * Audit Logger - Hệ thống ghi log cho mọi truy vấn, quyết định phân quyền và explainability
 * Web Đọc Sách AI - Backend
 */

class AuditLogger {
    
    private $conn;
    private $log_retention_days;
    
    // Log levels
    const LEVEL_INFO = 'info';
    const LEVEL_WARNING = 'warning';
    const LEVEL_ERROR = 'error';
    const LEVEL_CRITICAL = 'critical';
    
    // Log types
    const TYPE_QUERY = 'query';
    const TYPE_PERMISSION = 'permission';
    const TYPE_AI_RESPONSE = 'ai_response';
    const TYPE_USER_ACTION = 'user_action';
    const TYPE_SYSTEM = 'system';
    const TYPE_SECURITY = 'security';
    
    // Event types
    const EVENT_QUERY_EXECUTED = 'query_executed';
    const EVENT_PERMISSION_CHECKED = 'permission_checked';
    const EVENT_PERMISSION_DENIED = 'permission_denied';
    const EVENT_AI_REQUEST = 'ai_request';
    const EVENT_AI_RESPONSE = 'ai_response';
    const EVENT_DATA_ACCESS = 'data_access';
    const EVENT_RATE_LIMIT = 'rate_limit';
    const EVENT_ERROR = 'error';
    
    public function __construct($db_connection, $log_retention_days = 90) {
        $this->conn = $db_connection;
        $this->log_retention_days = $log_retention_days;
        $this->initializeAuditTables();
    }

    /**
     * Khởi tạo bảng audit logs
     */
    private function initializeAuditTables() {
        try {
            // Bảng audit logs chính
            $sql = "CREATE TABLE IF NOT EXISTS ai_audit_logs (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(64) NULL,
                user_id BIGINT NULL,
                user_role VARCHAR(50) NULL,
                log_type VARCHAR(50) NOT NULL,
                event_type VARCHAR(50) NOT NULL,
                level VARCHAR(20) NOT NULL DEFAULT 'info',
                message TEXT NOT NULL,
                context_data JSON NULL,
                query_data JSON NULL,
                response_data JSON NULL,
                execution_time_ms INT NULL,
                ip_address VARCHAR(45) NULL,
                user_agent TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_user_id (user_id),
                INDEX idx_session_id (session_id),
                INDEX idx_log_type (log_type),
                INDEX idx_event_type (event_type),
                INDEX idx_level (level),
                INDEX idx_created_at (created_at)
            ) ENGINE=InnoDB";
            $this->conn->exec($sql);

            // Bảng query performance
            $sql = "CREATE TABLE IF NOT EXISTS query_performance_logs (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(64) NULL,
                query_template VARCHAR(100) NOT NULL,
                query_params JSON NULL,
                execution_time_ms INT NOT NULL,
                rows_affected INT NULL,
                cache_hit BOOLEAN DEFAULT FALSE,
                complexity_score INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_query_template (query_template),
                INDEX idx_execution_time (execution_time_ms),
                INDEX idx_created_at (created_at)
            ) ENGINE=InnoDB";
            $this->conn->exec($sql);

            // Bảng user sessions
            $sql = "CREATE TABLE IF NOT EXISTS ai_user_sessions (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(64) UNIQUE NOT NULL,
                user_id BIGINT NULL,
                user_role VARCHAR(50) NULL,
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                total_queries INT DEFAULT 0,
                total_errors INT DEFAULT 0,
                context_data JSON NULL,
                ip_address VARCHAR(45) NULL,
                user_agent TEXT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                INDEX idx_user_id (user_id),
                INDEX idx_session_id (session_id),
                INDEX idx_last_activity (last_activity)
            ) ENGINE=InnoDB";
            $this->conn->exec($sql);

            // Bảng explainability tracking
            $sql = "CREATE TABLE IF NOT EXISTS ai_explanations (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(64) NOT NULL,
                user_question TEXT NOT NULL,
                intent VARCHAR(50) NOT NULL,
                entities JSON NULL,
                query_plan JSON NOT NULL,
                data_sources JSON NOT NULL,
                reasoning_steps JSON NOT NULL,
                confidence_score FLOAT NOT NULL,
                response_quality_score FLOAT NULL,
                user_feedback VARCHAR(20) NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_session_id (session_id),
                INDEX idx_intent (intent),
                INDEX idx_confidence (confidence_score),
                INDEX idx_created_at (created_at)
            ) ENGINE=InnoDB";
            $this->conn->exec($sql);
            
        } catch (Exception $e) {
            error_log("Audit table initialization failed: " . $e->getMessage());
        }
    }

    /**
     * Log general event
     */
    public function log($log_type, $event_type, $message, $context = [], $level = self::LEVEL_INFO, $session_id = null, $user_id = null, $user_role = null) {
        try {
            $stmt = $this->conn->prepare("
                INSERT INTO ai_audit_logs 
                (session_id, user_id, user_role, log_type, event_type, level, message, context_data, ip_address, user_agent) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $session_id,
                $user_id,
                $user_role,
                $log_type,
                $event_type,
                $level,
                $message,
                json_encode($context),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]);
            
            return $this->conn->lastInsertId();
            
        } catch (Exception $e) {
            error_log("Failed to write audit log: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Log query execution
     */
    public function logQuery($session_id, $query_template, $params, $execution_time, $rows_affected = null, $cache_hit = false, $complexity_score = 0) {
        try {
            // Log vào performance table
            $stmt = $this->conn->prepare("
                INSERT INTO query_performance_logs 
                (session_id, query_template, query_params, execution_time_ms, rows_affected, cache_hit, complexity_score) 
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $session_id,
                $query_template,
                json_encode($params),
                $execution_time,
                $rows_affected,
                $cache_hit ? 1 : 0,
                $complexity_score
            ]);
            
            // Log vào audit table
            $this->log(
                self::TYPE_QUERY,
                self::EVENT_QUERY_EXECUTED,
                "Query executed: {$query_template}",
                [
                    'template' => $query_template,
                    'params' => $params,
                    'execution_time_ms' => $execution_time,
                    'rows_affected' => $rows_affected,
                    'cache_hit' => $cache_hit,
                    'complexity_score' => $complexity_score
                ],
                self::LEVEL_INFO,
                $session_id
            );
            
        } catch (Exception $e) {
            error_log("Failed to log query: " . $e->getMessage());
        }
    }

    /**
     * Log permission check
     */
    public function logPermission($session_id, $user_id, $user_role, $resource_type, $action, $allowed, $reason = null, $resource_data = []) {
        $level = $allowed ? self::LEVEL_INFO : self::LEVEL_WARNING;
        $event_type = $allowed ? self::EVENT_PERMISSION_CHECKED : self::EVENT_PERMISSION_DENIED;
        
        $message = $allowed ? 
            "Permission granted for {$action} on {$resource_type}" :
            "Permission denied for {$action} on {$resource_type}: {$reason}";
        
        $this->log(
            self::TYPE_PERMISSION,
            $event_type,
            $message,
            [
                'resource_type' => $resource_type,
                'action' => $action,
                'allowed' => $allowed,
                'reason' => $reason,
                'resource_data' => $resource_data
            ],
            $level,
            $session_id,
            $user_id,
            $user_role
        );
    }

    /**
     * Log AI request và response
     */
    public function logAIInteraction($session_id, $user_id, $user_question, $classification, $query_plan, $retrieved_data, $response, $execution_time) {
        try {
            // Log AI request
            $this->log(
                self::TYPE_AI_RESPONSE,
                self::EVENT_AI_REQUEST,
                "AI question received",
                [
                    'question' => $user_question,
                    'classification' => $classification,
                    'query_plan' => $query_plan,
                    'execution_time_ms' => $execution_time
                ],
                self::LEVEL_INFO,
                $session_id,
                $user_id
            );

            // Log AI response
            $this->log(
                self::TYPE_AI_RESPONSE,
                self::EVENT_AI_RESPONSE,
                "AI response generated",
                [
                    'response_length' => strlen($response['content'] ?? ''),
                    'has_data' => $response['has_data'] ?? false,
                    'evidence_count' => count($response['evidence'] ?? []),
                    'ai_generated' => $response['ai_generated'] ?? false
                ],
                self::LEVEL_INFO,
                $session_id,
                $user_id
            );

            // Log explainability data
            $this->logExplanation($session_id, $user_question, $classification, $query_plan, $retrieved_data, $response);
            
        } catch (Exception $e) {
            error_log("Failed to log AI interaction: " . $e->getMessage());
        }
    }

    /**
     * Log explainability data
     */
    private function logExplanation($session_id, $user_question, $classification, $query_plan, $retrieved_data, $response) {
        try {
            $data_sources = $this->extractDataSources($retrieved_data);
            $reasoning_steps = $this->generateReasoningSteps($classification, $query_plan, $data_sources);
            
            $stmt = $this->conn->prepare("
                INSERT INTO ai_explanations 
                (session_id, user_question, intent, entities, query_plan, data_sources, reasoning_steps, confidence_score) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $session_id,
                $user_question,
                $classification['intent'],
                json_encode($classification['entities']),
                json_encode($query_plan),
                json_encode($data_sources),
                json_encode($reasoning_steps),
                $classification['confidence']
            ]);
            
        } catch (Exception $e) {
            error_log("Failed to log explanation: " . $e->getMessage());
        }
    }

    /**
     * Extract data sources from retrieved data
     */
    private function extractDataSources($retrieved_data) {
        $sources = [];
        
        foreach ($retrieved_data as $source_type => $data) {
            if (!empty($data)) {
                $sources[] = [
                    'type' => $source_type,
                    'count' => is_array($data) ? count($data) : 1,
                    'description' => $this->getSourceDescription($source_type)
                ];
            }
        }
        
        return $sources;
    }

    /**
     * Get source description
     */
    private function getSourceDescription($source_type) {
        $descriptions = [
            'sql_results' => 'Dữ liệu cấu trúc từ cơ sở dữ liệu',
            'vector_results' => 'Kết quả tìm kiếm vector semantic',
            'fulltext_results' => 'Kết quả tìm kiếm full-text',
            'calculations' => 'Kết quả tính toán'
        ];
        
        return $descriptions[$source_type] ?? 'Nguồn dữ liệu không xác định';
    }

    /**
     * Generate reasoning steps
     */
    private function generateReasoningSteps($classification, $query_plan, $data_sources) {
        $steps = [];
        
        $steps[] = [
            'step' => 1,
            'action' => 'intent_classification',
            'description' => "Phân loại ý định: {$classification['intent']}",
            'confidence' => $classification['confidence']
        ];
        
        $steps[] = [
            'step' => 2,
            'action' => 'entity_extraction',
            'description' => "Trích xuất thực thể: " . implode(', ', array_keys($classification['entities'])),
            'entities' => $classification['entities']
        ];
        
        $steps[] = [
            'step' => 3,
            'action' => 'query_planning',
            'description' => "Tạo kế hoạch truy vấn loại: {$query_plan['type']}",
            'query_count' => count($query_plan['queries'])
        ];
        
        $steps[] = [
            'step' => 4,
            'action' => 'data_retrieval',
            'description' => "Truy xuất dữ liệu từ " . count($data_sources) . " nguồn",
            'sources' => $data_sources
        ];
        
        $steps[] = [
            'step' => 5,
            'action' => 'response_synthesis',
            'description' => "Tổng hợp câu trả lời từ dữ liệu đã truy xuất"
        ];
        
        return $steps;
    }

    /**
     * Start user session
     */
    public function startSession($user_id = null, $user_role = null) {
        $session_id = $this->generateSessionId();
        
        try {
            $stmt = $this->conn->prepare("
                INSERT INTO ai_user_sessions 
                (session_id, user_id, user_role, ip_address, user_agent) 
                VALUES (?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $session_id,
                $user_id,
                $user_role,
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]);
            
            $this->log(
                self::TYPE_SYSTEM,
                'session_started',
                "New AI session started",
                ['session_id' => $session_id],
                self::LEVEL_INFO,
                $session_id,
                $user_id,
                $user_role
            );
            
            return $session_id;
            
        } catch (Exception $e) {
            error_log("Failed to start session: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Update session activity
     */
    public function updateSession($session_id, $query_count_increment = 1, $error_count_increment = 0) {
        try {
            $stmt = $this->conn->prepare("
                UPDATE ai_user_sessions 
                SET total_queries = total_queries + ?, 
                    total_errors = total_errors + ?,
                    last_activity = NOW()
                WHERE session_id = ?
            ");
            
            $stmt->execute([$query_count_increment, $error_count_increment, $session_id]);
            
        } catch (Exception $e) {
            error_log("Failed to update session: " . $e->getMessage());
        }
    }

    /**
     * End session
     */
    public function endSession($session_id) {
        try {
            $stmt = $this->conn->prepare("
                UPDATE ai_user_sessions 
                SET is_active = FALSE 
                WHERE session_id = ?
            ");
            
            $stmt->execute([$session_id]);
            
            $this->log(
                self::TYPE_SYSTEM,
                'session_ended',
                "AI session ended",
                ['session_id' => $session_id],
                self::LEVEL_INFO,
                $session_id
            );
            
        } catch (Exception $e) {
            error_log("Failed to end session: " . $e->getMessage());
        }
    }

    /**
     * Log error
     */
    public function logError($session_id, $error_message, $context = [], $user_id = null) {
        $this->log(
            self::TYPE_SYSTEM,
            self::EVENT_ERROR,
            $error_message,
            $context,
            self::LEVEL_ERROR,
            $session_id,
            $user_id
        );
        
        // Update session error count
        if ($session_id) {
            $this->updateSession($session_id, 0, 1);
        }
    }

    /**
     * Log security event
     */
    public function logSecurity($event_description, $severity = self::LEVEL_WARNING, $context = [], $user_id = null) {
        $this->log(
            self::TYPE_SECURITY,
            'security_event',
            $event_description,
            $context,
            $severity,
            null,
            $user_id
        );
    }

    /**
     * Log rate limiting
     */
    public function logRateLimit($user_id, $limit_type, $current_count, $limit) {
        $this->log(
            self::TYPE_SECURITY,
            self::EVENT_RATE_LIMIT,
            "Rate limit exceeded: {$limit_type}",
            [
                'limit_type' => $limit_type,
                'current_count' => $current_count,
                'limit' => $limit
            ],
            self::LEVEL_WARNING,
            null,
            $user_id
        );
    }

    /**
     * Get audit logs với filtering
     */
    public function getAuditLogs($filters = [], $limit = 100, $offset = 0) {
        $sql = "SELECT al.*, us.username, us.full_name 
                FROM ai_audit_logs al 
                LEFT JOIN users us ON al.user_id = us.id 
                WHERE 1=1";
        
        $params = [];
        
        if (!empty($filters['user_id'])) {
            $sql .= " AND al.user_id = ?";
            $params[] = $filters['user_id'];
        }
        
        if (!empty($filters['log_type'])) {
            $sql .= " AND al.log_type = ?";
            $params[] = $filters['log_type'];
        }
        
        if (!empty($filters['level'])) {
            $sql .= " AND al.level = ?";
            $params[] = $filters['level'];
        }
        
        if (!empty($filters['session_id'])) {
            $sql .= " AND al.session_id = ?";
            $params[] = $filters['session_id'];
        }
        
        if (!empty($filters['date_from'])) {
            $sql .= " AND al.created_at >= ?";
            $params[] = $filters['date_from'];
        }
        
        if (!empty($filters['date_to'])) {
            $sql .= " AND al.created_at <= ?";
            $params[] = $filters['date_to'];
        }
        
        $sql .= " ORDER BY al.created_at DESC LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Get query performance stats
     */
    public function getQueryPerformanceStats($days = 7) {
        $sql = "SELECT 
                    query_template,
                    COUNT(*) as total_executions,
                    AVG(execution_time_ms) as avg_execution_time,
                    MAX(execution_time_ms) as max_execution_time,
                    MIN(execution_time_ms) as min_execution_time,
                    SUM(CASE WHEN cache_hit = 1 THEN 1 ELSE 0 END) as cache_hits,
                    AVG(complexity_score) as avg_complexity
                FROM query_performance_logs 
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
                GROUP BY query_template
                ORDER BY total_executions DESC";
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([$days]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Get session analytics
     */
    public function getSessionAnalytics($days = 7) {
        $sql = "SELECT 
                    DATE(start_time) as date,
                    COUNT(DISTINCT session_id) as unique_sessions,
                    COUNT(DISTINCT user_id) as unique_users,
                    AVG(total_queries) as avg_queries_per_session,
                    SUM(total_queries) as total_queries,
                    SUM(total_errors) as total_errors
                FROM ai_user_sessions 
                WHERE start_time >= DATE_SUB(NOW(), INTERVAL ? DAY)
                GROUP BY DATE(start_time)
                ORDER BY date DESC";
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([$days]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Get explainability data
     */
    public function getExplanation($session_id) {
        $stmt = $this->conn->prepare("
            SELECT * FROM ai_explanations 
            WHERE session_id = ? 
            ORDER BY created_at DESC 
            LIMIT 1
        ");
        
        $stmt->execute([$session_id]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result) {
            $result['entities'] = json_decode($result['entities'], true);
            $result['query_plan'] = json_decode($result['query_plan'], true);
            $result['data_sources'] = json_decode($result['data_sources'], true);
            $result['reasoning_steps'] = json_decode($result['reasoning_steps'], true);
        }
        
        return $result;
    }

    /**
     * Update user feedback for explanation
     */
    public function updateExplanationFeedback($session_id, $feedback, $quality_score = null) {
        try {
            $stmt = $this->conn->prepare("
                UPDATE ai_explanations 
                SET user_feedback = ?, response_quality_score = ? 
                WHERE session_id = ?
            ");
            
            $stmt->execute([$feedback, $quality_score, $session_id]);
            
        } catch (Exception $e) {
            error_log("Failed to update explanation feedback: " . $e->getMessage());
        }
    }

    /**
     * Clean old logs
     */
    public function cleanOldLogs() {
        try {
            $cutoff_date = date('Y-m-d H:i:s', strtotime("-{$this->log_retention_days} days"));
            
            // Clean audit logs
            $stmt = $this->conn->prepare("DELETE FROM ai_audit_logs WHERE created_at < ?");
            $stmt->execute([$cutoff_date]);
            $audit_deleted = $stmt->rowCount();
            
            // Clean performance logs
            $stmt = $this->conn->prepare("DELETE FROM query_performance_logs WHERE created_at < ?");
            $stmt->execute([$cutoff_date]);
            $perf_deleted = $stmt->rowCount();
            
            // Clean old sessions
            $stmt = $this->conn->prepare("DELETE FROM ai_user_sessions WHERE start_time < ?");
            $stmt->execute([$cutoff_date]);
            $sessions_deleted = $stmt->rowCount();
            
            // Clean old explanations
            $stmt = $this->conn->prepare("DELETE FROM ai_explanations WHERE created_at < ?");
            $stmt->execute([$cutoff_date]);
            $explanations_deleted = $stmt->rowCount();
            
            $this->log(
                self::TYPE_SYSTEM,
                'cleanup_completed',
                "Old logs cleaned up",
                [
                    'audit_logs_deleted' => $audit_deleted,
                    'performance_logs_deleted' => $perf_deleted,
                    'sessions_deleted' => $sessions_deleted,
                    'explanations_deleted' => $explanations_deleted,
                    'cutoff_date' => $cutoff_date
                ],
                self::LEVEL_INFO
            );
            
            return [
                'audit_logs_deleted' => $audit_deleted,
                'performance_logs_deleted' => $perf_deleted,
                'sessions_deleted' => $sessions_deleted,
                'explanations_deleted' => $explanations_deleted
            ];
            
        } catch (Exception $e) {
            error_log("Failed to clean old logs: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Generate session ID
     */
    private function generateSessionId() {
        return uniqid('ai_session_', true) . '_' . bin2hex(random_bytes(8));
    }

    /**
     * Get current session from request
     */
    public function getCurrentSession() {
        // Có thể lấy từ header, cookie, hoặc tạo mới
        $session_id = $_SERVER['HTTP_X_SESSION_ID'] ?? $_COOKIE['ai_session_id'] ?? null;
        
        if (!$session_id) {
            $session_id = $this->generateSessionId();
            setcookie('ai_session_id', $session_id, time() + 3600, '/');
        }
        
        return $session_id;
    }

    /**
     * Get system health metrics
     */
    public function getSystemHealth() {
        $stats = [];
        
        // Error rate in last 24 hours
        $stmt = $this->conn->prepare("
            SELECT 
                COUNT(*) as total_logs,
                SUM(CASE WHEN level = 'error' THEN 1 ELSE 0 END) as error_count,
                SUM(CASE WHEN level = 'critical' THEN 1 ELSE 0 END) as critical_count
            FROM ai_audit_logs 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        ");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $stats['error_rate'] = $result['total_logs'] > 0 ? 
            ($result['error_count'] / $result['total_logs']) * 100 : 0;
        $stats['critical_events'] = $result['critical_count'];
        
        // Average query performance
        $stmt = $this->conn->prepare("
            SELECT AVG(execution_time_ms) as avg_query_time
            FROM query_performance_logs 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        ");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $stats['avg_query_time_ms'] = $result['avg_query_time'] ?? 0;
        
        // Active sessions
        $stmt = $this->conn->prepare("
            SELECT COUNT(*) as active_sessions
            FROM ai_user_sessions 
            WHERE is_active = 1 AND last_activity >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        ");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $stats['active_sessions'] = $result['active_sessions'];
        
        return $stats;
    }
}

?>