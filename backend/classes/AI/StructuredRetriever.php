<?php
/**
 * Structured Retriever - SQL generator với template parameterized để truy vấn database an toàn
 * Web Đọc Sách AI - Backend
 */

class StructuredRetriever {
    
    private $conn;
    private $query_templates;
    private $cache = [];
    
    public function __construct($db_connection) {
        $this->conn = $db_connection;
        $this->initializeQueryTemplates();
    }

    /**
     * Khởi tạo các query templates an toàn
     */
    private function initializeQueryTemplates() {
        $this->query_templates = [
            // ========== BOOK QUERIES ==========
            'get_book_by_title' => [
                'sql' => "SELECT b.*, c.name as category_name, 
                         (SELECT AVG(rating) FROM reviews WHERE book_id = b.id) as avg_rating,
                         (SELECT COUNT(*) FROM reviews WHERE book_id = b.id) as review_count
                         FROM books b 
                         LEFT JOIN book_categories bc ON b.id = bc.book_id 
                         LEFT JOIN categories c ON bc.category_id = c.id 
                         WHERE b.title LIKE :title AND b.status = 'active'",
                'params' => ['title'],
                'return_type' => 'single'
            ],
            
            'get_book_by_id' => [
                'sql' => "SELECT b.*, c.name as category_name,
                         (SELECT AVG(rating) FROM reviews WHERE book_id = b.id) as avg_rating,
                         (SELECT COUNT(*) FROM reviews WHERE book_id = b.id) as review_count
                         FROM books b 
                         LEFT JOIN book_categories bc ON b.id = bc.book_id 
                         LEFT JOIN categories c ON bc.category_id = c.id 
                         WHERE b.id = :id AND b.status = 'active'",
                'params' => ['id'],
                'return_type' => 'single'
            ],

            'search_books_metadata' => [
                'sql' => "SELECT b.*, c.name as category_name,
                         (SELECT AVG(rating) FROM reviews WHERE book_id = b.id) as avg_rating
                         FROM books b 
                         LEFT JOIN book_categories bc ON b.id = bc.book_id 
                         LEFT JOIN categories c ON bc.category_id = c.id 
                         WHERE (b.title LIKE :query OR b.author LIKE :query OR b.description LIKE :query)
                         AND b.status = 'active'
                         ORDER BY b.created_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['query', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            // ========== HIGHLIGHT QUERIES ==========
            'get_highlight_by_id' => [
                'sql' => "SELECT h.*, b.title as book_title, b.author as book_author,
                         u.username, u.full_name 
                         FROM highlights h 
                         JOIN books b ON h.book_id = b.id 
                         JOIN users u ON h.user_id = u.id 
                         WHERE h.id = :id",
                'params' => ['id'],
                'return_type' => 'single'
            ],

            'list_user_highlights' => [
                'sql' => "SELECT h.*, b.title as book_title, b.author as book_author 
                         FROM highlights h 
                         JOIN books b ON h.book_id = b.id 
                         WHERE h.user_id = :user_id 
                         ORDER BY h.created_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['user_id', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            'list_user_highlights_in_book' => [
                'sql' => "SELECT h.*, b.title as book_title, b.author as book_author 
                         FROM highlights h 
                         JOIN books b ON h.book_id = b.id 
                         WHERE h.user_id = :user_id AND b.title LIKE :book_title 
                         ORDER BY h.page_number, h.created_at 
                         LIMIT :limit OFFSET :offset",
                'params' => ['user_id', 'book_title', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            'list_highlights_in_book' => [
                'sql' => "SELECT h.*, b.title as book_title, b.author as book_author,
                         u.username, u.full_name 
                         FROM highlights h 
                         JOIN books b ON h.book_id = b.id 
                         JOIN users u ON h.user_id = u.id 
                         WHERE b.title LIKE :book_title AND h.is_public = 1 
                         ORDER BY h.page_number, h.created_at 
                         LIMIT :limit OFFSET :offset",
                'params' => ['book_title', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            'list_recent_highlights' => [
                'sql' => "SELECT h.*, b.title as book_title, b.author as book_author,
                         u.username, u.full_name 
                         FROM highlights h 
                         JOIN books b ON h.book_id = b.id 
                         JOIN users u ON h.user_id = u.id 
                         WHERE h.is_public = 1 
                         ORDER BY h.created_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['limit', 'offset'],
                'return_type' => 'multiple'
            ],

            // ========== USER QUERIES ==========
            'get_user_by_id' => [
                'sql' => "SELECT u.id, u.username, u.full_name, u.email, u.role, u.status,
                         u.created_at, u.last_login,
                         (SELECT COUNT(*) FROM highlights WHERE user_id = u.id) as highlight_count,
                         (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) as review_count
                         FROM users u 
                         WHERE u.id = :id",
                'params' => ['id'],
                'return_type' => 'single'
            ],

            'get_user_profile' => [
                'sql' => "SELECT u.id, u.username, u.full_name, u.email, u.bio, u.avatar,
                         u.reading_goal, u.privacy_settings, u.created_at,
                         (SELECT COUNT(*) FROM highlights WHERE user_id = u.id) as highlight_count,
                         (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) as review_count,
                         (SELECT COUNT(DISTINCT book_id) FROM reading_progress WHERE user_id = u.id) as books_read
                         FROM users u 
                         WHERE u.id = :user_id",
                'params' => ['user_id'],
                'return_type' => 'single'
            ],

            // ========== COMMENT & REVIEW QUERIES ==========
            'get_comment_by_id' => [
                'sql' => "SELECT c.*, u.username, u.full_name, b.title as book_title 
                         FROM comments c 
                         JOIN users u ON c.user_id = u.id 
                         JOIN books b ON c.book_id = b.id 
                         WHERE c.id = :id",
                'params' => ['id'],
                'return_type' => 'single'
            ],

            'get_review_by_id' => [
                'sql' => "SELECT r.*, u.username, u.full_name, b.title as book_title 
                         FROM reviews r 
                         JOIN users u ON r.user_id = u.id 
                         JOIN books b ON r.book_id = b.id 
                         WHERE r.id = :id",
                'params' => ['id'],
                'return_type' => 'single'
            ],

            'list_book_reviews' => [
                'sql' => "SELECT r.*, u.username, u.full_name 
                         FROM reviews r 
                         JOIN users u ON r.user_id = u.id 
                         JOIN books b ON r.book_id = b.id 
                         WHERE b.title LIKE :book_title AND r.status = 'approved'
                         ORDER BY r.created_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['book_title', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            'count_book_reviews' => [
                'sql' => "SELECT COUNT(*) as review_count, 
                         AVG(r.rating) as avg_rating,
                         b.title as book_title
                         FROM reviews r 
                         JOIN books b ON r.book_id = b.id 
                         WHERE b.title LIKE :book_title AND r.status = 'approved'
                         GROUP BY b.id, b.title",
                'params' => ['book_title'],
                'return_type' => 'single'
            ],

            // ========== READING PROGRESS QUERIES ==========
            'get_reading_progress' => [
                'sql' => "SELECT rp.*, b.title as book_title, b.author, b.total_pages 
                         FROM reading_progress rp 
                         JOIN books b ON rp.book_id = b.id 
                         WHERE rp.user_id = :user_id AND b.title LIKE :book_title",
                'params' => ['user_id', 'book_title'],
                'return_type' => 'single'
            ],

            'list_user_reading_progress' => [
                'sql' => "SELECT rp.*, b.title as book_title, b.author, b.cover_image 
                         FROM reading_progress rp 
                         JOIN books b ON rp.book_id = b.id 
                         WHERE rp.user_id = :user_id 
                         ORDER BY rp.last_read_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['user_id', 'limit', 'offset'],
                'return_type' => 'multiple'
            ],

            // ========== STATISTICS QUERIES ==========
            'user_reading_stats' => [
                'sql' => "SELECT 
                         COUNT(DISTINCT rp.book_id) as books_started,
                         COUNT(CASE WHEN rp.status = 'completed' THEN 1 END) as books_completed,
                         COUNT(DISTINCT h.id) as total_highlights,
                         COUNT(DISTINCT r.id) as total_reviews,
                         AVG(CASE WHEN rp.status = 'completed' THEN rp.progress_percentage END) as avg_completion,
                         MAX(rp.last_read_at) as last_reading_date
                         FROM users u 
                         LEFT JOIN reading_progress rp ON u.id = rp.user_id 
                         LEFT JOIN highlights h ON u.id = h.user_id 
                         LEFT JOIN reviews r ON u.id = r.user_id 
                         WHERE u.id = :user_id",
                'params' => ['user_id'],
                'return_type' => 'single'
            ],

            'general_stats' => [
                'sql' => "SELECT 
                         (SELECT COUNT(*) FROM books WHERE status = 'active') as total_books,
                         (SELECT COUNT(*) FROM users WHERE status = 'active') as total_users,
                         (SELECT COUNT(*) FROM highlights) as total_highlights,
                         (SELECT COUNT(*) FROM reviews) as total_reviews,
                         (SELECT COUNT(*) FROM reading_progress WHERE status = 'completed') as total_completed_readings",
                'params' => [],
                'return_type' => 'single'
            ],

            'trending_books_stats' => [
                'sql' => "SELECT b.*, 
                         COUNT(DISTINCT rp.user_id) as readers_count,
                         COUNT(DISTINCT h.id) as highlights_count,
                         AVG(r.rating) as avg_rating,
                         COUNT(DISTINCT r.id) as reviews_count
                         FROM books b 
                         LEFT JOIN reading_progress rp ON b.id = rp.book_id 
                         LEFT JOIN highlights h ON b.id = h.book_id 
                         LEFT JOIN reviews r ON b.id = r.book_id 
                         WHERE b.status = 'active' AND rp.last_read_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                         GROUP BY b.id 
                         ORDER BY readers_count DESC, highlights_count DESC 
                         LIMIT :limit",
                'params' => ['limit'],
                'return_type' => 'multiple'
            ],

            // ========== ACTION QUERIES (Write operations) ==========
            'delete_highlight' => [
                'sql' => "DELETE FROM highlights WHERE id = :id",
                'params' => ['id'],
                'return_type' => 'affected_rows',
                'type' => 'write'
            ],

            'delete_comment' => [
                'sql' => "DELETE FROM comments WHERE id = :id",
                'params' => ['id'],
                'return_type' => 'affected_rows',
                'type' => 'write'
            ],

            'delete_review' => [
                'sql' => "DELETE FROM reviews WHERE id = :id",
                'params' => ['id'],
                'return_type' => 'affected_rows',
                'type' => 'write'
            ],

            'deactivate_user' => [
                'sql' => "UPDATE users SET status = 'inactive', updated_at = NOW() WHERE id = :id",
                'params' => ['id'],
                'return_type' => 'affected_rows',
                'type' => 'write'
            ],

            'update_highlight' => [
                'sql' => "UPDATE highlights SET text = :text, note = :note, updated_at = NOW() WHERE id = :id",
                'params' => ['id', 'text', 'note'],
                'return_type' => 'affected_rows',
                'type' => 'write'
            ],

            // ========== CHAPTER QUERIES ==========
            'get_book_chapters' => [
                'sql' => "SELECT bc.*, b.title as book_title 
                         FROM book_chapters bc 
                         JOIN books b ON bc.book_id = b.id 
                         WHERE b.title LIKE :book_title 
                         ORDER BY bc.chapter_number",
                'params' => ['book_title'],
                'return_type' => 'multiple'
            ],

            'get_chapter_content' => [
                'sql' => "SELECT bc.*, b.title as book_title 
                         FROM book_chapters bc 
                         JOIN books b ON bc.book_id = b.id 
                         WHERE b.title LIKE :book_title AND bc.chapter_number = :chapter_number",
                'params' => ['book_title', 'chapter_number'],
                'return_type' => 'single'
            ],

            // ========== NOTIFICATION QUERIES ==========
            'get_user_notifications' => [
                'sql' => "SELECT * FROM notifications 
                         WHERE user_id = :user_id 
                         ORDER BY created_at DESC 
                         LIMIT :limit OFFSET :offset",
                'params' => ['user_id', 'limit', 'offset'],
                'return_type' => 'multiple'
            ]
        ];
    }

    /**
     * Thực thi query với template an toàn
     */
    public function execute($template_name, $params = [], $user_id = null, $user_role = 'user') {
        if (!isset($this->query_templates[$template_name])) {
            throw new Exception("Query template '{$template_name}' not found");
        }

        $template = $this->query_templates[$template_name];
        
        // Kiểm tra quyền truy cập
        if (!$this->checkPermission($template_name, $params, $user_id, $user_role)) {
            throw new Exception("Permission denied for query '{$template_name}'");
        }

        // Validate và sanitize parameters
        $validated_params = $this->validateParams($template, $params);
        
        // Tạo cache key
        $cache_key = $this->generateCacheKey($template_name, $validated_params);
        
        // Kiểm tra cache (chỉ cho read operations)
        if (!isset($template['type']) || $template['type'] !== 'write') {
            if (isset($this->cache[$cache_key])) {
                return $this->cache[$cache_key];
            }
        }

        try {
            // Thực thi query
            $stmt = $this->conn->prepare($template['sql']);
            
            // Bind parameters
            foreach ($validated_params as $key => $value) {
                $stmt->bindValue(':' . $key, $value);
            }
            
            $stmt->execute();
            
            // Xử lý kết quả theo loại
            $result = $this->processResult($stmt, $template);
            
            // Cache kết quả (chỉ cho read operations)
            if (!isset($template['type']) || $template['type'] !== 'write') {
                $this->cache[$cache_key] = $result;
            }
            
            return $result;
            
        } catch (PDOException $e) {
            throw new Exception("Database query failed: " . $e->getMessage());
        }
    }

    /**
     * Validate và sanitize parameters
     */
    private function validateParams($template, $params) {
        $validated = [];
        
        foreach ($template['params'] as $param_name) {
            if (!isset($params[$param_name])) {
                // Set default values
                switch ($param_name) {
                    case 'limit':
                        $validated[$param_name] = 10;
                        break;
                    case 'offset':
                        $validated[$param_name] = 0;
                        break;
                    default:
                        throw new Exception("Required parameter '{$param_name}' is missing");
                }
            } else {
                $value = $params[$param_name];
                
                // Sanitize theo type
                switch ($param_name) {
                    case 'title':
                    case 'book_title':
                    case 'query':
                        $validated[$param_name] = '%' . htmlspecialchars(strip_tags($value)) . '%';
                        break;
                    case 'limit':
                        $validated[$param_name] = min(100, max(1, intval($value))); // Giới hạn 1-100
                        break;
                    case 'offset':
                        $validated[$param_name] = max(0, intval($value));
                        break;
                    case 'id':
                    case 'user_id':
                    case 'book_id':
                    case 'highlight_id':
                    case 'comment_id':
                    case 'review_id':
                    case 'chapter_number':
                        $validated[$param_name] = intval($value);
                        break;
                    case 'text':
                    case 'note':
                        $validated[$param_name] = htmlspecialchars(strip_tags($value));
                        break;
                    default:
                        $validated[$param_name] = htmlspecialchars(strip_tags($value));
                }
            }
        }
        
        return $validated;
    }

    /**
     * Kiểm tra quyền truy cập
     */
    private function checkPermission($template_name, $params, $user_id, $user_role) {
        // Admin có tất cả quyền
        if ($user_role === 'admin') {
            return true;
        }
        
        // Kiểm tra quyền write operations
        $template = $this->query_templates[$template_name];
        if (isset($template['type']) && $template['type'] === 'write') {
            if ($user_role !== 'admin' && $user_role !== 'manager') {
                // User thường chỉ được thao tác với dữ liệu của mình
                if (isset($params['user_id']) && $params['user_id'] != $user_id) {
                    return false;
                }
            }
        }
        
        // Kiểm tra quyền xem thông tin user khác
        $private_templates = ['get_user_by_id', 'list_user_highlights', 'list_user_reading_progress', 'user_reading_stats'];
        if (in_array($template_name, $private_templates)) {
            if (isset($params['user_id']) && $params['user_id'] != $user_id && $user_role !== 'admin') {
                return false;
            }
        }
        
        return true;
    }

    /**
     * Xử lý kết quả query
     */
    private function processResult($stmt, $template) {
        switch ($template['return_type']) {
            case 'single':
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                return $result ?: null;
                
            case 'multiple':
                return $stmt->fetchAll(PDO::FETCH_ASSOC);
                
            case 'affected_rows':
                return $stmt->rowCount();
                
            default:
                return $stmt->fetchAll(PDO::FETCH_ASSOC);
        }
    }

    /**
     * Tạo cache key
     */
    private function generateCacheKey($template_name, $params) {
        return $template_name . '_' . md5(serialize($params));
    }

    /**
     * Clear cache
     */
    public function clearCache($pattern = null) {
        if ($pattern === null) {
            $this->cache = [];
        } else {
            foreach ($this->cache as $key => $value) {
                if (strpos($key, $pattern) === 0) {
                    unset($this->cache[$key]);
                }
            }
        }
    }

    /**
     * Lấy danh sách templates có sẵn
     */
    public function getAvailableTemplates() {
        return array_keys($this->query_templates);
    }

    /**
     * Thực hiện multiple queries trong transaction
     */
    public function executeTransaction($queries, $user_id, $user_role = 'user') {
        $this->conn->beginTransaction();
        
        try {
            $results = [];
            
            foreach ($queries as $query) {
                $template_name = $query['template'];
                $params = $query['params'] ?? [];
                
                $result = $this->execute($template_name, $params, $user_id, $user_role);
                $results[] = [
                    'template' => $template_name,
                    'result' => $result,
                    'params' => $params
                ];
            }
            
            $this->conn->commit();
            return $results;
            
        } catch (Exception $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Count total records cho pagination
     */
    public function executeCount($template_name, $params = []) {
        if (!isset($this->query_templates[$template_name])) {
            throw new Exception("Query template '{$template_name}' not found");
        }

        $template = $this->query_templates[$template_name];
        $sql = $template['sql'];
        
        // Convert sang count query
        $count_sql = preg_replace('/SELECT.*?FROM/i', 'SELECT COUNT(*) as total FROM', $sql);
        $count_sql = preg_replace('/ORDER BY.*$/i', '', $count_sql);
        $count_sql = preg_replace('/LIMIT.*$/i', '', $count_sql);
        
        $validated_params = $this->validateParams($template, $params);
        
        $stmt = $this->conn->prepare($count_sql);
        foreach ($validated_params as $key => $value) {
            if (strpos($count_sql, ':' . $key) !== false) {
                $stmt->bindValue(':' . $key, $value);
            }
        }
        
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return $result['total'] ?? 0;
    }
}

?>