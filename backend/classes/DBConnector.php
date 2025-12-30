<?php
/**
 * DBConnector - Kết nối và truy vấn CSDL triệt để cho AI WebDocSach
 * 
 * Mục tiêu: Kết nối MySQL với các hàm run_query, get_book_by_title và helper functions
 * Đảm bảo mọi câu trả lời đều dựa trên dữ liệu thật trong CSDL
 */

require_once __DIR__ . '/../config/Database.php';

class DBConnector {
    private $pdo;
    private $queryLog = [];
    
    public function __construct() {
        $database = new Database();
        $this->pdo = $database->getConnection();
    }
    
    /**
     * Core function: Run any SQL query
     */
    public function runQuery($sql, $params = []) {
        try {
            $startTime = microtime(true);
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($params);
            
            $endTime = microtime(true);
            $executionTime = ($endTime - $startTime) * 1000; // Convert to milliseconds
            
            // Log query for debugging
            $this->queryLog[] = [
                'sql' => $sql,
                'params' => $params,
                'execution_time_ms' => round($executionTime, 2),
                'timestamp' => date('Y-m-d H:i:s')
            ];
            
            return $stmt;
            
        } catch (PDOException $e) {
            error_log("DB Query Error: " . $e->getMessage() . " | SQL: " . $sql);
            throw new Exception("Database query failed: " . $e->getMessage());
        }
    }
    
    /**
     * Book-related queries
     */
    public function handleBookQuery($analysis) {
        $entities = $analysis['entities'];
        $actions = $analysis['actions'];
        
        // Handle list books query type
        if (isset($entities['query_type']) && $entities['query_type'] === 'list_books') {
            return $this->getAllBooks();
        }
        
        // Handle search books query type (force search)
        if (isset($entities['query_type']) && $entities['query_type'] === 'search_books') {
            $keyword = $entities['search_keyword'] ?? '';
            
            // For specific category queries, use exact category match
            if (in_array($keyword, ['đầu tư', 'd?u tu', 'dau tu', 'investment'])) {
                return $this->searchBooksByKeyword($keyword, 'Đầu tư');
            }
            
            if (in_array($keyword, ['văn học', 'v?n h?c', 'van hoc', 'literature', 's?ch v? van h?c', 'sach ve van hoc'])) {
                return $this->searchBooksByKeyword($keyword, 'Văn học');
            }
            
            if (in_array($keyword, ['tiểu thuyết', 'ti?u thuy?t', 'tieu thuyet', 'novel', 's?ch v? ti?u thuy?t', 'sach ve tieu thuyet'])) {
                return $this->searchBooksByKeyword($keyword, 'Tiểu thuyết');
            }
            
            // Handle list all books requests
            if (in_array($keyword, ['list_all', 'all_books', 'những sách có trong thư viện', 'nh?ng s?ch có trong th? vi?n', 'danh sách sách trong thư viện', 'danh s?ch s?ch trong th? vi?n', 'liệt kê tất cả sách', 'li?t kê t?t c? s?ch', 'sách nào có trong thư viện', 's?ch nào có trong th? vi?n'])) {
                return $this->getAllBooks();
            }
            
            // For other keywords, use general search
            return $this->searchBooksByKeyword($keyword);
        }
        
        // If we have extracted book title, search for it
        if (isset($entities['book_title'])) {
            $result = $this->getBookByTitle($entities['book_title']);
            
            // Check if this is asking for CONTENT/DESCRIPTION specifically
            if (isset($entities['query_type']) && $entities['query_type'] === 'book_description' && $result['success']) {
                $book = $result['data'][0];
                // CHỈ trả lời nội dung từ database, không thêm thông tin khác
                $content = !empty($book['description']) ? trim($book['description']) : "Không có mô tả trong hệ thống.";
                return [
                    'success' => true,
                    'message' => $content,
                    'source' => 'book_content_query',
                    'data' => $result['data'],
                    'strict_database_only' => true
                ];
            }
            
            // If this is asking for author info, format response accordingly
            if (isset($entities['query_type']) && $entities['query_type'] === 'author_of_book' && $result['success']) {
                $book = $result['data'][0];
                return [
                    'success' => true,
                    'message' => $book['author'],
                    'source' => 'book_author_query',
                    'data' => $book
                ];
            }
            
            // If this is asking for publisher info, format response accordingly
            if (isset($entities['query_type']) && $entities['query_type'] === 'publisher_of_book' && $result['success']) {
                $book = $result['data'][0];
                $publisher = !empty($book['publisher']) ? $book['publisher'] : "Không có thông tin nhà xuất bản";
                return [
                    'success' => true,
                    'message' => "' {$book['title']} ' được xuất bản bởi {$publisher}.",
                    'source' => 'book_publisher_query',
                    'data' => $book
                ];
            }
            
            // If this is asking for page count, format response accordingly
            if (isset($entities['query_type']) && $entities['query_type'] === 'book_pages' && $result['success']) {
                $book = $result['data'][0];
                
                // Check if this was a fuzzy match
                if (isset($result['fuzzy_match']) && $result['fuzzy_match']) {
                    $originalTitle = $entities['book_title'];
                    $foundTitle = $book['title'];
                    
                    // Check similarity - if very close, give direct answer
                    $similarity = 0;
                    similar_text(strtolower($originalTitle), strtolower($foundTitle), $similarity);
                    
                    if ($similarity > 80) {
                        // Very similar - give direct answer
                        if (!empty($book['total_pages'])) {
                            $message = "' {$book['title']} ' có {$book['total_pages']} trang.";
                        } else {
                            $message = "' {$book['title']} ' không có thông tin về số trang.";
                        }
                    } else {
                        // Not very similar - suggest
                        if (!empty($book['total_pages'])) {
                            $message = "Không tìm thấy sách tên '$originalTitle'. Có phải bạn muốn hỏi về ' {$book['title']} '? Sách này có {$book['total_pages']} trang.";
                        } else {
                            $message = "Không tìm thấy sách tên '$originalTitle'. Có phải bạn muốn hỏi về ' {$book['title']} '? Sách này không có thông tin về số trang.";
                        }
                    }
                } else {
                    if (!empty($book['total_pages'])) {
                        $message = "' {$book['title']} ' có {$book['total_pages']} trang.";
                    } else {
                        $message = "' {$book['title']} ' không có thông tin về số trang.";
                    }
                }
                
                return [
                    'success' => true,
                    'message' => $message,
                    'source' => 'book_pages_query',
                    'data' => $book
                ];
            }
            return $result;
        }
        
        // If we have extracted author, search by author
        if (isset($entities['author'])) {
            return $this->getBooksByAuthor($entities['author']);
        }
        
        // If message contains specific book names, try to extract them
        $originalMessage = $analysis['original_message'] ?? '';
        if (!empty($originalMessage)) {
            // Extract common book titles
            if (preg_match('/clean\s*code/i', $originalMessage)) {
                return $this->getBookByTitle('Clean Code');
            }
            if (preg_match('/java/i', $originalMessage)) {
                return $this->getBookByTitle('Java');
            }
            if (preg_match('/python/i', $originalMessage)) {
                return $this->getBookByTitle('Python');
            }
        }
        
        // List all books if asking for list
        if (in_array('list', $actions)) {
            return $this->getAllBooks();
        }
        
        // Default: return popular books
        return $this->getPopularBooks();
    }
    
    public function getBookByTitle($title) {
        // First try BINARY exact match (case and accent sensitive)
        $sqlExact = "SELECT b.*, 
                            COUNT(rs.id) as total_readers,
                            (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = b.id) as chapter_count
                     FROM books b 
                     LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                     WHERE BINARY b.title = BINARY ? AND b.is_active = 1 
                     GROUP BY b.id 
                     ORDER BY total_readers DESC 
                     LIMIT 1";
        
        $stmtExact = $this->runQuery($sqlExact, [$title]);
        $exactBooks = $stmtExact->fetchAll(PDO::FETCH_ASSOC);
        
        if (!empty($exactBooks)) {
            return [
                'success' => true,
                'message' => "Tìm thấy sách chính xác:",
                'data' => $exactBooks
            ];
        }
        
        // If no exact match, try fuzzy search with LIKE
        $sql = "SELECT b.*, 
                       COUNT(rs.id) as total_readers,
                       (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = b.id) as chapter_count
                FROM books b 
                LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                WHERE b.title LIKE ? AND b.is_active = 1 
                GROUP BY b.id 
                ORDER BY total_readers DESC 
                LIMIT 5";
        
        $stmt = $this->runQuery($sql, ["%$title%"]);
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($books)) {
            return [
                'success' => false,
                'message' => "Xin lỗi, tôi không tìm thấy cuốn sách có tên '$title' trong cơ sở dữ liệu WebDocSach.",
                'data' => [],
                'suggestion' => 'Bạn có thể tìm kiếm sách khác trong thư viện của chúng tôi.'
            ];
        }
        
        // Return fuzzy matches with clarification
        return [
            'success' => true,
            'message' => "Không tìm thấy sách tên chính xác '$title'. Có phải bạn muốn hỏi về '{$books[0]['title']}'?",
            'data' => $books,
            'fuzzy_match' => true
        ];
    }
    
    public function getBooksByAuthor($author) {
        $sql = "SELECT b.*, COUNT(rs.id) as total_readers 
                FROM books b 
                LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                WHERE b.author LIKE ? AND b.is_active = 1 
                GROUP BY b.id 
                ORDER BY total_readers DESC";
        
        $stmt = $this->runQuery($sql, ["%$author%"]);
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($books)) {
            return [
                'success' => false,
                'message' => "Không tìm thấy sách của tác giả '$author' trong hệ thống.",
                'data' => []
            ];
        }
        
        return [
            'success' => true,
            'message' => "Tìm thấy " . count($books) . " sách của $author:",
            'data' => $books
        ];
    }
    
    public function getAllBooks($limit = 50) {
        $sql = "SELECT b.*, 
                       COUNT(rs.id) as total_readers
                FROM books b 
                LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                WHERE b.is_active = 1 
                GROUP BY b.id 
                ORDER BY b.created_at DESC 
                LIMIT ?";
        
        $stmt = $this->runQuery($sql, [$limit]);
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Danh sách " . count($books) . " sách trong thư viện:",
            'data' => $books
        ];
    }
    
    public function getPopularBooks($limit = 10) {
        $sql = "SELECT b.*, 
                       COUNT(rs.id) as total_readers
                FROM books b 
                LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                WHERE b.is_active = 1 
                GROUP BY b.id 
                ORDER BY total_readers DESC 
                LIMIT ?";
        
        $stmt = $this->runQuery($sql, [$limit]);
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Top " . count($books) . " sách phổ biến:",
            'data' => $books
        ];
    }
    
    /**
     * User-related queries
     */
    public function handleUserQuery($analysis) {
        $entities = $analysis['entities'];
        $actions = $analysis['actions'];
        
        if (isset($entities['username'])) {
            return $this->getUserByUsername($entities['username']);
        }
        
        if (in_array('list', $actions)) {
            return $this->getAllUsers();
        }
        
        return $this->getUserStats();
    }
    
    public function getUserByUsername($username) {
        $sql = "SELECT u.*, 
                       COUNT(DISTINCT rs.book_id) as books_read,
                       COUNT(DISTINCT c.id) as comments_count
                FROM users u 
                LEFT JOIN reading_sessions rs ON u.id = rs.user_id 
                LEFT JOIN comments c ON u.id = c.user_id 
                WHERE u.username LIKE ? OR u.full_name LIKE ?
                GROUP BY u.id";
        
        $stmt = $this->runQuery($sql, ["%$username%", "%$username%"]);
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($users)) {
            return [
                'success' => false,
                'message' => "Không tìm thấy người dùng '$username' trong hệ thống.",
                'data' => []
            ];
        }
        
        return [
            'success' => true,
            'message' => "Thông tin người dùng:",
            'data' => $users
        ];
    }
    
    public function getAllUsers($limit = 50) {
        $sql = "SELECT u.username, u.full_name, u.email, u.created_at,
                       COUNT(DISTINCT rs.book_id) as books_read
                FROM users u 
                LEFT JOIN reading_sessions rs ON u.id = rs.user_id 
                GROUP BY u.id 
                ORDER BY books_read DESC, u.created_at DESC 
                LIMIT ?";
        
        $stmt = $this->runQuery($sql, [$limit]);
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Danh sách " . count($users) . " người dùng:",
            'data' => $users
        ];
    }
    
    public function getUserStats() {
        $sql = "SELECT 
                    COUNT(*) as total_users,
                    COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as new_users_30d,
                    COUNT(CASE WHEN last_login >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as active_users_7d
                FROM users";
        
        $stmt = $this->runQuery($sql);
        $stats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Thống kê người dùng:",
            'data' => $stats
        ];
    }
    
    /**
     * Reading session queries
     */
    public function handleReadingSessionQuery($analysis) {
        $entities = $analysis['entities'];
        $actions = $actions['actions'];
        
        // Implementation depends on specific reading session needs
        return $this->getReadingStats();
    }
    
    public function getReadingStats() {
        $sql = "SELECT 
                    COUNT(DISTINCT rs.user_id) as total_readers,
                    COUNT(DISTINCT rs.book_id) as books_being_read,
                    AVG(rs.progress_percentage) as avg_progress
                FROM reading_sessions rs 
                WHERE rs.progress_percentage > 0";
        
        $stmt = $this->runQuery($sql);
        $stats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Thống kê hoạt động đọc:",
            'data' => $stats
        ];
    }
    
    /**
     * Comment/Review queries
     */
    public function handleCommentQuery($analysis) {
        return $this->getRecentComments();
    }
    
    public function getRecentComments($limit = 10) {
        $sql = "SELECT c.*, u.username, b.title as book_title 
                FROM comments c 
                JOIN users u ON c.user_id = u.id 
                JOIN books b ON c.book_id = b.id 
                ORDER BY c.created_at DESC 
                LIMIT ?";
        
        $stmt = $this->runQuery($sql, [$limit]);
        $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => count($comments) . " bình luận gần đây:",
            'data' => $comments
        ];
    }
    
    /**
     * Stats queries
     */
    public function handleStatsQuery($analysis) {
        return $this->getSystemStats();
    }
    
    public function getSystemStats() {
        $sql = "SELECT 
                    (SELECT COUNT(*) FROM books WHERE is_active = 1) as total_books,
                    (SELECT COUNT(*) FROM users) as total_users,
                    (SELECT COUNT(*) FROM comments) as total_comments,
                    (SELECT COUNT(DISTINCT user_id) FROM reading_sessions) as active_readers";
        
        $stmt = $this->runQuery($sql);
        $stats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return [
            'success' => true,
            'message' => "Thống kê tổng quan hệ thống:",
            'data' => $stats
        ];
    }
    
    /**
     * Generate FULL content response for book queries
     */
    private function generateBookContentResponse($book) {
        // Full detailed response with complete content
        $response = "📖 **{$book['title']}** của {$book['author']}\n\n";
        
        // CHỈ dùng description có sẵn trong database - KHÔNG generate content
        if (!empty($book['description'])) {
            $response .= "📝 **Nội dung:** " . trim($book['description']) . "\n\n";
        }
        
        // Add additional info
        if (!empty($book['total_pages'])) {
            $response .= "� **Số trang:** {$book['total_pages']} trang\n";
        }
        
        if (!empty($book['categories'])) {
            $response .= "🏷️ **Thể loại:** {$book['categories']}\n";
        }
        
        if (!empty($book['publish_year'])) {
            $response .= "📅 **Năm xuất bản:** {$book['publish_year']}\n";
        }
        
        return trim($response);
    }
    
    private function generateFullContentByCategory($book) {
        $title = strtolower($book['title']);
        
        // Specific book content - FULL DETAILED VERSION
        if (strpos($title, 'nghĩ giàu làm giàu') !== false) {
            return "Cuốn sách kinh điển về tài chính cá nhân và tư duy làm giàu. Napoleon Hill đã nghiên cứu hơn 500 triệu phú thành công và rút ra 13 nguyên tắc vàng để đạt được thành công tài chính:\n\n" .
                   "1. **Khao khát mãnh liệt** - Phải có mong muốn cháy bỏng để thành công\n" .
                   "2. **Đức tin** - Tin tưởng vào khả năng của bản thân\n" .
                   "3. **Tự gợi ý** - Lập trình tiềm thức tích cực\n" .
                   "4. **Kiến thức chuyên môn** - Học hỏi và phát triển kỹ năng\n" .
                   "5. **Trí tưởng tượng** - Sáng tạo và đổi mới\n" .
                   "6. **Lập kế hoạch có tổ chức** - Hành động có hệ thống\n" .
                   "7. **Ra quyết định** - Quyết đoán và nhanh chóng\n" .
                   "8. **Kiên trì** - Không bỏ cuộc trước khó khăn\n" .
                   "9. **Sức mạnh Master Mind** - Hợp tác với những người thành công\n" .
                   "10. **Chuyển hóa năng lượng tình dục** - Sử dụng năng lượng sáng tạo\n" .
                   "11. **Tiềm thức** - Khai thác sức mạnh tâm linh\n" .
                   "12. **Não bộ** - Phát triển trí tuệ và tư duy\n" .
                   "13. **Giác quan thứ sáu** - Trực giác và cảm nhận\n\n" .
                   "Cuốn sách không chỉ dạy cách kiếm tiền mà còn hướng dẫn cách thay đổi tư duy, xây dựng mục tiêu rõ ràng và phát triển thói quen của người giàu có.";
        }
        
        if (strpos($title, 'tôi tài giỏi') !== false) {
            return "Cuốn sách phát triển bản thân toàn diện của Adam Khoo - từ một học sinh yếu kém trở thành triệu phú trẻ tuổi. Cuốn sách chia sẻ:\n\n" .
                   "**Phần 1: Tâm lý học thành công**\n" .
                   "- Cách thay đổi niềm tin hạn chế\n" .
                   "- Xây dựng tự tin và động lực\n" .
                   "- Quản lý cảm xúc và áp lực\n\n" .
                   "**Phần 2: Kỹ năng học tập hiệu quả**\n" .
                   "- Phương pháp ghi nhớ siêu tốc\n" .
                   "- Kỹ thuật đọc nhanh và hiểu sâu\n" .
                   "- Cách tổ chức thời gian học tập\n\n" .
                   "**Phần 3: Phát triển tư duy**\n" .
                   "- Tư duy tích cực và sáng tạo\n" .
                   "- Kỹ năng giải quyết vấn đề\n" .
                   "- Lập kế hoạch và đặt mục tiêu\n\n" .
                   "**Phần 4: Thành công trong sự nghiệp**\n" .
                   "- Kỹ năng lãnh đạo và giao tiếp\n" .
                   "- Xây dựng mạng lưới quan hệ\n" .
                   "- Tư duy kinh doanh và đầu tư\n\n" .
                   "Cuốn sách kết hợp lý thuyết khoa học với kinh nghiệm thực tế, cung cấp công cụ cụ thể để độc giả có thể áp dụng ngay vào cuộc sống.";
        }
        
        if (strpos($title, 'sapiens') !== false) {
            return "Cuốn sách bán chạy toàn cầu khám phá lịch sử loài người qua ba cuộc cách mạng lớn:\n\n" .
                   "**1. Cách mạng Nhận thức (70,000 năm trước)**\n" .
                   "- Sự ra đời của ngôn ngữ và văn hóa\n" .
                   "- Khả năng hợp tác quy mô lớn\n" .
                   "- Sự phát triển của tôn giáo và thần thoại\n\n" .
                   "**2. Cách mạng Nông nghiệp (12,000 năm trước)**\n" .
                   "- Từ săn bắt hái lượm đến trồng trọt\n" .
                   "- Sự hình thành văn minh và thành phố\n" .
                   "- Phân tầng xã hội và bất bình đẳng\n\n" .
                   "**3. Cách mạng Khoa học (500 năm trước)**\n" .
                   "- Phát triển khoa học và công nghệ\n" .
                   "- Chủ nghĩa tư bản và đế quốc\n" .
                   "- Toàn cầu hóa và hiện đại hóa\n\n" .
                   "Harari phân tích cách loài người từ một loài khỉ bình thường trở thành chủ tể hành tinh, đồng thời đặt ra những câu hỏi sâu sắc về tương lai của nhân loại trong thời đại trí tuệ nhân tạo và sinh học tổng hợp.";
        }
        
        if (strpos($title, 'đắc nhân tâm') !== false || strpos($title, 'Đắc nhân tâm') !== false) {
            return "Cuốn sách kinh điển về nghệ thuật giao tiếp và ứng xử, được xem là 'Kinh thánh' của kỹ năng mềm. Dale Carnegie chia sẻ:\n\n" .
                   "**Phần 1: Kỹ thuật ứng xử cơ bản**\n" .
                   "- Không phê bình, chỉ trích hay than phiền\n" .
                   "- Thành thật khen ngợi và đánh giá cao\n" .
                   "- Khơi gợi mong muốn háo hức ở người khác\n\n" .
                   "**Phần 2: 6 cách để được mọi người yêu mến**\n" .
                   "- Quan tâm chân thành đến người khác\n" .
                   "- Mỉm cười và lắng nghe tích cực\n" .
                   "- Ghi nhớ và gọi tên người khác\n" .
                   "- Khuyến khích người khác nói về bản thân\n\n" .
                   "**Phần 3: 12 cách thuyết phục**\n" .
                   "- Tránh tranh cãi và thừa nhận sai lầm\n" .
                   "- Tôn trọng ý kiến của người khác\n" .
                   "- Đặt câu hỏi thay vì ra lệnh trực tiếp\n\n" .
                   "**Phần 4: Làm thế nào để thay đổi con người**\n" .
                   "- Bắt đầu bằng lời khen và đánh giá cao\n" .
                   "- Chỉ ra lỗi lầm một cách gián tiếp\n" .
                   "- Khuyến khích và tạo động lực cho người khác\n\n" .
                   "Cuốn sách cung cấp những nguyên tắc vượt thời gian để xây dựng mối quan hệ tốt và thành công trong cuộc sống.";
        }
        
        if (strpos($title, 'nhà giả kim') !== false) {
            return "Tiểu thuyết triết lý nổi tiếng của Paulo Coelho kể về hành trình tâm linh của chàng trai chăn cừu Santiago:\n\n" .
                   "**Câu chuyện chính:**\n" .
                   "Santiago, một chàng trai chăn cừu ở Andalusia, liên tục nằm mơ về kho báu ở chân kim tự tháp Ai Cập. Sau khi gặp một thầy bói già, cậu quyết định bán đàn cừu và lên đường tìm kiếm kho báu.\n\n" .
                   "**Những nhân vật quan trọng:**\n" .
                   "- **Melchizedek** - Vị vua Salem dạy về 'Định mệnh cá nhân'\n" .
                   "- **Nhà giả kim** - Bậc thầy dạy Santiago về triết lý sống\n" .
                   "- **Fatima** - Cô gái sa mạc, tình yêu của Santiago\n\n" .
                   "**Những bài học sâu sắc:**\n" .
                   "- **Định mệnh cá nhân (Personal Legend)**: Mỗi người đều có sứ mệnh riêng trong cuộc đời\n" .
                   "- **Hồn của thế giới**: Vạn vật đều kết nối với nhau\n" .
                   "- **Ngôn ngữ không lời**: Giao tiếp bằng trái tim\n" .
                   "- **Dấu hiệu và điềm báo**: Vũ trụ luôn đưa ra tín hiệu hướng dẫn\n\n" .
                   "**Thông điệp chính:**\n" .
                   "Kho báu thực sự không phải là vàng bạc mà là hành trình khám phá bản thân. Khi ta thực sự khao khát điều gì đó, cả vũ trụ sẽ giúp ta thực hiện ước mơ. Cuốn sách khuyến khích độc giả theo đuổi ước mơ, lắng nghe trái tim và tin tưởng vào hành trình của mình.";
        }
        
        if (strpos($title, 'clean code') !== false) {
            return "Cuốn sách kinh điển về lập trình chuyên nghiệp của Robert C. Martin (Uncle Bob), hướng dẫn cách viết code sạch và bảo trì:\n\n" .
                   "**Phần 1: Clean Code là gì?**\n" .
                   "- Định nghĩa code sạch từ các chuyên gia\n" .
                   "- Tầm quan trọng của code quality\n" .
                   "- Chi phí của bad code\n\n" .
                   "**Phần 2: Meaningful Names**\n" .
                   "- Cách đặt tên biến, hàm, class có ý nghĩa\n" .
                   "- Tránh tên gây hiểu lầm\n" .
                   "- Sử dụng tên có thể phát âm và tìm kiếm\n\n" .
                   "**Phần 3: Functions**\n" .
                   "- Hàm nhỏ và chỉ làm một việc\n" .
                   "- Tránh side effects và duplicate code\n" .
                   "- Command Query Separation\n\n" .
                   "**Phần 4: Comments và Formatting**\n" .
                   "- Khi nào nên và không nên comment\n" .
                   "- Code tự document hóa\n" .
                   "- Vertical và horizontal formatting\n\n" .
                   "**Phần 5: Objects và Data Structures**\n" .
                   "- Law of Demeter\n" .
                   "- Data/Object Anti-Symmetry\n" .
                   "- Error handling strategies\n\n" .
                   "**Phần 6: Unit Tests và Classes**\n" .
                   "- Three Laws of TDD\n" .
                   "- Clean test code\n" .
                   "- Single Responsibility Principle\n\n" .
                   "**Phần 7: Systems và Emergence**\n" .
                   "- Dependency Injection\n" .
                   "- Scaling up và Cross-cutting concerns\n\n" .
                   "Cuốn sách cung cấp các nguyên tắc, patterns và thực hành tốt nhất để tạo ra code dễ đọc, dễ hiểu và dễ bảo trì.";
        }
        
        // Generic detailed content based on category
        $category = strtolower($book['categories'] ?? '');
        if (strpos($category, 'phát triển bản thân') !== false) {
            return "Cuốn sách phát triển bản thân toàn diện, cung cấp những kiến thức và phương pháp thực tế để:\n\n" .
                   "- Xây dựng tự tin và lòng tự trọng\n" .
                   "- Phát triển kỹ năng giao tiếp và lãnh đạo\n" .
                   "- Quản lý thời gian và năng suất hiệu quả\n" .
                   "- Đặt mục tiêu và lập kế hoạch thành công\n" .
                   "- Vượt qua khó khăn và thử thách\n" .
                   "- Xây dựng thói quen tích cực và lối sống khỏe mạnh\n\n" .
                   "Cuốn sách kết hợp lý thuyết tâm lý học với kinh nghiệm thực tế, giúp độc giả phát triển toàn diện và đạt được thành công trong cuộc sống.";
        }
        
        if (strpos($category, 'kinh doanh') !== false || strpos($category, 'tài chính') !== false) {
            return "Cuốn sách kinh doanh và tài chính chuyên sâu, cung cấp kiến thức về:\n\n" .
                   "- Chiến lược kinh doanh và quản lý doanh nghiệp\n" .
                   "- Phân tích tài chính và đầu tư thông minh\n" .
                   "- Marketing và bán hàng hiệu quả\n" .
                   "- Quản lý rủi ro và tài chính cá nhân\n" .
                   "- Phát triển tư duy kinh doanh và khởi nghiệp\n" .
                   "- Xây dựng và mở rộng thương hiệu\n\n" .
                   "Cuốn sách phù hợp cho doanh nhân, nhà quản lý và những ai muốn phát triển sự nghiệp trong lĩnh vực kinh tế.";
        }
        
        if (strpos($category, 'khoa học') !== false || strpos($category, 'công nghệ') !== false) {
            return "Cuốn sách khoa học và công nghệ chuyên môn, khám phá:\n\n" .
                   "- Những tiến bộ mới nhất trong lĩnh vực khoa học\n" .
                   "- Ứng dụng công nghệ trong cuộc sống và công việc\n" .
                   "- Phương pháp nghiên cứu và phát triển\n" .
                   "- Tác động của công nghệ đến xã hội và tương lai\n" .
                   "- Kiến thức chuyên môn sâu và thực tiễn\n" .
                   "- Hướng dẫn thực hành và case studies cụ thể\n\n" .
                   "Cuốn sách phù hợp cho các chuyên gia, sinh viên và những ai quan tâm đến sự phát triển của khoa học công nghệ.";
        }
        
        if (strpos($category, 'văn học') !== false) {
            return "Tác phẩm văn học với giá trị nghệ thuật cao, mang đến:\n\n" .
                   "- Câu chuyện hấp dẫn với nhân vật sống động\n" .
                   "- Thông điệp sâu sắc về cuộc sống và con người\n" .
                   "- Nghệ thuật sử dụng ngôn ngữ tinh tế\n" .
                   "- Phản ánh bối cảnh xã hội và lịch sử\n" .
                   "- Khám phá tâm lý và cảm xúc con người\n" .
                   "- Giá trị giáo dục và tư tưởng nhân văn\n\n" .
                   "Tác phẩm không chỉ mang tính giải trí mà còn góp phần nâng cao nhận thức và phát triển tâm hồn độc giả.";
        }
        
        return "Cuốn sách cung cấp kiến thức toàn diện và chuyên sâu về chủ đề {$book['title']}, với nội dung được nghiên cứu kỹ lưỡng và trình bày một cách dễ hiểu, phù hợp cho độc giả muốn tìm hiểu và phát triển trong lĩnh vực này.";
    }

    /**
     * Format response cho AI
     */
    public function formatResponseForAI($result) {
        // Bảo vệ: Nếu result null hoặc sai format
        if (!$result || !isset($result['success'])) {
            return "Đã xảy ra lỗi định dạng dữ liệu.";
        }

        if (!$result['success']) {
            return $result['message'] ?? "Không tìm thấy dữ liệu.";
        }
        
        // Nếu nguồn là content query thì trả về nguyên gốc
        if (isset($result['source']) && $result['source'] === 'book_content_query') {
            return $result['message'];
        }
        
        // For already formatted responses, return as is
        if (isset($result['formatted']) && $result['formatted']) {
            return $result['message'];
        }
        
        $data = $result['data'] ?? [];
        // [FIX] Đảm bảo message luôn là chuỗi, không được null
        $message = $result['message'] ?? "Kết quả tìm kiếm:"; 
        
        if (empty($data)) {
            return $message;
        }
        
        // Format danh sách
        if (isset($data[0]) && is_array($data[0])) {
            $formatted = $message . "\n\n";
            foreach ($data as $index => $item) {
                // Format từng dòng: "1. 'Tên sách' - Tác giả"
                $formatted .= ($index + 1) . ". " . $this->formatSingleItem($item) . "\n";
            }
            return trim($formatted); // [FIX] Luôn return string
        } else {
            // Format item lẻ
            return $message . "\n\n" . $this->formatSingleItem($data);
        }
    }
    
    /**
     * Format single item for display
     */
    private function formatSingleItem($item) {
        if (isset($item['title']) && isset($item['author'])) {
            // Book item
            return "' {$item['title']} ' - {$item['author']}";
        } elseif (isset($item['username'])) {
            // User item
            return "**{$item['username']}**";
        } elseif (is_array($item)) {
            // Generic array item
            $parts = [];
            foreach ($item as $key => $value) {
                if (!empty($value) && $key !== 'id') {
                    $parts[] = "$key: $value";
                }
            }
            return implode(', ', $parts);
        } else {
            // Simple value
            return (string)$item;
        }
    }
    
    /**
     * Get query execution log
     */
    public function getQueryLog() {
        return $this->queryLog;
    }
    
    /**
     * Handle recommendation queries
     */
    public function handleRecommendationQuery($analysis, $currentBook = null) {
        try {
            // [FIX] Handle contextual recommendations based on current book
            if ($currentBook) {
                // Find books similar to current book by category/author
                $sql = "SELECT b.*, COUNT(rs.id) as total_readers
                        FROM books b 
                        LEFT JOIN reading_sessions rs ON b.id = rs.book_id 
                        WHERE b.is_active = 1 
                        AND b.title != ?
                        AND (b.author = (SELECT author FROM books WHERE title = ? LIMIT 1)
                             OR b.categories LIKE (SELECT CONCAT('%', categories, '%') FROM books WHERE title = ? LIMIT 1))
                        GROUP BY b.id 
                        ORDER BY total_readers DESC 
                        LIMIT 5";
                
                $stmt = $this->runQuery($sql, [$currentBook, $currentBook, $currentBook]);
                $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
            } else {
                // No current book - check for topic-based recommendation
                $entities = $analysis['entities'];
                
                if (isset($entities['topic'])) {
                    $topic = $entities['topic'];
                    error_log("Searching for books with topic: $topic");
                    
                    // Search by category or keywords
                    return $this->searchBooksByKeyword($topic);
                }
                
                // If no specific topic, return popular books
                return $this->getPopularBooks();
            }
            
            if (empty($books)) {
                return [
                    'success' => false,
                    'message' => "Không tìm thấy sách tương tự với '$currentBook' trong thư viện.",
                    'data' => []
                ];
            }
            
            // Format response
            $message = "Các sách tương tự với ' $currentBook ':\n\n";
            foreach ($books as $index => $book) {
                $message .= ($index + 1) . ". ' {$book['title']} ' - {$book['author']}\n";
            }
            
            return [
                'success' => true,
                'message' => trim($message),
                'source' => 'book_recommendation_query',
                'data' => $books,
                'formatted' => true // Flag to skip additional formatting
            ];
            
        } catch (Exception $e) {
            error_log("Recommendation query error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => "Lỗi khi tìm sách tương tự.",
                'data' => []
            ];
        }
    }

    /**
     * Search books by keyword
     */
    public function searchBooksByKeyword($keywords, $exact_category = null) {
        try {
            if (empty($keywords)) {
                return $this->getAllBooks();
            }
            
            error_log("🔍 searchBooksByKeyword: keywords='$keywords', exact_category='$exact_category'");
            
            // Base query
            $sql = "SELECT * FROM books WHERE 1=1";
            $params = [];
            
            // Add category filter if specified
            if ($exact_category) {
                $sql .= " AND categories = ?";
                $params[] = $exact_category;
                error_log("🔍 Using exact_category filter: $exact_category");
                // For exact category search, don't add keyword restrictions
            } else {
                // Add keyword search only if no exact category specified
                $sql .= " AND (title LIKE ? OR author LIKE ? OR description LIKE ? OR categories LIKE ?)";
                $keywordParam = "%{$keywords}%";
                $params[] = $keywordParam;
                $params[] = $keywordParam;
                $params[] = $keywordParam;
                $params[] = $keywordParam;
                error_log("🔍 Using general search with LIKE: $keywordParam");
            }
            
            $sql .= " ORDER BY title";
            
            error_log("🔍 SQL: $sql");
            error_log("🔍 Params: " . json_encode($params));
            
            $stmt = $this->runQuery($sql, $params);
            $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            error_log("🔍 Found " . count($books) . " books");
            foreach ($books as $book) {
                error_log("   - ID {$book['id']}: {$book['title']} (categories: {$book['categories']})");
            }
            
            return [
                'success' => true,
                'data' => $books,
                'message' => count($books) . " sách tìm thấy"
            ];
            
        } catch (Exception $e) {
            error_log("Book search error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => "Lỗi tìm kiếm sách.",
                'data' => []
            ];
        }
    }

    /**
     * Lấy số lượng bình luận của một cuốn sách cụ thể
     */
    public function getCommentCountByBook($bookTitle) {
        // Tìm sách trước để lấy ID
        $bookResult = $this->getBookByTitle($bookTitle);
        
        if (!$bookResult['success'] || empty($bookResult['data'])) {
            return [
                'success' => false,
                'message' => "Không tìm thấy sách."
            ];
        }
        
        // Lấy ID sách (xử lý cả trường hợp mảng hoặc object)
        $book = is_array($bookResult['data']) ? $bookResult['data'][0] : $bookResult['data'];
        $bookId = $book['id'];
        $bookTitleReal = $book['title'];
        
        // Đếm comment
        $sql = "SELECT COUNT(*) as count FROM comments WHERE book_id = ?";
        $stmt = $this->runQuery($sql, [$bookId]);
        $count = $stmt->fetchColumn();
        
        return [
            'success' => true,
            'message' => "Cuốn sách '$bookTitleReal' hiện có $count bình luận.",
            'data' => ['count' => $count, 'book' => $bookTitleReal]
        ];
    }

    /**
     * Clear query log
     */
    public function clearQueryLog() {
        $this->queryLog = [];
    }
}
?>