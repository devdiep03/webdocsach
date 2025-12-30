<?php
/**
 * Permission Manager - Hệ thống kiểm soát quyền truy cập dữ liệu theo RBAC và row-level security
 * Web Đọc Sách AI - Backend
 */

class PermissionManager {
    
    private $conn;
    
    // User roles
    const ROLE_ADMIN = 'admin';
    const ROLE_MANAGER = 'manager';
    const ROLE_USER = 'user';
    const ROLE_GUEST = 'guest';
    
    // Resource types
    const RESOURCE_BOOK = 'book';
    const RESOURCE_HIGHLIGHT = 'highlight';
    const RESOURCE_COMMENT = 'comment';
    const RESOURCE_REVIEW = 'review';
    const RESOURCE_USER = 'user';
    const RESOURCE_READING_PROGRESS = 'reading_progress';
    const RESOURCE_NOTIFICATION = 'notification';
    
    // Actions
    const ACTION_READ = 'read';
    const ACTION_WRITE = 'write';
    const ACTION_DELETE = 'delete';
    const ACTION_UPDATE = 'update';
    const ACTION_MANAGE = 'manage';
    
    // Visibility levels
    const VISIBILITY_PUBLIC = 'public';
    const VISIBILITY_PRIVATE = 'private';
    const VISIBILITY_FRIENDS = 'friends';
    
    private $role_hierarchy = [
        self::ROLE_ADMIN => 100,
        self::ROLE_MANAGER => 50,
        self::ROLE_USER => 10,
        self::ROLE_GUEST => 1
    ];
    
    private $permissions_cache = [];
    
    public function __construct($db_connection) {
        $this->conn = $db_connection;
        $this->initializePermissionTables();
    }

    /**
     * Khởi tạo bảng permissions nếu chưa có
     */
    private function initializePermissionTables() {
        try {
            // Bảng lưu trữ permission rules
            $sql = "CREATE TABLE IF NOT EXISTS permission_rules (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                role VARCHAR(50) NOT NULL,
                resource_type VARCHAR(50) NOT NULL,
                action VARCHAR(50) NOT NULL,
                is_allowed BOOLEAN DEFAULT TRUE,
                conditions JSON NULL,
                description TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_role_resource_action (role, resource_type, action)
            ) ENGINE=InnoDB";
            $this->conn->query($sql);

            // Bảng lưu trữ access logs
            $sql = "CREATE TABLE IF NOT EXISTS access_logs (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                user_id BIGINT NOT NULL,
                resource_type VARCHAR(50) NOT NULL,
                resource_id VARCHAR(100) NULL,
                action VARCHAR(50) NOT NULL,
                is_allowed BOOLEAN NOT NULL,
                reason TEXT NULL,
                ip_address VARCHAR(45) NULL,
                user_agent TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_user_id (user_id),
                INDEX idx_resource (resource_type, resource_id),
                INDEX idx_created_at (created_at)
            ) ENGINE=InnoDB";
            $this->conn->query($sql);
            
            // Khởi tạo permission rules mặc định
            $this->initializeDefaultRules();
            
        } catch (Exception $e) {
            error_log("Permission table initialization failed: " . $e->getMessage());
        }
    }

    /**
     * Khởi tạo các permission rules mặc định
     */
    private function initializeDefaultRules() {
        try {
            // Kiểm tra xem đã có rules chưa
            $stmt = $this->conn->prepare("SELECT COUNT(*) as count FROM permission_rules");
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result['count'] > 0) {
                return; // Đã có rules
            }
            
            $default_rules = [
                // ADMIN - có tất cả quyền
                [self::ROLE_ADMIN, self::RESOURCE_BOOK, self::ACTION_READ, true],
                [self::ROLE_ADMIN, self::RESOURCE_BOOK, self::ACTION_WRITE, true],
                [self::ROLE_ADMIN, self::RESOURCE_BOOK, self::ACTION_DELETE, true],
                [self::ROLE_ADMIN, self::RESOURCE_BOOK, self::ACTION_MANAGE, true],
                [self::ROLE_ADMIN, self::RESOURCE_USER, self::ACTION_READ, true],
                [self::ROLE_ADMIN, self::RESOURCE_USER, self::ACTION_WRITE, true],
                [self::ROLE_ADMIN, self::RESOURCE_USER, self::ACTION_DELETE, true],
                [self::ROLE_ADMIN, self::RESOURCE_USER, self::ACTION_MANAGE, true],
                [self::ROLE_ADMIN, self::RESOURCE_HIGHLIGHT, self::ACTION_READ, true],
                [self::ROLE_ADMIN, self::RESOURCE_HIGHLIGHT, self::ACTION_WRITE, true],
                [self::ROLE_ADMIN, self::RESOURCE_HIGHLIGHT, self::ACTION_DELETE, true],
                [self::ROLE_ADMIN, self::RESOURCE_COMMENT, self::ACTION_READ, true],
                [self::ROLE_ADMIN, self::RESOURCE_COMMENT, self::ACTION_DELETE, true],
                [self::ROLE_ADMIN, self::RESOURCE_REVIEW, self::ACTION_READ, true],
                [self::ROLE_ADMIN, self::RESOURCE_REVIEW, self::ACTION_DELETE, true],
                
                // MANAGER - quản lý nội dung
                [self::ROLE_MANAGER, self::RESOURCE_BOOK, self::ACTION_READ, true],
                [self::ROLE_MANAGER, self::RESOURCE_BOOK, self::ACTION_WRITE, true],
                [self::ROLE_MANAGER, self::RESOURCE_BOOK, self::ACTION_MANAGE, true],
                [self::ROLE_MANAGER, self::RESOURCE_COMMENT, self::ACTION_READ, true],
                [self::ROLE_MANAGER, self::RESOURCE_COMMENT, self::ACTION_DELETE, true],
                [self::ROLE_MANAGER, self::RESOURCE_REVIEW, self::ACTION_READ, true],
                [self::ROLE_MANAGER, self::RESOURCE_REVIEW, self::ACTION_DELETE, true],
                [self::ROLE_MANAGER, self::RESOURCE_HIGHLIGHT, self::ACTION_READ, true],
                [self::ROLE_MANAGER, self::RESOURCE_USER, self::ACTION_READ, true],
                
                // USER - quyền cơ bản
                [self::ROLE_USER, self::RESOURCE_BOOK, self::ACTION_READ, true],
                [self::ROLE_USER, self::RESOURCE_HIGHLIGHT, self::ACTION_READ, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_HIGHLIGHT, self::ACTION_WRITE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_HIGHLIGHT, self::ACTION_DELETE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_COMMENT, self::ACTION_READ, true],
                [self::ROLE_USER, self::RESOURCE_COMMENT, self::ACTION_WRITE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_COMMENT, self::ACTION_DELETE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_REVIEW, self::ACTION_READ, true],
                [self::ROLE_USER, self::RESOURCE_REVIEW, self::ACTION_WRITE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_REVIEW, self::ACTION_DELETE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_READING_PROGRESS, self::ACTION_READ, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_READING_PROGRESS, self::ACTION_WRITE, true, '{"owner_only": true}'],
                [self::ROLE_USER, self::RESOURCE_USER, self::ACTION_READ, true, '{"public_only": true}'],
                [self::ROLE_USER, self::RESOURCE_NOTIFICATION, self::ACTION_READ, true, '{"owner_only": true}'],
                
                // GUEST - chỉ đọc public
                [self::ROLE_GUEST, self::RESOURCE_BOOK, self::ACTION_READ, true, '{"public_only": true}'],
                [self::ROLE_GUEST, self::RESOURCE_HIGHLIGHT, self::ACTION_READ, true, '{"public_only": true}'],
                [self::ROLE_GUEST, self::RESOURCE_COMMENT, self::ACTION_READ, true, '{"public_only": true}'],
                [self::ROLE_GUEST, self::RESOURCE_REVIEW, self::ACTION_READ, true, '{"public_only": true}']
            ];
            
            $stmt = $this->conn->prepare("
                INSERT INTO permission_rules (role, resource_type, action, is_allowed, conditions) 
                VALUES (?, ?, ?, ?, ?)
            ");
            
            foreach ($default_rules as $rule) {
                $stmt->execute([
                    $rule[0], // role
                    $rule[1], // resource_type
                    $rule[2], // action
                    $rule[3], // is_allowed
                    $rule[4] ?? null // conditions
                ]);
            }
            
        } catch (Exception $e) {
            error_log("Failed to initialize default permission rules: " . $e->getMessage());
        }
    }

    /**
     * Kiểm tra quyền truy cập
     */
    public function checkPermission($user_id, $user_role, $resource_type, $action, $resource_data = []) {
        try {
            // Cache key
            $cache_key = sprintf("%s_%s_%s_%s_%s", 
                $user_id, $user_role, $resource_type, $action, md5(serialize($resource_data))
            );
            
            if (isset($this->permissions_cache[$cache_key])) {
                return $this->permissions_cache[$cache_key];
            }
            
            // Lấy permission rule
            $rule = $this->getPermissionRule($user_role, $resource_type, $action);
            
            if (!$rule || !$rule['is_allowed']) {
                $result = [
                    'allowed' => false,
                    'reason' => 'Permission denied by role rules'
                ];
            } else {
                // Kiểm tra conditions
                $result = $this->checkConditions($user_id, $user_role, $rule['conditions'], $resource_data);
            }
            
            // Log access attempt
            $this->logAccess($user_id, $resource_type, $resource_data['id'] ?? null, $action, $result['allowed'], $result['reason'] ?? null);
            
            // Cache kết quả
            $this->permissions_cache[$cache_key] = $result;
            
            return $result;
            
        } catch (Exception $e) {
            error_log("Permission check failed: " . $e->getMessage());
            return [
                'allowed' => false,
                'reason' => 'Permission check error'
            ];
        }
    }

    /**
     * Lấy permission rule
     */
    private function getPermissionRule($role, $resource_type, $action) {
        $stmt = $this->conn->prepare("
            SELECT * FROM permission_rules 
            WHERE role = ? AND resource_type = ? AND action = ? 
            ORDER BY id DESC LIMIT 1
        ");
        
        $stmt->execute([$role, $resource_type, $action]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    /**
     * Kiểm tra conditions
     */
    private function checkConditions($user_id, $user_role, $conditions_json, $resource_data) {
        if (empty($conditions_json)) {
            return ['allowed' => true];
        }
        
        $conditions = json_decode($conditions_json, true);
        if (!$conditions) {
            return ['allowed' => true];
        }
        
        // Kiểm tra owner_only
        if (isset($conditions['owner_only']) && $conditions['owner_only']) {
            if (empty($resource_data['user_id']) || $resource_data['user_id'] != $user_id) {
                // Trừ khi là admin hoặc manager
                if (!in_array($user_role, [self::ROLE_ADMIN, self::ROLE_MANAGER])) {
                    return [
                        'allowed' => false,
                        'reason' => 'Access denied: owner only'
                    ];
                }
            }
        }
        
        // Kiểm tra public_only
        if (isset($conditions['public_only']) && $conditions['public_only']) {
            $visibility = $resource_data['visibility'] ?? $resource_data['is_public'] ?? null;
            
            if ($visibility === false || $visibility === 'private' || $visibility === 0) {
                return [
                    'allowed' => false,
                    'reason' => 'Access denied: private content'
                ];
            }
        }
        
        // Kiểm tra role hierarchy
        if (isset($conditions['min_role'])) {
            $required_level = $this->role_hierarchy[$conditions['min_role']] ?? 0;
            $user_level = $this->role_hierarchy[$user_role] ?? 0;
            
            if ($user_level < $required_level) {
                return [
                    'allowed' => false,
                    'reason' => 'Access denied: insufficient role level'
                ];
            }
        }
        
        // Kiểm tra status
        if (isset($conditions['status_check']) && $conditions['status_check']) {
            $status = $resource_data['status'] ?? 'active';
            if ($status !== 'active' && $user_role !== self::ROLE_ADMIN) {
                return [
                    'allowed' => false,
                    'reason' => 'Access denied: inactive resource'
                ];
            }
        }
        
        return ['allowed' => true];
    }

    /**
     * Lọc dữ liệu theo quyền (row-level security)
     */
    public function filterData($user_id, $user_role, $data, $resource_type) {
        if (!is_array($data)) {
            return $data;
        }
        
        $filtered = [];
        
        foreach ($data as $item) {
            $permission = $this->checkPermission($user_id, $user_role, $resource_type, self::ACTION_READ, $item);
            
            if ($permission['allowed']) {
                // Mask sensitive data nếu cần
                $filtered_item = $this->maskSensitiveData($item, $user_role, $resource_type);
                $filtered[] = $filtered_item;
            }
        }
        
        return $filtered;
    }

    /**
     * Mask dữ liệu nhạy cảm
     */
    private function maskSensitiveData($item, $user_role, $resource_type) {
        if ($user_role === self::ROLE_ADMIN) {
            return $item; // Admin xem được tất cả
        }
        
        switch ($resource_type) {
            case self::RESOURCE_USER:
                // Ẩn thông tin cá nhân
                if (isset($item['email'])) {
                    $item['email'] = $this->maskEmail($item['email']);
                }
                if (isset($item['phone'])) {
                    $item['phone'] = $this->maskPhone($item['phone']);
                }
                unset($item['password_hash']);
                unset($item['reset_token']);
                break;
                
            case self::RESOURCE_HIGHLIGHT:
                // Ẩn highlight private
                if (isset($item['is_public']) && !$item['is_public']) {
                    $item['text'] = '[Private highlight]';
                    $item['note'] = '';
                }
                break;
        }
        
        return $item;
    }

    /**
     * Mask email
     */
    private function maskEmail($email) {
        $parts = explode('@', $email);
        if (count($parts) !== 2) {
            return '***@***.***';
        }
        
        $username = $parts[0];
        $domain = $parts[1];
        
        $masked_username = substr($username, 0, 2) . str_repeat('*', max(0, strlen($username) - 2));
        return $masked_username . '@' . $domain;
    }

    /**
     * Mask phone
     */
    private function maskPhone($phone) {
        return substr($phone, 0, 3) . str_repeat('*', max(0, strlen($phone) - 6)) . substr($phone, -3);
    }

    /**
     * Log truy cập
     */
    private function logAccess($user_id, $resource_type, $resource_id, $action, $is_allowed, $reason = null) {
        try {
            $stmt = $this->conn->prepare("
                INSERT INTO access_logs 
                (user_id, resource_type, resource_id, action, is_allowed, reason, ip_address, user_agent) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $user_id,
                $resource_type,
                $resource_id,
                $action,
                $is_allowed ? 1 : 0,
                $reason,
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]);
            
        } catch (Exception $e) {
            error_log("Failed to log access: " . $e->getMessage());
        }
    }

    /**
     * Tạo permission rule mới
     */
    public function createRule($role, $resource_type, $action, $is_allowed, $conditions = null, $description = null) {
        try {
            $stmt = $this->conn->prepare("
                INSERT INTO permission_rules 
                (role, resource_type, action, is_allowed, conditions, description) 
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            
            return $stmt->execute([
                $role,
                $resource_type,
                $action,
                $is_allowed ? 1 : 0,
                $conditions ? json_encode($conditions) : null,
                $description
            ]);
            
        } catch (Exception $e) {
            throw new Exception("Failed to create permission rule: " . $e->getMessage());
        }
    }

    /**
     * Cập nhật permission rule
     */
    public function updateRule($rule_id, $is_allowed, $conditions = null, $description = null) {
        try {
            $stmt = $this->conn->prepare("
                UPDATE permission_rules 
                SET is_allowed = ?, conditions = ?, description = ? 
                WHERE id = ?
            ");
            
            return $stmt->execute([
                $is_allowed ? 1 : 0,
                $conditions ? json_encode($conditions) : null,
                $description,
                $rule_id
            ]);
            
        } catch (Exception $e) {
            throw new Exception("Failed to update permission rule: " . $e->getMessage());
        }
    }

    /**
     * Lấy access logs
     */
    public function getAccessLogs($user_id = null, $resource_type = null, $limit = 100, $offset = 0) {
        $sql = "SELECT al.*, u.username, u.full_name 
                FROM access_logs al 
                LEFT JOIN users u ON al.user_id = u.id 
                WHERE 1=1";
        
        $params = [];
        
        if ($user_id !== null) {
            $sql .= " AND al.user_id = ?";
            $params[] = $user_id;
        }
        
        if ($resource_type !== null) {
            $sql .= " AND al.resource_type = ?";
            $params[] = $resource_type;
        }
        
        $sql .= " ORDER BY al.created_at DESC LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Lấy thống kê access
     */
    public function getAccessStats($days = 7) {
        $sql = "SELECT 
                    resource_type,
                    action,
                    COUNT(*) as total_attempts,
                    SUM(CASE WHEN is_allowed = 1 THEN 1 ELSE 0 END) as allowed_attempts,
                    SUM(CASE WHEN is_allowed = 0 THEN 1 ELSE 0 END) as denied_attempts
                FROM access_logs 
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
                GROUP BY resource_type, action
                ORDER BY total_attempts DESC";
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([$days]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Clear cache
     */
    public function clearCache() {
        $this->permissions_cache = [];
    }

    /**
     * Kiểm tra xem user có quyền admin không
     */
    public function isAdmin($user_role) {
        return $user_role === self::ROLE_ADMIN;
    }

    /**
     * Kiểm tra xem user có quyền manager không
     */
    public function isManager($user_role) {
        return in_array($user_role, [self::ROLE_ADMIN, self::ROLE_MANAGER]);
    }

    /**
     * Lấy user role từ database
     */
    public function getUserRole($user_id) {
        $stmt = $this->conn->prepare("SELECT role FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return $result['role'] ?? self::ROLE_GUEST;
    }

    /**
     * Validate action trước khi thực hiện
     */
    public function validateAction($user_id, $user_role, $resource_type, $action, $resource_data = []) {
        $permission = $this->checkPermission($user_id, $user_role, $resource_type, $action, $resource_data);
        
        if (!$permission['allowed']) {
            throw new Exception("Permission denied: " . ($permission['reason'] ?? 'Unknown reason'));
        }
        
        return true;
    }
}

?>