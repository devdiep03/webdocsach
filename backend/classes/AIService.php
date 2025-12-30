<?php
/**
 * Enhanced AI Service - Tích hợp tất cả components AI
 * Web Đọc Sách AI - Backend
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/AI/IntentClassifier.php';
require_once __DIR__ . '/AI/QueryBroker.php';
require_once __DIR__ . '/AI/StructuredRetriever.php';
require_once __DIR__ . '/AI/VectorRetriever.php';
require_once __DIR__ . '/AI/PermissionManager.php';
require_once __DIR__ . '/AI/ResponseSynthesizer.php';
require_once __DIR__ . '/AI/AuditLogger.php';
require_once __DIR__ . '/AI/AIProactiveReminder.php';

class AIService {
    private $conn;
    private $api_key;
    private $model;
    private $api_url;
    
    // AI Components
    private $intent_classifier;
    private $query_broker;
    private $structured_retriever;
    private $vector_retriever;
    private $permission_manager;
    private $response_synthesizer;
    private $audit_logger;
    private $proactive_reminder;
    
    // Session management
    private $session_id;
    private $user_id;
    private $user_role;
    
    // Rate limiting
    private $rate_limits = [
        'queries_per_minute' => 30,
        'queries_per_hour' => 100,
        'complex_queries_per_hour' => 10
    ];
    
    public function __construct($db, $user_id = null, $session_id = null) {
        $this->conn = $db;
        $this->api_key = OPENAI_API_KEY;
        $this->model = OPENAI_MODEL;
        $this->api_url = OPENAI_API_URL;
        
        // Initialize components
        $this->initializeComponents();
        
        // Setup session
        $this->setupSession($user_id, $session_id);
    }

    
    /**
     * Initialize all AI components
     */
    private function initializeComponents() {
        $this->intent_classifier = new IntentClassifier();
        $this->query_broker = new QueryBroker($this->conn);
        $this->structured_retriever = new StructuredRetriever($this->conn);
        $this->vector_retriever = new VectorRetriever($this->conn, $this->api_key);
        $this->permission_manager = new PermissionManager($this->conn);
        $this->response_synthesizer = new ResponseSynthesizer($this->conn, $this->api_key);
        $this->audit_logger = new AuditLogger($this->conn);
        $this->proactive_reminder = new AIProactiveReminder($this->conn);
    }
    
    /**
     * Setup user session
     */
    private function setupSession($user_id = null, $session_id = null) {
        $this->user_id = $user_id;
        $this->session_id = $session_id ?: $this->audit_logger->getCurrentSession();
        
        if ($user_id) {
            $this->user_role = $this->permission_manager->getUserRole($user_id);
        } else {
            $this->user_role = PermissionManager::ROLE_GUEST;
        }
        
        // Start session if new
        if (!$session_id) {
            $this->session_id = $this->audit_logger->startSession($this->user_id, $this->user_role);
        }
    }
    
    /**
     * MAIN METHOD: Process AI query với luồng xử lý hoàn chỉnh
     */
    public function processQuery($user_text, $context = []) {
        $start_time = microtime(true);
        
        try {
            // 1. Rate limiting check
            $this->checkRateLimit();
            
            // 1.2. Handle greeting messages early
            $trimmed_text = trim($user_text);
            if (preg_match('/^(xin chào|chào|hello|hi|hey|chào bạn|xin chao|chao)\s*[!.]?\s*$/ui', $trimmed_text)) {
                return [
                    'status' => 'success',
                    'message' => "Xin chào! Tôi là BookMind AI của WebDocSach - trợ lý thông minh giúp bạn khám phá thế giới sách.\n\nTôi có thể:\n• Tìm kiếm sách theo tên hoặc tác giả\n• Giới thiệu thông tin chi tiết về sách\n• Hỗ trợ việc đọc và ghi chú\n• Trả lời câu hỏi về nội dung\n\nBạn cần tìm cuốn sách nào hôm nay?",
                    'source' => 'greeting',
                    'execution_time' => round((microtime(true) - $start_time) * 1000)
                ];
            }
            
            // 1.3. Handle thank you messages
            if (preg_match('/^(cảm ơn|cám ơn|cam on|cam ơn|thanks|thank you|thanks you)\s*[!.]?\s*$/ui', $trimmed_text)) {
                return [
                    'status' => 'success',
                    'message' => "Rất vui được giúp bạn! Nếu có thắc mắc gì khác về sách hoặc WebDocSach, đừng ngần ngại hỏi nhé. 📚",
                    'source' => 'gratitude',
                    'execution_time' => round((microtime(true) - $start_time) * 1000)
                ];
            }
            
            // 1.3.4. Handle general book recommendation (no specific category)
            if (preg_match('/^(gợi ý|goi y|đề xuất|de xuat|recommend|giới thiệu|gioi thieu)\s+(đọc\s+)?sách(\s+(cho|dành cho|for)\s+(tôi|mình|me|tao))?\s*[!?.]?\s*$/ui', $trimmed_text) ||
                preg_match('/^(gợi ý|goi y|đề xuất|de xuat|recommend)\s+(cho\s+tôi\s+|cho\s+mình\s+|for\s+me\s+|me\s+)?(vài|một số|mấy|some|a)?\s*(cuốn\s+)?sách/ui', $trimmed_text) ||
                preg_match('/^recommend\s+(me\s+)?a\s+book/i', $trimmed_text)) {
                
                // Get top rated books across all categories
                $sql = "SELECT b.id, b.title, b.author, b.categories, b.description, b.total_pages, b.average_rating,
                               COUNT(DISTINCT c.id) as chapter_count
                        FROM books b
                        LEFT JOIN book_chapters c ON b.id = c.book_id
                        GROUP BY b.id
                        ORDER BY b.average_rating DESC, b.total_views DESC 
                        LIMIT 5";
                
                if ($this->conn instanceof PDO) {
                    $stmt = $this->conn->query($sql);
                    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $result = $this->conn->query($sql);
                    $books = $result->fetch_all(MYSQLI_ASSOC);
                }
                
                if (count($books) > 0) {
                    // Save first book to context
                    $firstBook = $books[0];
                    $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                    $contextData = [
                        'id' => $firstBook['id'],
                        'title' => $firstBook['title'],
                        'author' => $firstBook['author'],
                        'description' => $firstBook['description'],
                        'chapter_count' => $firstBook['chapter_count'],
                        'total_pages' => $firstBook['total_pages'],
                        'categories' => $firstBook['categories'],
                        'timestamp' => time()
                    ];
                    @file_put_contents($contextFile, json_encode($contextData));
                    
                    $message = "📚 **Gợi ý sách hay cho bạn:**\n\n";
                    foreach ($books as $book) {
                        $rating = number_format($book['average_rating'], 1);
                        $message .= "🌟 **{$book['title']}** - {$book['author']}\n";
                        $message .= "   ⭐ Đánh giá: {$rating}/5 | 📖 Thể loại: {$book['categories']}\n\n";
                    }
                    $message .= "Bạn muốn biết thêm thông tin về cuốn nào?";
                    
                    return [
                        'status' => 'success',
                        'message' => $message,
                        'source' => 'general_book_recommendation',
                        'data' => $books,
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                } else {
                    return [
                        'status' => 'success',
                        'message' => "Xin lỗi, hiện tại thư viện chưa có sách nào. Vui lòng thêm sách vào hệ thống. 📚",
                        'source' => 'no_books',
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                }
            }
            
            // 1.3.5. Handle book recommendation by category (but NOT if asking about "this book" = "sách này")
            if (!preg_match('/(sách này|sach nay|cuốn này|cuon nay)/ui', $trimmed_text) && 
                (preg_match('/(gợi ý|goi y|đề xuất|de xuat|recommend|tìm|tim|có sách|co sach|có cuốn|co cuon).+(về|ve|thuộc|thuoc|thể loại|the loai|chủ đề|chu de)/ui', $trimmed_text) ||
                 preg_match('/(sách|cuốn).+(về|ve|thuộc|thuoc|thể loại|the loai|trinh thám|trinh tham|phiêu lưu|phieu luu|tình cảm|tinh cam|kinh dị|kinh di|khoa học|khoa hoc)/ui', $trimmed_text))) {
                
                // Extract category from query
                $category = null;
                if (preg_match('/(trinh thám|trinh tham|detective)/ui', $trimmed_text)) $category = 'Trinh thám';
                elseif (preg_match('/(phiêu lưu|phieu luu|adventure)/ui', $trimmed_text)) $category = 'Phiêu lưu';
                elseif (preg_match('/(tình cảm|tinh cam|romance|lãng mạn|lang man)/ui', $trimmed_text)) $category = 'Tình cảm';
                elseif (preg_match('/(kinh dị|kinh di|horror)/ui', $trimmed_text)) $category = 'Kinh dị';
                elseif (preg_match('/(khoa học|khoa hoc|science)/ui', $trimmed_text)) $category = 'Khoa học';
                elseif (preg_match('/(tiểu thuyết|tieu thuyet|novel)/ui', $trimmed_text)) $category = 'Tiểu thuyết';
                elseif (preg_match('/(thiếu nhi|thieu nhi|children)/ui', $trimmed_text)) $category = 'Thiếu nhi';
                elseif (preg_match('/(văn học|van hoc|literature)/ui', $trimmed_text)) $category = 'Văn học';
                elseif (preg_match('/(lịch sử|lich su|history)/ui', $trimmed_text)) $category = 'Lịch sử';
                elseif (preg_match('/(đầu tư|dau tu|investment)\b/ui', $trimmed_text)) $category = 'Đầu tư';
                elseif (preg_match('/(kinh doanh|kinh te|tài chính|tai chinh|business|finance)/ui', $trimmed_text)) $category = 'Kinh doanh – tài chính';
                elseif (preg_match('/\b(kinh tế|kinh te|economy)\b/ui', $trimmed_text)) $category = 'Kinh tế';
                elseif (preg_match('/(khoa học|khoa hoc|công nghệ|cong nghe|technology|science)/ui', $trimmed_text)) $category = 'Khoa học – công nghệ';
                elseif (preg_match('/(kỹ năng|ky nang|self.?help|phát triển|phat trien|skill)/ui', $trimmed_text)) $category = 'Kỹ năng sống';
                else {
                    // Try to extract potential category name from query
                    if (preg_match('/(về|ve)\s+(.+?)$/ui', $trimmed_text, $matches)) {
                        $potentialCategory = trim($matches[2]);
                        // Check if this category exists in database
                        $checkSql = "SELECT categories FROM books WHERE categories LIKE ? LIMIT 1";
                        $checkStmt = $this->conn->prepare($checkSql);
                        $searchCat = "%{$potentialCategory}%";
                        
                        if ($this->conn instanceof PDO) {
                            $checkStmt->execute([$searchCat]);
                            $found = $checkStmt->fetch(PDO::FETCH_ASSOC);
                            if ($found) $category = $found['categories'];
                        } else {
                            $checkStmt->bind_param('s', $searchCat);
                            $checkStmt->execute();
                            $checkResult = $checkStmt->get_result();
                            $found = $checkResult->fetch_assoc();
                            if ($found) $category = $found['categories'];
                        }
                    }
                }
                
                if ($category) {
                    // Query books by category with chapter count
                    $sql = "SELECT b.id, b.title, b.author, b.categories, b.description, b.total_pages,
                                   COUNT(DISTINCT c.id) as chapter_count
                            FROM books b
                            LEFT JOIN book_chapters c ON b.id = c.book_id
                            WHERE b.categories LIKE ? 
                            GROUP BY b.id
                            ORDER BY b.average_rating DESC, b.total_views DESC 
                            LIMIT 5";
                    $stmt = $this->conn->prepare($sql);
                    $search_term = "%{$category}%";
                    
                    // Check connection type and use appropriate method
                    if ($this->conn instanceof PDO) {
                        $stmt->execute([$search_term]);
                        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
                    } else {
                        $stmt->bind_param('s', $search_term);
                        $stmt->execute();
                        $result = $stmt->get_result();
                        $books = $result->fetch_all(MYSQLI_ASSOC);
                    }
                    
                    if (count($books) > 0) {
                        // Save first book to context for follow-up questions
                        $firstBook = $books[0];
                        $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                        $contextData = [
                            'id' => $firstBook['id'],
                            'title' => $firstBook['title'],
                            'author' => $firstBook['author'],
                            'description' => $firstBook['description'],
                            'chapter_count' => $firstBook['chapter_count'],
                            'total_pages' => $firstBook['total_pages'],
                            'categories' => $firstBook['categories'],
                            'timestamp' => time()
                        ];
                        @file_put_contents($contextFile, json_encode($contextData));
                        
                        $message = "📚 **Gợi ý sách thể loại {$category}:**\n\n";
                        foreach ($books as $book) {
                            $message .= "• ' {$book['title']} ' - {$book['author']}\n";
                        }
                        $message .= "\nBạn muốn biết thêm thông tin về cuốn nào?";
                        
                        return [
                            'status' => 'success',
                            'message' => $message,
                            'source' => 'book_recommendation',
                            'data' => $books,
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    } else {
                        return [
                            'status' => 'success',
                            'message' => "Xin lỗi, hiện tại chưa có sách nào thuộc thể loại **{$category}** trong thư viện. Bạn có thể thử tìm thể loại khác không? 📚",
                            'source' => 'book_recommendation',
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    }
                } else {
                    // User asked for recommendation but category not recognized
                    // Get all available categories from database
                    $sql = "SELECT DISTINCT categories FROM books WHERE categories IS NOT NULL AND categories != '' ORDER BY categories";
                    
                    $availableCategories = [];
                    if ($this->conn instanceof PDO) {
                        $stmt = $this->conn->query($sql);
                        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                            if (!empty($row['categories'])) {
                                $availableCategories[] = $row['categories'];
                            }
                        }
                    } else {
                        $result = $this->conn->query($sql);
                        while ($row = $result->fetch_assoc()) {
                            if (!empty($row['categories'])) {
                                $availableCategories[] = $row['categories'];
                            }
                        }
                    }
                    
                    $message = "Tôi chưa hiểu rõ thể loại bạn muốn tìm. 📚\n\n";
                    if (!empty($availableCategories)) {
                        $message .= "**Các thể loại có sẵn trong WebDocSach:**\n";
                        foreach ($availableCategories as $cat) {
                            $message .= "• {$cat}\n";
                        }
                        $message .= "\nBạn muốn xem sách thể loại nào?";
                    } else {
                        $message .= "Thư viện chưa có sách nào. Vui lòng thêm sách vào hệ thống.";
                    }
                    
                    return [
                        'status' => 'success',
                        'message' => $message,
                        'source' => 'category_not_recognized',
                        'data' => ['available_categories' => $availableCategories],
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                }
            }
            
            // 1.3.6. Handle "find out about book X" or "tell me about book X" or just "sách X"
            if (preg_match('/(tìm hiểu|tim hieu|cho tôi biết|cho toi biet|giới thiệu|gioi thieu|tell me about|find out about).+(về sách|ve sach|về cuốn|ve cuon|sách|cuốn)/ui', $trimmed_text) ||
                preg_match('/^(sách|cuốn|book)\s+[A-ZĐÀ-Ỹ]/u', $trimmed_text)) {
                // Extract book title
                $bookTitle = null;
                if (preg_match('/(về sách|ve sach|về cuốn|ve cuon|sách|cuốn)\s+(.+)$/ui', $trimmed_text, $matches)) {
                    $bookTitle = trim($matches[2]);
                } elseif (preg_match('/^(sách|cuốn|book)\s+(.+)$/ui', $trimmed_text, $matches)) {
                    $bookTitle = trim($matches[2]);
                }
                
                if ($bookTitle) {
                    $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                    $sql = "SELECT b.id, b.title, b.author, b.description, b.categories, b.total_pages,
                                   COUNT(DISTINCT c.id) as chapter_count
                            FROM books b
                            LEFT JOIN book_chapters c ON b.id = c.book_id
                            WHERE b.title LIKE ?
                            GROUP BY b.id";
                    $stmt = $this->conn->prepare($sql);
                    $search = "%{$bookTitle}%";
                    
                    if ($this->conn instanceof PDO) {
                        $stmt->execute([$search]);
                        $bookData = $stmt->fetch(PDO::FETCH_ASSOC);
                    } else {
                        $stmt->bind_param('s', $search);
                        $stmt->execute();
                        $result = $stmt->get_result();
                        $bookData = $result->fetch_assoc();
                    }
                    
                    if ($bookData) {
                        // Save to context with chapter_count and total_pages
                        $contextData = [
                            'id' => $bookData['id'],
                            'title' => $bookData['title'],
                            'author' => $bookData['author'],
                            'description' => $bookData['description'],
                            'categories' => $bookData['categories'] ?? null,
                            'chapter_count' => (int)$bookData['chapter_count'],
                            'total_pages' => (int)$bookData['total_pages'],
                            'timestamp' => time()
                        ];
                        file_put_contents($contextFile, json_encode($contextData, JSON_UNESCAPED_UNICODE));
                        
                        $message = "📖 ' {$bookData['title']} ' của {$bookData['author']}\n\n";
                        if ($bookData['categories']) $message .= "🏷️ Thể loại: {$bookData['categories']}\n\n";
                        if ($bookData['description']) {
                            $message .= "📝 **Giới thiệu:**\n{$bookData['description']}\n\n";
                        }
                        $message .= "Bạn muốn biết thêm gì về cuốn sách này? (số chương, số trang, thể loại...)";
                        
                        return [
                            'status' => 'success',
                            'message' => $message,
                            'source' => 'book_introduction',
                            'data' => $bookData,
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    } else {
                        return [
                            'status' => 'success',
                            'message' => "Xin lỗi, tôi không tìm thấy cuốn sách **'{$bookTitle}'** trong thư viện. 📚\n\nBạn có thể:\n• Kiểm tra lại tên sách\n• Hỏi tôi gợi ý sách theo thể loại\n• Xem danh sách sách có trong thư viện",
                            'source' => 'book_not_found',
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    }
                }
            }
            
            // 1.3.7. Handle summarize book content requests (not specific character questions)
            if (preg_match('/(tóm tắt|tom tat|summarize|nội dung chính|noi dung chinh|main content)\b/ui', $trimmed_text) ||
                preg_match('/^(hãy|hay|cho tôi|cho toi)\s+(tóm tắt|tom tat)/ui', $trimmed_text)) {
                // Check if referring to a specific book
                $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                $bookTitle = null;
                $bookData = null;
                
                // Try to extract book title from message
                if (preg_match('/["\'](.*?)["\']/u', $trimmed_text, $matches)) {
                    $bookTitle = $matches[1];
                } elseif (preg_match('/^(.+?)\s+(hãy|hay|tóm tắt|tom tat)/ui', $trimmed_text, $matches)) {
                    $bookTitle = trim($matches[1]);
                }
                
                // Or use context
                if (!$bookTitle && file_exists($contextFile)) {
                    $lastBook = json_decode(file_get_contents($contextFile), true);
                    if (time() - $lastBook['timestamp'] < 900) {
                        $bookTitle = $lastBook['title'];
                        $bookData = $lastBook;
                    }
                }
                
                // If we have book title, fetch its data
                if ($bookTitle && !$bookData) {
                    $sql = "SELECT id, title, author, description, categories FROM books WHERE title LIKE ?";
                    $stmt = $this->conn->prepare($sql);
                    $search = "%{$bookTitle}%";
                    
                    if ($this->conn instanceof PDO) {
                        $stmt->execute([$search]);
                        $bookData = $stmt->fetch(PDO::FETCH_ASSOC);
                    } else {
                        $stmt->bind_param('s', $search);
                        $stmt->execute();
                        $result = $stmt->get_result();
                        $bookData = $result->fetch_assoc();
                    }
                }
                
                if ($bookData && $bookData['description']) {
                    // Save to context
                    $contextData = [
                        'id' => $bookData['id'],
                        'title' => $bookData['title'],
                        'author' => $bookData['author'],
                        'description' => $bookData['description'],
                        'categories' => $bookData['categories'] ?? null,
                        'timestamp' => time()
                    ];
                    file_put_contents($contextFile, json_encode($contextData, JSON_UNESCAPED_UNICODE));
                    
                    $message = "📖 **Tóm tắt nội dung: ' {$bookData['title']} '**\n\n";
                    $message .= "✍️ Tác giả: {$bookData['author']}\n";
                    if ($bookData['categories']) $message .= "🏷️ Thể loại: {$bookData['categories']}\n";
                    $message .= "\n📝 **Nội dung:**\n{$bookData['description']}";
                    
                    return [
                        'status' => 'success',
                        'message' => $message,
                        'source' => 'book_summary',
                        'data' => $bookData,
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                } elseif ($bookData) {
                    return [
                        'status' => 'success',
                        'message' => "Cuốn sách **'{$bookData['title']}'** chưa có mô tả chi tiết trong hệ thống. Bạn có thể hỏi tôi về thông tin cơ bản như tác giả, thể loại, số chương nhé! 📚",
                        'source' => 'book_summary_unavailable',
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                } else {
                    return [
                        'status' => 'success',
                        'message' => "Tôi không tìm thấy cuốn sách này trong thư viện. Bạn có thể cho tôi biết chính xác tên sách không? Hoặc bạn có thể hỏi:\n\n• Gợi ý sách theo thể loại\n• Xem danh sách sách trong thư viện\n\nTôi sẵn sàng giúp bạn! 📖",
                        'source' => 'book_not_found',
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                }
            }
            
            // 1.3.8. Handle deep content questions (characters, concepts, analysis) - requires context
            if (preg_match('/(nhân vật|nhan vat|character|giải thích|giai thich|explain|khái niệm|khai niem|concept|bài học|bai hoc|lesson|thông điệp|thong diep|message|ý nghĩa|y nghia|meaning)/ui', $trimmed_text)) {
                $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                
                if (file_exists($contextFile)) {
                    $lastBook = json_decode(file_get_contents($contextFile), true);
                    if (time() - $lastBook['timestamp'] < 900) {
                        // Try to find answer in book chapters content
                        $sql = "SELECT bc.content, bc.title as chapter_title 
                                FROM book_chapters bc 
                                WHERE bc.book_id = ? 
                                ORDER BY bc.chapter_number";
                        $stmt = $this->conn->prepare($sql);
                        
                        $allContent = "";
                        if ($this->conn instanceof PDO) {
                            $stmt->execute([$lastBook['id']]);
                            $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
                            foreach ($chapters as $chapter) {
                                $allContent .= $chapter['content'] . "\n\n";
                            }
                        } else {
                            $stmt->bind_param('i', $lastBook['id']);
                            $stmt->execute();
                            $result = $stmt->get_result();
                            while ($chapter = $result->fetch_assoc()) {
                                $allContent .= $chapter['content'] . "\n\n";
                            }
                        }
                        
                        if (!empty($allContent)) {
                            // Use simple keyword search for now (can be improved with vector search later)
                            $foundRelevant = false;
                            $relevantText = "";
                            
                            // Extract keywords from question
                            $keywords = [];
                            if (preg_match('/(Darcy|darcy)/ui', $trimmed_text)) $keywords[] = 'Darcy';
                            if (preg_match('/(Elizabeth|elizabeth)/ui', $trimmed_text)) $keywords[] = 'Elizabeth';
                            if (preg_match('/(Bennet|bennet)/ui', $trimmed_text)) $keywords[] = 'Bennet';
                            
                            // Simple search: find paragraphs containing keywords
                            if (!empty($keywords)) {
                                $paragraphs = explode("\n\n", $allContent);
                                foreach ($paragraphs as $para) {
                                    foreach ($keywords as $keyword) {
                                        if (stripos($para, $keyword) !== false) {
                                            $relevantText .= trim($para) . "\n\n";
                                            $foundRelevant = true;
                                            break;
                                        }
                                    }
                                    // Limit to ~500 chars
                                    if (mb_strlen($relevantText) > 500) break;
                                }
                            }
                            
                            if ($foundRelevant && !empty($relevantText)) {
                                $message = "📖 **Dựa trên nội dung '{$lastBook['title']}':**\n\n";
                                $message .= trim(mb_substr($relevantText, 0, 500));
                                if (mb_strlen($relevantText) > 500) $message .= "...";
                                $message .= "\n\n💡 *Đây là trích đoạn liên quan. Bạn có thể đọc toàn bộ sách để hiểu rõ hơn.*";
                                
                                return [
                                    'status' => 'success',
                                    'message' => $message,
                                    'source' => 'chapter_content_search',
                                    'execution_time' => round((microtime(true) - $start_time) * 1000)
                                ];
                            }
                        }
                        
                        // Fallback if no relevant content found
                        $message = "Tôi đã tìm trong nội dung **'{$lastBook['title']}'** nhưng chưa tìm thấy thông tin cụ thể về câu hỏi này. 📖\n\n";
                        $message .= "**Bạn có thể:**\n";
                        $message .= "• Đọc toàn bộ sách để tìm hiểu chi tiết\n";
                        $message .= "• Xem tóm tắt tổng quan của sách\n";
                        $message .= "• Hỏi về thông tin cơ bản (tác giả, thể loại, số chương)\n\n";
                        $message .= "Tôi có thể giúp gì khác cho bạn?";
                        
                        return [
                            'status' => 'success',
                            'message' => $message,
                            'source' => 'content_search_no_result',
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    }
                }
                
                return [
                    'status' => 'success',
                    'message' => "Bạn muốn phân tích nội dung của cuốn sách nào? Hãy cho tôi biết tên sách trước nhé! 📚",
                    'source' => 'deep_content_need_context',
                    'execution_time' => round((microtime(true) - $start_time) * 1000)
                ];
            }
            
            // 1.4. Handle book info queries (chapters, pages, etc.)
            if (preg_match('/(mấy chương|may chuong|bao nhiêu chương|bao nhieu chuong|mấy trang|may trang|bao nhiêu trang|bao nhieu trang|có mấy|co may|có bao nhiêu|co bao nhieu|number of chapter|how many chapter|how many page|thông tin về|thong tin ve|chi tiết về|chi tiet ve|sach.*nay|sách này|mô tả|mo ta|nói về|noi ve|nội dung|noi dung|content|về gì|ve gi)/ui', $trimmed_text)) {
                // Extract book title from the message
                $bookTitle = null;
                
                // Check if user is referring to "this book" (sách này, cuốn này)
                // Match if:
                // 1. Message starts with "sach nay", "cuon nay", etc.
                // 2. OR message is a short question without explicit subject (asking about attributes)
                $isReferringToLastBook = preg_match('/^(sach nay|sách này|cuon nay|cuốn này|cua cuon|của cuốn|mo ta cua|mô tả của)/ui', $trimmed_text) ||
                                         preg_match('/^(thuoc|thuộc|là|la|noi ve|nói về|ve gi|về gì)/ui', $trimmed_text);
                
                if ($isReferringToLastBook) {
                    // Try to get last book from file
                    $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                    
                    if (file_exists($contextFile)) {
                        $lastBook = json_decode(file_get_contents($contextFile), true);
                        
                        // Check if session is not too old (15 minutes)
                        if (time() - $lastBook['timestamp'] < 900) {
                            // Return info directly from session
                            $isAskingAuthor = preg_match('/(tác giả|tac gia|của ai|cua ai|ai viết|ai viet|người viết|nguoi viet)/ui', $trimmed_text);
                            $isAskingCategory = preg_match('/(thuộc thể loại|thuoc the loai|thể loại gì|the loai gi|loại gì|loai gi|thể loại|the loai)/ui', $trimmed_text);
                            $isAskingChapters = preg_match('/(mấy chương|may chuong|bao nhiêu chương|bao nhieu chuong|số chương|so chuong)/ui', $trimmed_text);
                            $isAskingPages = preg_match('/(mấy trang|may trang|bao nhiêu trang|bao nhieu trang|số trang|so trang)/ui', $trimmed_text);
                            $isAskingDescription = preg_match('/(mô tả|mo ta|nói về|noi ve|về gì|ve gi|giới thiệu|gioi thieu|nội dung|noi dung|content)/ui', $trimmed_text);
                            
                            if ($isAskingAuthor) {
                                $message = $lastBook['author'] ? "✍️ Tác giả: **{$lastBook['author']}**" : "✍️ Chưa có thông tin tác giả.";
                            } elseif ($isAskingCategory) {
                                $message = $lastBook['categories'] ? "🏷️ Thể loại: **{$lastBook['categories']}**" : "🏷️ Chưa có thông tin thể loại.";
                            } elseif ($isAskingDescription) {
                                $message = $lastBook['description'] ? "📝 {$lastBook['description']}" : "📝 Chưa có mô tả.";
                            } elseif ($isAskingChapters) {
                                $message = $lastBook['chapter_count'] > 0 ? "📚 Số chương: **{$lastBook['chapter_count']} chương**" : "📚 Chưa có thông tin";
                            } elseif ($isAskingPages) {
                                $message = $lastBook['total_pages'] ? "📄 Số trang: **{$lastBook['total_pages']} trang**" : "📄 Chưa có thông tin";
                            } else {
                                $message = "📖 ' {$lastBook['title']} ' của {$lastBook['author']}\n\n";
                                if ($lastBook['chapter_count'] > 0) $message .= "📚 Số chương: **{$lastBook['chapter_count']} chương**\n";
                                if ($lastBook['total_pages']) $message .= "📄 Số trang: **{$lastBook['total_pages']} trang**\n";
                                if ($lastBook['categories']) $message .= "🏷️ Thể loại: {$lastBook['categories']}\n";
                                if ($lastBook['description']) $message .= "\n📝 {$lastBook['description']}";
                            }
                            
                            return [
                                'status' => 'success',
                                'message' => $message,
                                'source' => 'book_context_from_session',
                                'data' => $lastBook,
                                'execution_time' => round((microtime(true) - $start_time) * 1000)
                            ];
                        }
                    }
                }
                
                // If not referring to last book, try to extract book title
                if (!$bookTitle) {
                    // Try different patterns to extract book title
                    // Pattern 1: Title in quotes
                    if (preg_match('/["\']([^"\']+)["\']/', $trimmed_text, $matches)) {
                        $bookTitle = $matches[1];
                    }
                    // Pattern 2: Title before "sách này", "này", "có"
                    elseif (preg_match('/^(.+?)\s+(sach nay|sách này|này|nay)/ui', $trimmed_text, $matches)) {
                        $bookTitle = trim($matches[1]);
                    }
                    // Pattern 3: Everything before the question keywords (with diacritics first)
                    elseif (preg_match('/^(.+?)\s+(có bao nhiêu|có mấy|mấy chương|mấy trang|bao nhiêu chương|bao nhiêu trang|thông tin|chi tiết|mô tả|nói về)/ui', $trimmed_text, $matches)) {
                        $bookTitle = trim($matches[1]);
                        // Remove common prefixes
                        $bookTitle = preg_replace('/^(sách|cuốn|tác phẩm)\s+/ui', '', $bookTitle);
                    }
                    // Pattern 4: Everything before the question keywords (non-diacritic)
                    elseif (preg_match('/^(.+?)\s+(co bao nhieu|co may|bao nhieu|may chuong|may trang|mo ta|noi ve)/ui', $trimmed_text, $matches)) {
                        $bookTitle = trim($matches[1]);
                        // Remove common prefixes
                        $bookTitle = preg_replace('/^(sach|sách|cuon|cuốn|tac pham|tác phẩm)\s+/ui', '', $bookTitle);
                    }
                }
                
                if ($bookTitle) {
                    try {
                        // Search for book in database
                        $stmt = $this->conn->prepare("
                            SELECT b.id, b.title, b.author, b.description, b.cover_image_url, 
                                   b.categories, b.total_pages, b.file_type,
                                   COUNT(DISTINCT c.id) as chapter_count
                            FROM books b
                            LEFT JOIN book_chapters c ON b.id = c.book_id
                            WHERE b.title LIKE ? OR b.title LIKE ?
                            GROUP BY b.id
                            LIMIT 1
                        ");
                        $searchTerm1 = "%{$bookTitle}%";
                        $searchTerm2 = "{$bookTitle}%";
                        $stmt->execute([$searchTerm1, $searchTerm2]);
                        $book = $stmt->fetch(PDO::FETCH_ASSOC);
                        
                        if ($book) {
                            // Save book context to file for future "sách này" references
                            $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                            $contextData = [
                                'id' => $book['id'],
                                'title' => $book['title'],
                                'author' => $book['author'],
                                'description' => $book['description'],
                                'chapter_count' => $book['chapter_count'],
                                'total_pages' => $book['total_pages'],
                                'categories' => $book['categories'],
                                'timestamp' => time()
                            ];
                            @file_put_contents($contextFile, json_encode($contextData));
                            
                            // Determine what user is asking about
                            $isAskingAuthor = preg_match('/(tác giả|tac gia|của ai|cua ai|ai viết|ai viet|người viết|nguoi viet)/ui', $trimmed_text);
                            $isAskingChapters = preg_match('/(mấy chương|may chuong|bao nhiêu chương|bao nhieu chuong|số chương|so chuong)/ui', $trimmed_text);
                            $isAskingPages = preg_match('/(mấy trang|may trang|bao nhiêu trang|bao nhieu trang|số trang|so trang)/ui', $trimmed_text);
                            $isAskingDescription = preg_match('/(mô tả|mo ta|nói về|noi ve|về gì|ve gi|giới thiệu|gioi thieu|nội dung|noi dung|content)/ui', $trimmed_text);
                            $isAskingCategory = preg_match('/(thuộc thể loại|thuoc the loai|thể loại|the loai|loại gì|loai gi|phân loại|phan loai)/ui', $trimmed_text);
                            
                            // Build concise response based on what was asked
                            if ($isAskingAuthor) {
                                // Only asked about author
                                if ($book['author']) {
                                    $message = "✍️ Tác giả: **{$book['author']}**";
                                } else {
                                    $message = "✍️ Tác giả: **Chưa có thông tin**";
                                }
                            } elseif ($isAskingCategory) {
                                // Only asked about category
                                if ($book['categories']) {
                                    $message = "🏷️ Thể loại: **{$book['categories']}**";
                                } else {
                                    $message = "🏷️ Thể loại: **Chưa có thông tin**";
                                }
                            } elseif ($isAskingDescription) {
                                // Only asked about description
                                if ($book['description']) {
                                    $message = "📝 {$book['description']}";
                                } else {
                                    $message = "📝 Chưa có mô tả cho cuốn sách này.";
                                }
                            } elseif ($isAskingChapters && !$isAskingPages) {
                                // Only asked about chapters
                                if ($book['chapter_count'] && $book['chapter_count'] > 0) {
                                    $message = "📚 Số chương: **{$book['chapter_count']} chương**";
                                } else {
                                    $message = "📚 Số chương: **Chưa có thông tin**";
                                }
                            } elseif ($isAskingPages && !$isAskingChapters) {
                                // Only asked about pages
                                if ($book['total_pages']) {
                                    $message = "📄 Số trang: **{$book['total_pages']} trang**";
                                } else {
                                    $message = "📄 Số trang: **Chưa có thông tin**";
                                }
                            } else {
                                // Asked about general info or both, give brief summary
                                $message = "📖 ' {$book['title']} ' của {$book['author']}\n\n";
                                
                                if ($book['chapter_count'] && $book['chapter_count'] > 0) {
                                    $message .= "📚 Số chương: **'{$book['chapter_count']} chương'**\n";
                                }
                                
                                if ($book['total_pages']) {
                                    $message .= "📄 Số trang: **'{$book['total_pages']} trang'**\n";
                                }
                                
                                if ($book['categories']) {
                                    $message .= "🏷️ Thể loại: {$book['categories']}\n";
                                }
                                
                                if ($book['description']) {
                                    $desc = mb_substr($book['description'], 0, 150);
                                    if (mb_strlen($book['description']) > 150) {
                                        $desc .= "...";
                                    }
                                    $message .= "\n📝 Mô tả: {$desc}";
                                }
                            }
                            
                            return [
                                'status' => 'success',
                                'message' => $message,
                                'source' => 'book_info',
                                'data' => $book,
                                'execution_time' => round((microtime(true) - $start_time) * 1000)
                            ];
                        }
                    } catch (Exception $e) {
                        error_log("Error searching book: " . $e->getMessage());
                    }
                }
            }
            
            // 1.5. Handle list all books query
            if (preg_match('/(trong thư viện|có sách|những cuốn sách|danh sách sách|list.*book|all.*book|có những|thư viện.*sách|bao nhiêu sách)/ui', $trimmed_text) 
                && !preg_match('/(tìm|search|tác giả|author|về|mấy chương|bao nhiêu chương)/ui', $trimmed_text)) {
                
                try {
                    // Get all books from database using correct query
                    $query = "SELECT id, title, author, description, cover_image_url, categories 
                              FROM books 
                              ORDER BY created_at DESC 
                              LIMIT 20";
                    
                    $stmt = $this->conn->query($query);
                    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
                    
                    if (!empty($books)) {
                        $totalBooks = count($books);
                        
                        $message = "📚 Thư viện WebDocSach hiện có {$totalBooks} cuốn sách:\n\n";
                        
                        foreach ($books as $index => $book) {
                            $num = $index + 1;
                            $message .= "{$num}. ' {$book['title']} ' - {$book['author']}\n";
                            if (!empty($book['categories'])) {
                                $message .= "   🏷️ {$book['categories']}\n";
                            }
                        }
                        
                        $message .= "\nBạn muốn tìm hiểu về cuốn sách nào?";
                        
                        return [
                            'status' => 'success',
                            'message' => $message,
                            'source' => 'list_all_books',
                            'data' => $books,
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    } else {
                        return [
                            'status' => 'success',
                            'message' => "Hiện tại thư viện chưa có sách nào. Vui lòng thêm sách vào hệ thống.",
                            'source' => 'list_all_books_empty',
                            'execution_time' => round((microtime(true) - $start_time) * 1000)
                        ];
                    }
                } catch (Exception $e) {
                    error_log("Error listing books in AIService: " . $e->getMessage());
                    // Fallback to simple message
                    return [
                        'status' => 'success',
                        'message' => "Xin lỗi, tôi gặp lỗi khi truy xuất danh sách sách. Bạn có thể thử lại bằng cách hỏi cụ thể về cuốn sách nào đó.",
                        'source' => 'list_all_books_error',
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                }
            }
            
            // 1.6. Check for proactive reminders if this is start of conversation
            $proactive_response = null;
            if ($this->user_id && isset($context['book_id'])) {
                $reminders = $this->proactive_reminder->generateContextualResponse(
                    $this->user_id, 
                    $context['book_id'], 
                    $user_text
                );
                
                if ($reminders && !empty($reminders['reminder'])) {
                    $proactive_response = $reminders;
                }
            }
            
            // 1.8. Handle contextual reading queries ("đoạn này hay", "chỗ này khó hiểu")
            $contextual_result = $this->handleContextualReadingQuery($user_text, $context);
            if ($contextual_result) {
                return $contextual_result;
            }
            
            // 1.9. Check if question is about books/reading - reject off-topic queries
            $isBookRelated = preg_match('/(sách|sach|cuốn|cuon|tác giả|tac gia|chương|chuong|trang|đọc|doc|thư viện|thu vien|truyện|truyen|tiểu thuyết|tieu thuyet|văn học|van hoc|mô tả|mo ta|thể loại|the loai|nhà xuất bản|nha xuat ban|xuất bản|xuat ban|book|chapter|author|read|library|story|novel|publisher)/ui', $trimmed_text);
            
            // 1.9.1. Check if it's a standalone book title (starts with capital letter/digit, no question words)
            $isPotentialBookTitle = false;
            if (!$isBookRelated && preg_match('/^[A-ZĐÀ-Ỹ0-9]/', $trimmed_text)) {
                // Looks like a title - check if it exists in database
                $checkStmt = $this->conn->prepare("SELECT id, title FROM books WHERE title LIKE ? LIMIT 1");
                $checkTerm = "%{$trimmed_text}%";
                $checkStmt->execute([$checkTerm]);
                if ($checkStmt->fetch()) {
                    $isPotentialBookTitle = true;
                    $isBookRelated = true; // Override the rejection
                }
            }
            
            if (!$isBookRelated) {
                return [
                    'status' => 'success',
                    'message' => "Xin lỗi, tôi chỉ có thể trả lời các câu hỏi liên quan đến sách trong thư viện. 📚\n\nBạn có thể hỏi tôi về:\n• Thông tin sách (tác giả, số chương, thể loại, nhà xuất bản...)\n• Tìm kiếm sách theo tên hoặc tác giả\n• Nội dung và mô tả của sách\n\nBạn muốn tìm hiểu về cuốn sách nào?",
                    'source' => 'off_topic',
                    'execution_time' => round((microtime(true) - $start_time) * 1000)
                ];
            }
            
            // 1.9.2. If it's a standalone book title, treat as book search
            if ($isPotentialBookTitle) {
                // Search for book and return info
                $stmt = $this->conn->prepare("
                    SELECT b.id, b.title, b.author, b.description, b.cover_image_url, 
                           b.categories, b.total_pages, b.file_type,
                           COUNT(DISTINCT c.id) as chapter_count
                    FROM books b
                    LEFT JOIN book_chapters c ON b.id = c.book_id
                    WHERE b.title LIKE ?
                    GROUP BY b.id
                    LIMIT 1
                ");
                $stmt->execute(["%{$trimmed_text}%"]);
                $book = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($book) {
                    // Save context
                    $contextFile = __DIR__ . '/../storage/ai_context_' . $this->session_id . '.json';
                    $contextData = [
                        'id' => $book['id'],
                        'title' => $book['title'],
                        'author' => $book['author'],
                        'description' => $book['description'],
                        'chapter_count' => $book['chapter_count'],
                        'total_pages' => $book['total_pages'],
                        'categories' => $book['categories'],
                        'timestamp' => time()
                    ];
                    @file_put_contents($contextFile, json_encode($contextData));
                    
                    // Return book info
                    $message = "📖 **{$book['title']}** - {$book['author']}\n\n";
                    $message .= "🏷️ **Thể loại:** {$book['categories']}\n";
                    $message .= "📚 **Số chương:** {$book['chapter_count']} chương\n";
                    $message .= "📄 **Số trang:** {$book['total_pages']} trang\n\n";
                    $message .= "📝 **Giới thiệu:**\n{$book['description']}\n\n";
                    $message .= "Bạn muốn biết thêm gì về cuốn sách này? (tác giả, thể loại, nội dung...)";
                    
                    return [
                        'status' => 'success',
                        'message' => $message,
                        'source' => 'book_info_standalone',
                        'data' => $book,
                        'execution_time' => round((microtime(true) - $start_time) * 1000)
                    ];
                }
            }
            
            // 2. Process query với broker
            $query_result = $this->query_broker->processQuery(
                $user_text, 
                $this->user_id, 
                $this->user_role
            );
            
            // 3. Handle different query statuses
            switch ($query_result['status']) {
                case 'clarification_needed':
                    return $this->handleClarificationNeeded($query_result);
                    
                case 'permission_denied':
                    return $this->handlePermissionDenied($query_result);
                    
                case 'confirmation_required':
                    return $this->handleConfirmationRequired($query_result);
                    
                case 'ready':
                    return $this->executeQueryPlan($query_result, $start_time);
                    
                default:
                    throw new Exception('Unknown query status: ' . $query_result['status']);
            }
            
        } catch (Exception $e) {
            $this->audit_logger->logError($this->session_id, $e->getMessage(), [
                'user_text' => $user_text,
                'user_id' => $this->user_id
            ], $this->user_id);
            
            return [
                'status' => 'error',
                'message' => 'Đã xảy ra lỗi khi xử lý yêu cầu của bạn.',
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Execute query plan và trả về response
     */
    private function executeQueryPlan($query_result, $start_time) {
        $query_plan = $query_result['query_plan'];
        $classification = $query_result['classification'];
        
        // 4. Execute queries theo plan
        $retrieved_data = $this->executeQueries($query_plan);
        
        // 5. Synthesize response
        $response = $this->response_synthesizer->synthesizeResponse(
            $classification,
            $retrieved_data,
            $query_plan['response_format']
        );
        
        // 6. Calculate execution time
        $execution_time = round((microtime(true) - $start_time) * 1000);
        
        // 7. Log interaction
        $this->audit_logger->logAIInteraction(
            $this->session_id,
            $this->user_id,
            $classification['original_text'],
            $classification,
            $query_plan,
            $retrieved_data,
            $response,
            $execution_time
        );
        
        // 8. Update session
        $this->audit_logger->updateSession($this->session_id, 1, 0);
        
        $final_response = [
            'status' => 'success',
            'response' => $response,
            'execution_time_ms' => $execution_time,
            'session_id' => $this->session_id
        ];
        
        // Add proactive reminders if available
        if (isset($proactive_response) && $proactive_response) {
            $final_response['proactive_reminders'] = $proactive_response;
        }
        
        return $final_response;
    }
    
    /**
     * Execute queries theo query plan
     */
    private function executeQueries($query_plan) {
        $retrieved_data = [
            'sql_results' => [],
            'vector_results' => [],
            'calculations' => []
        ];
        
        foreach ($query_plan['queries'] as $query_config) {
            $start_time = microtime(true);
            
            try {
                switch ($query_plan['type']) {
                    case QueryBroker::QUERY_TYPE_SQL:
                        $result = $this->structured_retriever->execute(
                            $query_config['template'],
                            $query_config['params'],
                            $this->user_id,
                            $this->user_role
                        );
                        
                        $retrieved_data['sql_results'][] = [
                            'template' => $query_config['template'],
                            'result' => $result,
                            'params' => $query_config['params']
                        ];
                        break;
                        
                    case QueryBroker::QUERY_TYPE_VECTOR:
                        $result = $this->executeVectorQuery($query_config);
                        $retrieved_data['vector_results'] = array_merge($retrieved_data['vector_results'], $result);
                        break;
                        
                    case QueryBroker::QUERY_TYPE_HYBRID:
                        $sql_result = $this->structured_retriever->execute(
                            $query_config['template'],
                            $query_config['params'],
                            $this->user_id,
                            $this->user_role
                        );
                        $retrieved_data['sql_results'][] = [
                            'template' => $query_config['template'],
                            'result' => $sql_result
                        ];
                        
                        // Also do vector search if applicable
                        if (isset($query_config['params']['book_title'])) {
                            $vector_result = $this->vector_retriever->hybridSearch(
                                $query_config['params']['book_title'],
                                null,
                                5
                            );
                            $retrieved_data['vector_results'] = array_merge($retrieved_data['vector_results'], $vector_result);
                        }
                        break;
                        
                    case QueryBroker::QUERY_TYPE_ACTION:
                        $result = $this->executeActionQuery($query_config);
                        $retrieved_data['sql_results'][] = [
                            'template' => $query_config['template'],
                            'result' => $result
                        ];
                        break;
                }
                
                // Log query performance
                $execution_time = round((microtime(true) - $start_time) * 1000);
                $this->audit_logger->logQuery(
                    $this->session_id,
                    $query_config['template'],
                    $query_config['params'],
                    $execution_time,
                    is_array($result) ? count($result) : ($result ? 1 : 0)
                );
                
            } catch (Exception $e) {
                $this->audit_logger->logError($this->session_id, "Query execution failed: " . $e->getMessage(), [
                    'query_config' => $query_config
                ], $this->user_id);
                
                // Continue with other queries
                continue;
            }
        }
        
        return $retrieved_data;
    }
    
    /**
     * Execute vector query
     */
    private function executeVectorQuery($query_config) {
        $template = $query_config['template'];
        $params = $query_config['params'];
        
        switch ($template) {
            case 'vector_search_chapter_content':
                return $this->vector_retriever->searchForSummary(
                    $params['book_title'],
                    $params['chapter_number']
                );
                
            case 'vector_search_book_content':
                return $this->vector_retriever->searchForSummary(
                    $params['book_title']
                );
                
            case 'vector_search_content':
                return $this->vector_retriever->vectorSearch(
                    $params['query'] ?? $params['book_title'],
                    $params['book_id'] ?? null,
                    null,
                    $params['top_k'] ?? 5
                );
                
            default:
                return [];
        }
    }
    
    /**
     * Execute action query với transaction
     */
    private function executeActionQuery($query_config) {
        // Actions require explicit permission check
        $resource_type = $this->getResourceTypeFromTemplate($query_config['template']);
        
        $this->permission_manager->validateAction(
            $this->user_id,
            $this->user_role,
            $resource_type,
            PermissionManager::ACTION_DELETE,
            $query_config['params']
        );
        
        return $this->structured_retriever->execute(
            $query_config['template'],
            $query_config['params'],
            $this->user_id,
            $this->user_role
        );
    }
    
    /**
     * Get resource type from template name
     */
    private function getResourceTypeFromTemplate($template) {
        if (strpos($template, 'highlight') !== false) {
            return PermissionManager::RESOURCE_HIGHLIGHT;
        } elseif (strpos($template, 'comment') !== false) {
            return PermissionManager::RESOURCE_COMMENT;
        } elseif (strpos($template, 'user') !== false) {
            return PermissionManager::RESOURCE_USER;
        } elseif (strpos($template, 'book') !== false) {
            return PermissionManager::RESOURCE_BOOK;
        }
        return 'unknown';
    }
    
    /**
     * Handle clarification needed
     */
    private function handleClarificationNeeded($query_result) {
        return [
            'status' => 'clarification_needed',
            'message' => 'Tôi cần thêm thông tin để trả lời chính xác.',
            'suggestions' => $query_result['suggestions'],
            'classification' => $query_result['classification']
        ];
    }
    
    /**
     * Handle permission denied
     */
    private function handlePermissionDenied($query_result) {
        $this->audit_logger->logSecurity(
            "AI query permission denied: " . $query_result['message'],
            AuditLogger::LEVEL_WARNING,
            ['classification' => $query_result['classification']],
            $this->user_id
        );
        
        return [
            'status' => 'permission_denied',
            'message' => $query_result['message']
        ];
    }
    
    /**
     * Handle confirmation required
     */
    private function handleConfirmationRequired($query_result) {
        return [
            'status' => 'confirmation_required',
            'message' => $query_result['confirmation_message'],
            'query_plan' => $query_result['query_plan'],
            'confirmation_token' => $this->generateConfirmationToken($query_result['query_plan'])
        ];
    }
    
    /**
     * Confirm và execute pending action
     */
    public function confirmAction($confirmation_token, $confirmed = true) {
        if (!$confirmed) {
            return [
                'status' => 'cancelled',
                'message' => 'Hành động đã được hủy.'
            ];
        }
        
        // Validate token và execute action
        $query_plan = $this->validateConfirmationToken($confirmation_token);
        
        if (!$query_plan) {
            return [
                'status' => 'error',
                'message' => 'Token xác nhận không hợp lệ hoặc đã hết hạn.'
            ];
        }
        
        // Execute the confirmed action
        $start_time = microtime(true);
        $retrieved_data = $this->executeQueries($query_plan);
        
        return [
            'status' => 'success',
            'message' => 'Hành động đã được thực hiện thành công.',
            'result' => $retrieved_data
        ];
    }
    
    /**
     * Rate limiting check
     */
    private function checkRateLimit() {
        if (!$this->user_id) {
            return; // Skip for guests
        }
        
        // Check queries per minute
        $stmt = $this->conn->prepare("
            SELECT COUNT(*) as count 
            FROM ai_audit_logs 
            WHERE user_id = ? AND log_type = 'ai_response' 
            AND created_at >= DATE_SUB(NOW(), INTERVAL 1 MINUTE)
        ");
        $stmt->execute([$this->user_id]);
        $minute_count = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        if ($minute_count >= $this->rate_limits['queries_per_minute']) {
            $this->audit_logger->logRateLimit(
                $this->user_id,
                'queries_per_minute',
                $minute_count,
                $this->rate_limits['queries_per_minute']
            );
            throw new Exception('Rate limit exceeded: too many queries per minute');
        }
        
        // Check queries per hour
        $stmt = $this->conn->prepare("
            SELECT COUNT(*) as count 
            FROM ai_audit_logs 
            WHERE user_id = ? AND log_type = 'ai_response' 
            AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        ");
        $stmt->execute([$this->user_id]);
        $hour_count = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        if ($hour_count >= $this->rate_limits['queries_per_hour']) {
            $this->audit_logger->logRateLimit(
                $this->user_id,
                'queries_per_hour',
                $hour_count,
                $this->rate_limits['queries_per_hour']
            );
            throw new Exception('Rate limit exceeded: too many queries per hour');
        }
    }
    
    /**
     * Generate confirmation token
     */
    private function generateConfirmationToken($query_plan) {
        $token = bin2hex(random_bytes(16));
        $expiry = time() + 300; // 5 minutes
        
        // Store in session or cache
        $_SESSION['ai_confirmation_' . $token] = [
            'query_plan' => $query_plan,
            'expiry' => $expiry,
            'user_id' => $this->user_id
        ];
        
        return $token;
    }
    
    /**
     * Validate confirmation token
     */
    private function validateConfirmationToken($token) {
        $key = 'ai_confirmation_' . $token;
        
        if (!isset($_SESSION[$key])) {
            return null;
        }
        
        $data = $_SESSION[$key];
        
        if ($data['expiry'] < time() || $data['user_id'] !== $this->user_id) {
            unset($_SESSION[$key]);
            return null;
        }
        
        unset($_SESSION[$key]);
        return $data['query_plan'];
    }
    
    /**
     * Index a book for vector search
     */
    public function indexBook($book_id, $force_reindex = false) {
        if (!$this->permission_manager->isManager($this->user_role)) {
            throw new Exception('Permission denied: indexing requires manager role');
        }
        
        return $this->vector_retriever->indexBook($book_id, $force_reindex);
    }
    
    /**
     * Get explanation for last query
     */
    public function getExplanation() {
        return $this->audit_logger->getExplanation($this->session_id);
    }
    
    /**
     * Provide feedback for response quality
     */
    public function provideFeedback($feedback, $quality_score = null) {
        $this->audit_logger->updateExplanationFeedback($this->session_id, $feedback, $quality_score);
        
        return [
            'status' => 'success',
            'message' => 'Cảm ơn phản hồi của bạn!'
        ];
    }
    
    /**
     * Get system health (admin only)
     */
    public function getSystemHealth() {
        if (!$this->permission_manager->isAdmin($this->user_role)) {
            throw new Exception('Permission denied: admin access required');
        }
        
        return $this->audit_logger->getSystemHealth();
    }
    
    /**
     * Clean old logs (admin only)
     */
    public function cleanOldLogs() {
        if (!$this->permission_manager->isAdmin($this->user_role)) {
            throw new Exception('Permission denied: admin access required');
        }
        
        return $this->audit_logger->cleanOldLogs();
    }
    
    /**
     * Handle contextual reading queries like "đoạn này hay", "chỗ này khó hiểu"
     */
    private function handleContextualReadingQuery($user_text, $context) {
        $user_text_lower = mb_strtolower($user_text, 'UTF-8');
        
        // Initialize context memory to check current reading location
        require_once __DIR__ . '/../classes/ContextMemory.php';
        $contextMemory = new ContextMemory($this->session_id);
        
        // Check if this is a contextual reading query
        $readingContext = $contextMemory->resolveReadingContext($user_text_lower);
        if (!$readingContext) {
            return null; // Not a contextual query
        }
        
        $currentLocation = $readingContext['location'];
        if (!$currentLocation) {
            return [
                'status' => 'error',
                'message' => 'Tôi không biết bạn đang đọc ở đâu. Hãy mở sách và AI sẽ tự động hiểu ngữ cảnh.'
            ];
        }
        
        // Generate contextual response based on query type
        $contextualResponses = $this->generateContextualReadingResponse($user_text_lower, $currentLocation, $contextMemory);
        
        return [
            'status' => 'success',
            'response' => [
                'content' => $contextualResponses['response'],
                'context_info' => $contextualResponses['context_info'],
                'suggestions' => $contextualResponses['suggestions'],
                'format' => 'contextual'
            ],
            'execution_time_ms' => 0,
            'session_id' => $this->session_id,
            'contextual_query' => true
        ];
    }
    
    /**
     * Generate appropriate response for contextual reading queries
     */
    private function generateContextualReadingResponse($query, $location, $contextMemory) {
        $book = $location['book'];
        $detailedLocation = $location['detailed_location'];
        
        // Get additional context
        $selectedText = $contextMemory->getContext('last_selected_text');
        $readingContext = $contextMemory->getContext('current_reading_context');
        
        $response = '';
        $contextInfo = [];
        $suggestions = [];
        
        // Analyze query intent
        if (preg_match('/đoạn này (hay|thú vị|tốt|xuất sắc)/u', $query)) {
            $response = "Bạn thấy đoạn tại $detailedLocation trong \"$book\" thú vị! ";
            
            if ($selectedText && $selectedText['text']) {
                $response .= "Đoạn bạn chọn: \"" . substr($selectedText['text'], 0, 150) . "...\" ";
                $response .= "có thể quan trọng vì nó thể hiện ý chính của tác giả.";
                $suggestions[] = "Tạo ghi chú cho đoạn này";
                $suggestions[] = "So sánh với nội dung trước đó";
            } else {
                $response .= "Có thể bạn muốn đánh dấu hoặc ghi chú lại đoạn này?";
                $suggestions[] = "Giải thích ý nghĩa đoạn này";
                $suggestions[] = "Tại sao đoạn này quan trọng?";
            }
            
        } elseif (preg_match('/chỗ này (khó hiểu|phức tạp|khó|không hiểu)/u', $query)) {
            $response = "Tôi hiểu bạn thấy khó hiểu đoạn tại $detailedLocation trong \"$book\". ";
            
            if ($selectedText && $selectedText['text']) {
                $response .= "Đoạn \"" . substr($selectedText['text'], 0, 100) . "...\" ";
                $response .= "có thể cần giải thích thêm. Hãy để tôi giúp bạn phân tích.";
            } else {
                $response .= "Hãy chọn đoạn cụ thể bạn muốn tôi giải thích.";
            }
            
            $suggestions[] = "Giải thích đoạn này một cách đơn giản";
            $suggestions[] = "Liên hệ với nội dung đã đọc trước";
            $suggestions[] = "Ví dụ minh họa cho đoạn này";
            
        } elseif (preg_match('/đoạn này|phần này|ở đây/u', $query)) {
            $response = "Bạn đang hỏi về đoạn tại $detailedLocation trong \"$book\". ";
            
            if ($selectedText && $selectedText['text']) {
                $response .= "Đoạn được chọn: \"" . substr($selectedText['text'], 0, 100) . "...\"";
            }
            
            $suggestions[] = "Giải thích nội dung đoạn này";
            $suggestions[] = "Tóm tắt ý chính";
            $suggestions[] = "Mối liên hệ với chương khác";
            
        } else {
            // Generic contextual response
            $response = "Tại vị trí hiện tại ($detailedLocation) trong \"$book\", ";
            
            if ($readingContext && $readingContext['activity_type'] === 'highlighting') {
                $response .= "bạn đang đánh dấu nội dung. Đây có thể là phần quan trọng.";
                $suggestions[] = "Ghi chú cho highlight này";
                $suggestions[] = "Tại sao đánh dấu đoạn này?";
            } else {
                $response .= "tôi có thể giúp bạn hiểu rõ hơn về nội dung.";
                $suggestions[] = "Giải thích đoạn này";
                $suggestions[] = "Tóm tắt phần vừa đọc";
            }
        }
        
        // Context info for display
        $contextInfo = [
            'location' => $detailedLocation,
            'book' => $book,
            'has_selection' => !empty($selectedText),
            'reading_activity' => $readingContext['activity_type'] ?? 'reading'
        ];
        
        return [
            'response' => $response,
            'context_info' => $contextInfo,
            'suggestions' => $suggestions
        ];
    }

    
    // ========== LEGACY METHODS (for backward compatibility) ==========
    
    /**
     * Legacy chat method - wrapper cho processQuery
     */
    public function chatWithAI($user_id, $message, $book_id = null, $context_data = null) {
        $this->user_id = $user_id;
        $this->user_role = $this->permission_manager->getUserRole($user_id);
        
        // Add book context to message if provided
        if ($book_id) {
            $book_info = $this->getBookInfo($book_id);
            if ($book_info) {
                $message = "Về sách '{$book_info['title']}': " . $message;
            }
        }
        
        $result = $this->processQuery($message, ['book_id' => $book_id, 'context_data' => $context_data]);
        
        if ($result['status'] === 'success') {
            // Handle different response formats
            $response_text = '';
            if (isset($result['response']['content'])) {
                // Broker-based response format
                $response_text = $result['response']['content'];
            } elseif (isset($result['message'])) {
                // Early return format (greetings, book recommendations, etc.)
                $response_text = $result['message'];
            }
            
            return [
                'conversation_id' => $this->session_id,
                'response' => $response_text,
                'tokens_used' => 0 // Legacy field
            ];
        } else {
            return [
                'conversation_id' => $this->session_id,
                'response' => $result['message'] ?? 'Đã xảy ra lỗi',
                'tokens_used' => 0
            ];
        }
    }

    
    /**
     * Legacy book recommendations
     */
    public function getBookRecommendations($user_id, $preferences = []) {
        $this->user_id = $user_id;
        $this->user_role = $this->permission_manager->getUserRole($user_id);
        
        $query = "Gợi ý sách cho tôi";
        if (!empty($preferences['genres'])) {
            $query .= " về thể loại " . implode(', ', $preferences['genres']);
        }
        
        $result = $this->processQuery($query);
        
        if ($result['status'] === 'success') {
            return $result['response']['content'];
        } else {
            return 'Không thể tạo gợi ý sách lúc này.';
        }
    }

    
    /**
     * Legacy summarize content
     */
    public function summarizeContent($book_id, $section = 'whole', $page_range = null) {
        $book_info = $this->getBookInfo($book_id);
        
        if (!$book_info) {
            throw new Exception('Book not found');
        }
        
        $query = "Tóm tắt ";
        if ($section === 'whole') {
            $query .= "cuốn sách '{$book_info['title']}'";
        } elseif ($section === 'chapter' && $page_range) {
            $query .= "chương {$page_range['start']} của sách '{$book_info['title']}'";
        }
        
        $result = $this->processQuery($query);
        
        if ($result['status'] === 'success') {
            return $result['response']['content'];
        } else {
            return 'Không thể tóm tắt nội dung lúc này.';
        }
    }

    
    /**
     * Legacy generate quiz
     */
    public function generateQuiz($book_id, $difficulty = 'medium', $num_questions = 5) {
        $book_info = $this->getBookInfo($book_id);
        
        if (!$book_info) {
            throw new Exception('Book not found');
        }
        
        $query = "Tạo {$num_questions} câu hỏi trắc nghiệm độ khó {$difficulty} về sách '{$book_info['title']}'";
        
        $result = $this->processQuery($query);
        
        if ($result['status'] === 'success') {
            return $result['response']['content'];
        } else {
            return 'Không thể tạo câu hỏi lúc này.';
        }
    }
    
    // ========== HELPER METHODS ==========

    
    /**
     * Get book info
     */
    private function getBookInfo($book_id) {
        $query = "SELECT title, author, description FROM books WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $book_id);
        $stmt->execute();

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    /**
     * Call OpenAI API (legacy helper)
     */
    private function callOpenAI($messages) {
        $data = [
            'model' => $this->model,
            'messages' => $messages,
            'max_tokens' => 1000,
            'temperature' => 0.7
        ];

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $this->api_key
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $this->api_url,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_TIMEOUT => 30
        ]);

        $response = curl_exec($ch);
        $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            throw new Exception('CURL Error: ' . $error);
        }

        if ($http_code !== 200) {
            throw new Exception('OpenAI API Error: HTTP ' . $http_code);
        }

        $result = json_decode($response, true);

        if (!$result || !isset($result['choices'][0]['message']['content'])) {
            throw new Exception('Invalid OpenAI API response');
        }

        return [
            'content' => $result['choices'][0]['message']['content'],
            'tokens_used' => $result['usage']['total_tokens'] ?? 0
        ];
    }
}

?>