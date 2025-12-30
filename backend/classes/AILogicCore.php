<?php
/**
 * AILogicCore - Set logic triệt để cho AI WebDocSach
 * 
 * Mục tiêu: Logic core đảm bảo:
 * 1. Nếu câu hỏi liên quan đến dữ liệu → truy vấn thật CSDL
 * 2. Nếu câu hỏi ngoài phạm vi → trả lời "Tôi chỉ có thể trả lời về WebDocSach"
 * 3. Nếu người dùng hỏi nối tiếp → dùng context_memory để hiểu và trả lời tiếp
 */

require_once __DIR__ . '/QueryRouter.php';
require_once __DIR__ . '/DBConnector.php';
require_once __DIR__ . '/ContextMemory.php';
// require_once __DIR__ . '/ReadingPositionTracker.php';
// require_once __DIR__ . '/BookmarkManager.php';
// require_once __DIR__ . '/ReadingContextHandler.php';
// Deep Content Analysis Classes
// require_once __DIR__ . '/ContentAnalyzer.php';
// require_once __DIR__ . '/ThemeExtractor.php';
// require_once __DIR__ . '/CharacterAnalyzer.php';
// require_once __DIR__ . '/MoodDetector.php';

class AILogicCore {
    private $queryRouter;
    private $dbConnector;
    private $contextMemory;
    private $sessionId;
    private $userId;
    
    // Deep Content Analysis Components
    private $contentAnalyzer;
    private $themeExtractor;
    private $characterAnalyzer;
    private $moodDetector;
    
    // Scope restrictions - Only answer about WebDocSach
    private $allowedTopics = [
        'books', 'sách', 'cuốn', 'tác phẩm', 'tiểu thuyết', 'book',
        'tìm', 'kiếm', 'search', 'clean', 'code', 'java', 'python',
        'users', 'người dùng', 'user', 'thành viên',
        'reading', 'đọc', 'tiến độ', 'lịch sử',
        'comments', 'bình luận', 'đánh giá', 'review',
        'webdocsach', 'hệ thống', 'thư viện',
        'tác giả', 'author', 'những', 'danh sách',
        'trang', 'page', 'bao nhiêu', 'có', 'đó', 'nào',
        'cuốn', 'trong', 'thư viện', 'xuất bản', 'viết',
        'nội dung', 'mô tả', 'kể về', 'nói về', 'về gì', 'content',
        'ai', 'kim', 'gi?', 'vi?t', 'nh?', // Handle encoding issues
        'số', 'đỏ', 'd?', 's?', // Common book titles with encoding issues
        'nhà', 'giả', 'gia', 'là', 'gì', 'về', 'nói',  // Add more content-related words
        'do', 'publisher', 'nhà xuất bản', 'publish' // Publisher-related terms
    ];
    
    private $restrictedTopics = [
        'thời tiết', 'weather', 
        'chính trị', 'politics', 'bầu cử', 'tổng thống', 'đảng phái', 'election', 'president', // [FIX] Thêm từ khóa chính trị
        'y tế', 'medicine', 'bệnh viện', 'thuốc',
        'tài chính', 'finance', 'chứng khoán', 
        'tin tức', 'news', 
        'giải trí', 'entertainment', 'xổ số', 'bóng đá'
    ];
    
    public function __construct($sessionId = null, $userId = null) {
        $this->sessionId = $sessionId ?: 'session_' . uniqid();
        $this->userId = $userId;
        
        $this->queryRouter = new QueryRouter();
        $this->dbConnector = new DBConnector();
        $this->contextMemory = new ContextMemory($this->sessionId);
        
        // Initialize Deep Content Analysis Components - TEMPORARILY DISABLED
        // These classes are not yet implemented, so we'll initialize them as null
        $this->contentAnalyzer = null; // new ContentAnalyzer();
        $this->themeExtractor = null; // new ThemeExtractor();
        $this->characterAnalyzer = null; // new CharacterAnalyzer();
        $this->moodDetector = null; // new MoodDetector();
    }
    
    /**
     * Main processing function - SET LOGIC TRIỆT ĐỂ với ngữ cảnh nâng cao
     */
    public function processQuery($userMessage) {
        $startTime = microtime(true);
        
        try {
            // PRIORITY: Force search for specific keywords BEFORE any other processing
            $forceSearchMap = [
                'đầu tư' => ['đầu tư', 'investment'], // Only investment-specific terms
                'd?u tu' => ['đầu tư', 'investment'], // Encoding fallback
                'dau tu' => ['đầu tư', 'investment'], // No diacritics fallback
                'tài chính' => ['tài chính', 'finance'], // Only finance-specific terms
                't?i ch?nh' => ['tài chính', 'finance'], // Encoding fallback
                'tai chinh' => ['tài chính', 'finance'], // No diacritics fallback
                'kinh doanh' => ['kinh doanh', 'business'], // Only business-specific terms
                'văn học' => ['văn học', 'literature'], // Only literature-specific terms
                'v?n h?c' => ['văn học', 'literature'], // Encoding fallback
                'van hoc' => ['văn học', 'literature'], // No diacritics fallback
                's?ch v? van h?c' => ['văn học', 'literature'], // Full phrase with encoding issues
                'sach ve van hoc' => ['văn học', 'literature'], // Full phrase no diacritics
                'tiểu thuyết' => ['tiểu thuyết', 'novel'], // Only novel-specific terms
                'ti?u thuy?t' => ['tiểu thuyết', 'novel'], // Encoding fallback
                'tieu thuyet' => ['tiểu thuyết', 'novel'], // No diacritics fallback
                's?ch v? ti?u thuy?t' => ['tiểu thuyết', 'novel'], // Full phrase with encoding
                'sach ve tieu thuyet' => ['tiểu thuyết', 'novel'], // Full phrase no diacritics
                'investment' => ['đầu tư', 'investment'],
                'finance' => ['tài chính', 'finance'],
                'business' => ['kinh doanh', 'business'],
                'literature' => ['văn học', 'literature']
            ];
            
            // Special handling for list all books requests - very flexible pattern
            if (preg_match('/s.*ch.*th.*vi.*n|danh.*s.*ch|li.*t.*k.*|t.*t.*c.*s.*ch/iu', $userMessage) && 
                preg_match('/th.*vi.*n|library/iu', $userMessage)) {

                $analysis = ['entities' => ['query_type' => 'search_books', 'search_keyword' => 'list_all', 'search_terms' => ['list_all', 'all_books']], 'actions' => []];
                
                $result = $this->dbConnector->handleBookQuery($analysis);
                
                if ($result['success'] && !empty($result['data'])) {
                    $this->updateContextWithBookResult($result);
                    $message = $this->dbConnector->formatResponseForAI($result);
                    return $this->createResponse(true, $message, 'force_search', $result['data'], $startTime);
                } else {
                    return $this->createResponse(false, $result['message'] ?? 'Không tìm thấy sách phù hợp', 'force_search', [], $startTime);
                }
            }
            
            foreach ($forceSearchMap as $keyword => $searchTerms) {
                if (stripos($userMessage, $keyword) !== false) {
                    error_log("DEBUG: Force search triggered for keyword: " . $keyword);
                    $analysis = ['entities' => ['query_type' => 'search_books', 'search_keyword' => $keyword, 'search_terms' => $searchTerms], 'actions' => []];
                    
                    $result = $this->dbConnector->handleBookQuery($analysis);
                    
                    if ($result['success'] && !empty($result['data'])) {
                        $this->updateContextWithBookResult($result);
                        $message = $this->dbConnector->formatResponseForAI($result);
                        return $this->createResponse(true, $message, 'force_search', $result['data'], $startTime);
                    } else {
                        return $this->createResponse(false, $result['message'] ?? 'Không tìm thấy sách phù hợp', 'force_search', [], $startTime);
                    }
                }
            }
            
            // Step 0: PRIORITY CHECK - Handle book info questions BEFORE contextual processing
            // This prevents contextual book questions from being routed as general queries
            if (preg_match('/(?:có|mấy|bao nhiêu).*(?:chương|chapter|trang|page)/ui', $userMessage) || 
                preg_match('/(?:chương|chapter|trang|page).*(?:có|mấy|bao nhiêu)/ui', $userMessage) ||
                preg_match('/(?:cuốn|sách)?\s*(?:này|đó|kia)?\s*(?:thuộc|là)?\s*(?:thể loại|loại|genre|category)/ui', $userMessage) ||
                preg_match('/(?:thể loại|loại|genre|category).*(?:của|cuốn|sách)?\s*(?:này|đó|kia)?/ui', $userMessage)) {
                
                // Determine what type of book info question
                $isChapterQuestion = preg_match('/(?:chương|chapter)/ui', $userMessage);
                $isPageQuestion = preg_match('/(?:trang|page)/ui', $userMessage);
                $isCategoryQuestion = preg_match('/(?:thể loại|loại|genre|category)/ui', $userMessage);
                
                error_log("DEBUG: PRIORITY - Book info question detected (chapters: $isChapterQuestion, pages: $isPageQuestion, category: $isCategoryQuestion)");
                
                $bookTitle = $this->extractBookTitleFromMessage($userMessage);
                
                // If no title extracted, try to get from current context
                if (!$bookTitle) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    error_log("DEBUG: Current book from context: " . ($currentBook ?: 'NULL'));
                    if ($currentBook) {
                        $bookTitle = $currentBook;
                        error_log("DEBUG: Using book title from context: $bookTitle");
                    } else {
                        error_log("DEBUG: No current_book in context");
                    }
                } else {
                    error_log("DEBUG: Book title extracted from message: $bookTitle");
                }
                
                // [FIX QUAN TRỌNG]: Nếu không có tên sách, HỎI LẠI NGƯỜI DÙNG ngay lập tức
                if (empty($bookTitle)) {
                    $subject = $isPageQuestion ? "số trang" : ($isChapterQuestion ? "số chương" : "thể loại");
                    return $this->createResponse(
                        true, // Success=true để hiển thị bình thường
                        "Bạn đang muốn hỏi về $subject của cuốn sách nào? Vui lòng nêu tên sách (ví dụ: 'Sách Clean Code có bao nhiêu trang?').",
                        'clarification_needed',
                        null,
                        $startTime
                    );
                }
                
                // Nếu đã có tên sách (từ tin nhắn hoặc ngữ cảnh), truy vấn CSDL
                $bookResult = $this->dbConnector->getBookByTitle($bookTitle);
                
                if ($bookResult['success'] && !empty($bookResult['data'])) {
                    $book = $bookResult['data'][0];
                    
                    if ($isChapterQuestion) {
                        $chapterCount = $book['chapter_count'] ?? 0;
                        $response = $chapterCount > 0 
                            ? "Cuốn '{$book['title']}' có {$chapterCount} chương."
                            : "Cuốn '{$book['title']}' chưa có thông tin về số chương.";
                        $this->updateContextWithBookResult($bookResult);
                        return $this->createResponse(true, $response, 'database_chapters', $bookResult['data'], $startTime);
                    } elseif ($isPageQuestion) {
                        $pageCount = $book['total_pages'] ?? 0;
                        $response = $pageCount > 0 
                            ? "Cuốn '{$book['title']}' có {$pageCount} trang."
                            : "Cuốn '{$book['title']}' chưa có thông tin về số trang.";
                        $this->updateContextWithBookResult($bookResult);
                        return $this->createResponse(true, $response, 'database_pages', $bookResult['data'], $startTime);
                    } elseif ($isCategoryQuestion) {
                        $categories = $book['categories'] ?? '';
                        $response = !empty($categories) 
                            ? "Cuốn '{$book['title']}' thuộc thể loại: {$categories}."
                            : "Cuốn '{$book['title']}' chưa có thông tin về thể loại.";
                        $this->updateContextWithBookResult($bookResult);
                        return $this->createResponse(true, $response, 'database_categories', $bookResult['data'], $startTime);
                    }
                }
                
                // Nếu tìm tên sách nhưng không thấy trong CSDL
                return $this->createResponse(
                    false, 
                    "Xin lỗi, tôi không tìm thấy cuốn sách nào có tên '$bookTitle' trong hệ thống.", 
                    'book_not_found', 
                    [], 
                    $startTime
                );
            }
            
            // Step 1: Check for contextual references and resolve them SECOND
            error_log("DEBUG: Checking contextual reference for: " . $userMessage);
            if ($this->contextMemory->hasContextualReference($userMessage)) {
                error_log("DEBUG: Found contextual reference, resolving...");
                $resolvedData = $this->contextMemory->resolveReferences($userMessage);
                $originalMessage = $userMessage;
                $userMessage = $resolvedData['resolved_message'];
                
                error_log("Context resolution:");
                error_log("Original: " . $originalMessage);
                error_log("Resolved: " . $userMessage);
                error_log("Context used: " . json_encode($resolvedData['context_used']));
                
                // If we have a query_type hint from context resolution, use it
                if (isset($resolvedData['query_type']) && isset($resolvedData['context_used']['current_book'])) {
                    // Apply context directly to analysis
                    $contextualAnalysis = [
                        'query_type' => 'book_query',
                        'entities' => [
                            'book_title' => $resolvedData['context_used']['current_book'],
                            'query_type' => $resolvedData['query_type']
                        ],
                        'actions' => [],
                        'confidence' => 95
                    ];
                    
                    error_log("DEBUG: Using direct contextual analysis: " . json_encode($contextualAnalysis));
                    
                    // Step 3: Route to appropriate handler directly
                    $result = $this->routeQuery($userMessage, $contextualAnalysis);
                    
                    // Step 4: STRICT DATABASE VALIDATION - Không được tự tạo nội dung
                    if (isset($result['strict_database_only']) && $result['strict_database_only']) {
                        // Chỉ trả về đúng dữ liệu từ database
                        return $this->createResponse(
                            $result['success'],
                            $result['message'], // Raw data from database
                            $result['source'],
                            $result['data'],
                            $startTime
                        );
                    }
                    
                    // Step 5: Save to context memory
                    $this->saveToContext($userMessage, $result, $contextualAnalysis);
                    
                    // Step 6: Return formatted response
                    return $this->createResponse(
                        $result['success'],
                        $result['message'],
                        $result['source'] ?? 'unknown',
                        $result['data'] ?? null,
                        $startTime
                    );
                }
            } else {
                error_log("DEBUG: No contextual reference found");
            }
            
            // Step 1: Validate query scope AFTER context resolution
            $scopeValidation = $this->validateQueryScope($userMessage);
            if (!$scopeValidation['allowed']) {
                return $this->createResponse(
                    false,
                    $scopeValidation['message'],
                    'scope_restricted',
                    null,
                    $startTime
                );
            }
            
            // Step 2: Analyze query with router
            $routerResult = $this->queryRouter->classifyQuery($userMessage);
            error_log("Query analysis: " . json_encode($routerResult));
            
            // Convert QueryRouter result to expected format, preserving enhanced data
            $analysis = [
                'query_type' => $routerResult['type'],
                'entities' => [],
                'actions' => [],
                'confidence' => $routerResult['confidence']
            ];
            
            // Preserve enhanced QueryRouter data
            if (isset($routerResult['extracted_title'])) {
                $analysis['entities']['book_title'] = $routerResult['extracted_title'];
                error_log("Using extracted title from router: " . $routerResult['extracted_title']);
            }
            
            // Preserve contextual flag
            if (isset($routerResult['is_contextual'])) {
                $analysis['is_contextual'] = $routerResult['is_contextual'];
                error_log("Copying is_contextual flag to analysis: " . ($routerResult['is_contextual'] ? 'TRUE' : 'FALSE'));
            }
            
            if (isset($routerResult['is_page_query']) && $routerResult['is_page_query']) {
                $analysis['entities']['query_type'] = 'book_pages';
                error_log("Setting query_type to book_pages based on router analysis");
            }
            
            if (isset($routerResult['is_author_query']) && $routerResult['is_author_query']) {
                $analysis['entities']['query_type'] = 'author_of_book';
                error_log("Setting query_type to author_of_book based on router analysis");
            }
            
            if (isset($routerResult['is_content_query']) && $routerResult['is_content_query']) {
                $analysis['entities']['query_type'] = 'book_description';
                error_log("Setting query_type to book_description based on router analysis");
            }
            
            if (isset($routerResult['is_publisher_query']) && $routerResult['is_publisher_query']) {
                $analysis['entities']['query_type'] = 'publisher_of_book';
                error_log("Setting query_type to publisher_of_book based on router analysis");
            }
            
            // Basic entity extraction for book titles (fallback) - Skip author searches
            if (!isset($analysis['entities']['book_title']) && strpos(mb_strtolower($userMessage), 'sách') !== false) {
                // Don't extract title from author search patterns
                if (!preg_match('/sách\s+(?:của|viết bởi|bởi)\s+/ui', $userMessage)) {
                    // Simple pattern to extract potential book title
                    if (preg_match('/sách\s+[""]?([^""\?\.!]+)[""]?/ui', $userMessage, $matches)) {
                        $analysis['entities']['book_title'] = trim($matches[1]);
                    }
                }
            }
            
            // Step 3: Route to appropriate handler
            $result = $this->routeQuery($userMessage, $analysis);
            
            // Step 4: STRICT DATABASE VALIDATION - Không được tự tạo nội dung
            if (isset($result['strict_database_only']) && $result['strict_database_only']) {
                // Chỉ trả về đúng dữ liệu từ database
                return $this->createResponse(
                    $result['success'],
                    $result['message'], // Raw data from database
                    $result['source'],
                    $result['data'],
                    $startTime
                );
            }
            
            // Step 5: Save to context memory
            $this->saveToContext($userMessage, $result, $analysis);
            
            // Step 6: Return formatted response
            return $this->createResponse(
                $result['success'],
                $result['message'],
                $result['source'] ?? 'unknown',
                $result['data'] ?? null,
                $startTime
            );
            
        } catch (Exception $e) {
            error_log("AILogicCore Error: " . $e->getMessage());
            return $this->createResponse(
                false,
                "Đã xảy ra lỗi khi xử lý câu hỏi của bạn. Vui lòng thử lại.",
                'system_error',
                null,
                $startTime
            );
        }
    }
    
    /**
     * Validate query scope - Chỉ trả lời về WebDocSach
     */
    private function validateQueryScope($message) {
        $lowerMessage = mb_strtolower($message, 'UTF-8');
        
        // 1. Quét danh sách cấm cứng (Restricted Topics)
        foreach ($this->restrictedTopics as $topic) {
            // Dùng strpos để bắt dính từ khóa
            if (strpos($lowerMessage, $topic) !== false) {
                return [
                    'allowed' => false,
                    'message' => "Xin lỗi, tôi chỉ là AI hỗ trợ đọc sách. Tôi không thể trả lời các câu hỏi về chủ đề '$topic' (chính trị, xã hội, đời tư...). Bạn hãy hỏi tôi về sách nhé!"
                ];
            }
        }
        
        // Check for allowed topics or contextual queries
        $hasAllowedTopic = false;
        foreach ($this->allowedTopics as $topic) {
            if (strpos($lowerMessage, $topic) !== false) {
                $hasAllowedTopic = true;
                break;
            }
        }
        
        // Allow contextual queries even without explicit topics
        $isContextual = $this->isContextualQuery($lowerMessage);
        
        // Allow very short queries that are likely about books
        $isShortBookQuery = (strlen(trim($lowerMessage)) <= 10 && 
                           (strpos($lowerMessage, 'sách') !== false || 
                            strpos($lowerMessage, 'book') !== false ||
                            strpos($lowerMessage, 's?ch') !== false));
        
        // Check if message contains a known book title
        $isPotentialBookTitle = $this->containsKnownBookTitle($lowerMessage);
        
        // Allow general greetings and common chat phrases
        $isGeneralChat = $this->isGeneralChatQuery($lowerMessage);
        
        // Be more permissive - only block if explicitly restricted
        if (!$hasAllowedTopic && !$isContextual && !$isShortBookQuery && !$isPotentialBookTitle && !$isGeneralChat && $this->isDefinitelyOutOfScope($lowerMessage)) {
            return [
                'allowed' => false,
                'message' => "Tôi là AI Assistant của WebDocSach. Tôi chỉ có thể giúp bạn tìm hiểu về sách, tác giả, người dùng và các hoạt động đọc trong hệ thống. Bạn có thể hỏi tôi về:\n• Tìm sách, tác giả\n• Thông tin người dùng\n• Lịch sử đọc, tiến độ\n• Bình luận, đánh giá\n• Thống kê hệ thống"
            ];
        }
        
        return ['allowed' => true, 'message' => ''];
    }
    
    /**
     * Check if query is general chat (greetings, etc.)
     */
    private function isGeneralChatQuery($message) {
        $generalChatKeywords = [
            'chào', 'hello', 'hi', 'xin chào', 'hôm nay', 'thế nào', 'như thế nào',
            'bạn là ai', 'bạn có thể', 'giúp tôi', 'cảm ơn', 'thank', 'bye', 'tạm biệt',
            'ok', 'được', 'rồi', 'ừ', 'uh', 'à', 'ờ', 'vậy', 'thế', 'gì vậy'
        ];
        
        foreach ($generalChatKeywords as $keyword) {
            if (strpos($message, $keyword) !== false) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Kiểm tra xem tin nhắn có chắc chắn nằm ngoài phạm vi sách/thư viện không
     * Giúp tránh tìm kiếm vô ích cho các từ khóa không liên quan
     */
    private function isDefinitelyOutOfScope($message) {
        $outOfScopePatterns = [
            // Thời tiết, tin tức
            '/thời tiết|weather|mưa|nắng|nóng|lạnh|độ ẩm/',
            '/tin tức|news|báo|xã hội|chính trị|politics/',
            
            // Thể thao, giải trí
            '/bóng đá|football|world cup|euro|thể thao|sport/',
            '/âm nhạc|music|ca sĩ|singer|phim|movie/',
            
            // Tài chính cá nhân (không phải sách về tài chính)
            '/giá cổ phiếu|stock price|bitcoin|crypto|tỷ giá|exchange rate/',
            '/xổ số|lottery|số đề|gambling/',
            
            // Y tế cá nhân
            '/bệnh|sick|đau|pain|thuốc|medicine|bác sĩ|doctor/',
            '/covid|corona|vaccine|tiêm chủng/',
            
            // Nấu ăn, du lịch (trừ khi là sách)
            '/nấu ăn|cooking|công thức|recipe|du lịch|travel|khách sạn/',
            
            // Spam/troll
            '/hahaha|lol|lmao|wtf|fuck|shit|damn/',
            '/123|456|test|aaaa|bbbb/',
        ];
        
        foreach ($outOfScopePatterns as $pattern) {
            if (preg_match($pattern, $message)) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Check if message contains a known book title
     */
    private function containsKnownBookTitle($message) {
        // Quick check for common book titles that might appear in queries
        $commonBookTitles = [
            'tắt đèn', 'clean code', 'kinh tế học', 'python', 'java',
            'nhà giả kim', 'đắc nhân tâm', 'sapiens', 'atomic habits',
            'thinking fast and slow', 'the lean startup', 'design patterns'
        ];
        
        foreach ($commonBookTitles as $title) {
            if (strpos($message, $title) !== false) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Check if query is contextual
     */
    private function isContextualQuery($message) {
        $contextualKeywords = ['đó', 'này', 'nó', 'cuốn đó', 'sách đó', 'người đó'];
        
        foreach ($contextualKeywords as $keyword) {
            if (strpos($message, $keyword) !== false) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Route query to appropriate handler
     */
    private function routeQuery($message, $analysis) {
        error_log("DEBUG: Routing query: " . $analysis['query_type']);
        error_log("DEBUG: Full analysis: " . json_encode($analysis));
        
        // Process enhanced QueryRouter output
        if (isset($analysis['extracted_title'])) {
            $analysis['entities']['book_title'] = $analysis['extracted_title'];
            error_log("DEBUG: Using extracted title from QueryRouter: " . $analysis['extracted_title']);
        }
        
        if (isset($analysis['is_page_query']) && $analysis['is_page_query']) {
            $analysis['entities']['query_type'] = 'book_pages';
            error_log("DEBUG: Detected page query, setting query_type to book_pages");
        }
        
        // Convert QueryRouter result to expected format if not already converted
        if (!isset($analysis['entities'])) {
            $analysis = [
                'query_type' => $analysis['type'],
                'entities' => [],
                'actions' => [],
                'confidence' => $analysis['confidence']
            ];
        }
        
        // CRITICAL: If book_title was extracted from query AND it's NOT a contextual query, use it
        // For contextual queries, we should use context instead of forcing extracted title
        if (isset($analysis['entities']['book_title']) && !empty($analysis['entities']['book_title'])) {
            // Check if this is a contextual query that should use context instead
            $isContextualQuery = isset($analysis['is_contextual']) && $analysis['is_contextual'];
            error_log("🔧 DEBUG: analysis is_contextual = " . (isset($analysis['is_contextual']) ? ($analysis['is_contextual'] ? 'TRUE' : 'FALSE') : 'NOT_SET'));
            error_log("🔧 DEBUG: isContextualQuery = " . ($isContextualQuery ? 'TRUE' : 'FALSE'));
            
            if (!$isContextualQuery) {
                $extractedTitle = $analysis['entities']['book_title'];
                error_log("FORCING extracted book title over context: " . $extractedTitle);
                // Don't let context override extracted title for non-contextual queries!
            } else {
                error_log("✅ CONTEXTUAL QUERY detected - NOT forcing extracted title, will use context instead");
                // Remove the extracted title so context can be used
                unset($analysis['entities']['book_title']);
            }
        }
        
        // Special handling for book_pages in stats_query - route to book_query with context
        if ($analysis['query_type'] === 'stats_query' && 
            isset($analysis['entities']['query_type']) && 
            $analysis['entities']['query_type'] === 'book_pages') {
            
            error_log("DEBUG: stats_query with book_pages detected!");
            
            // Check if book_title was extracted from query first
            if (isset($analysis['entities']['book_title']) && !empty($analysis['entities']['book_title'])) {
                // Book title extracted from query - route to book_query
                $analysis['query_type'] = 'book_query';
                error_log("DEBUG: Converting stats_query to book_query with extracted title: " . $analysis['entities']['book_title']);
            }
            // Otherwise try to inject current book context if available
            else {
                $currentBook = $this->contextMemory->getCurrentBook();
                if ($currentBook) {
                    $analysis['entities']['book_title'] = $currentBook;
                    $analysis['query_type'] = 'book_query'; // Route to book_query
                    error_log("Routing book_pages query to book_query with context: " . $currentBook);
                } else {
                    // No context available, suggest being more specific
                    error_log("DEBUG: No context available for stats_query");
                    return [
                        'success' => false,
                        'response' => 'Bạn muốn hỏi về số trang của sách nào? Vui lòng nêu rõ tên sách.',
                        'message' => 'Bạn muốn hỏi về số trang của sách nào? Vui lòng nêu rõ tên sách.',
                        'source' => 'no_context_available'
                    ];
                }
            }
        }
        
        error_log("DEBUG: Final query_type before switch: " . $analysis['query_type']);
        


        switch ($analysis['query_type']) {
            case 'recommendation':
                // 1. Kiểm tra xem có book name cụ thể trong query không ("sách giống Little Women")
                $explicitBook = null;
                
                // Pattern phải có tên sách cụ thể BẮT ĐẦU bằng chữ hoa
                if (preg_match('/(?:giống|tương tự|như)\s+["\']?([A-ZĐÀ-Ỹ][A-Za-zĐÀ-Ỹđà-ỹ0-9\s]{2,})["\']?/u', $message, $matches)) {
                    $candidate = trim($matches[1]);
                    // Validate: Phải có ít nhất 1 chữ hoa và không chứa từ chung chung
                    $invalidWords = ['cho tôi', 'với tôi', 'nào', 'gì', 'sách này', 'cuốn này', 'nó', 'của tôi', 'về tôi', 'cho mình', 'với mình'];
                    $hasCapital = preg_match('/[A-ZĐÀ-Ỹ]/', $candidate);
                    $isValid = $hasCapital && strlen($candidate) > 3;
                    
                    if ($isValid) {
                        foreach ($invalidWords as $invalid) {
                            if (stripos($candidate, $invalid) !== false) {
                                $isValid = false;
                                break;
                            }
                        }
                    }
                    
                    if ($isValid) {
                        $explicitBook = $candidate;
                        error_log("DEBUG: Found valid explicit book: $explicitBook");
                    } else {
                        error_log("DEBUG: Rejected invalid candidate: $candidate");
                    }
                }
                
                // 2. Kiểm tra có topic cụ thể không ("gợi ý sách về lập trình")
                $topic = null;
                if (preg_match('/(?:gợi ý|recommend|đề xuất|tư vấn)\s+sách\s+(?:về|thuộc|chủ đề)\s+([^\?!.\n]+)/iu', $message, $matches)) {
                    $topic = trim($matches[1]);
                    error_log("DEBUG: Found topic in recommendation query: $topic");
                }
                
                // 3. Kiểm tra context book (nhưng CHỈ khi có từ "tương tự" hoặc "giống")
                $useContext = preg_match('/(?:tương tự|giống|như|similar)/iu', $message);
                $currentBook = null;
                
                if ($explicitBook) {
                    $currentBook = $explicitBook;
                } elseif ($useContext) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        error_log("DEBUG: Using context book: $currentBook");
                    }
                }
                
                // 4. Ưu tiên: Topic > Explicit Book > Context > Fallback
                if ($topic) {
                    // Có topic cụ thể -> Tìm sách theo topic
                    $analysis['entities']['topic'] = $topic;
                    $result = $this->dbConnector->handleRecommendationQuery($analysis, null);
                    
                    // Nếu tìm thấy sách theo topic
                    if ($result['success'] && !empty($result['data'])) {
                        return $result;
                    }
                    
                    // Nếu không tìm thấy -> Fallback to popular
                    $fallbackResult = $this->dbConnector->getPopularBooks(5);
                    if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                        $message = "Không tìm thấy sách về '$topic'. Đây là những cuốn sách phổ biến khác:\n\n";
                        foreach ($fallbackResult['data'] as $index => $book) {
                            $message .= ($index + 1) . ". '{$book['title']}' - {$book['author']}\n";
                        }
                        return [
                            'success' => true,
                            'message' => trim($message),
                            'data' => $fallbackResult['data'],
                            'source' => 'popular_books_fallback'
                        ];
                    }
                }
                
                // 5. Nếu có book (explicit hoặc context) -> Thực hiện truy vấn CSDL
                if ($currentBook) {
                    $result = $this->dbConnector->handleRecommendationQuery($analysis, $currentBook);
                    
                    if ($result['success'] && !empty($result['data'])) {
                        $result['message'] = "Dựa trên cuốn '$currentBook', đây là những sách tương tự có trong thư viện:";
                        if (isset($result['formatted'])) {
                            unset($result['formatted']); 
                        }
                        $result['message'] = $this->dbConnector->formatResponseForAI($result);
                    }
                    
                    // [FALLBACK] Nếu không tìm thấy sách tương tự
                    if (!$result['success'] || empty($result['data'])) {
                        $fallbackResult = $this->dbConnector->getPopularBooks(5);
                        if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                            $message = "Không tìm thấy sách tương tự với '$currentBook'. Đây là các sách phổ biến:\n\n";
                            foreach ($fallbackResult['data'] as $index => $book) {
                                $message .= ($index + 1) . ". '{$book['title']}' - {$book['author']}\n";
                            }
                            return [
                                'success' => true,
                                'message' => trim($message),
                                'data' => $fallbackResult['data'],
                                'source' => 'popular_books_fallback'
                            ];
                        }
                    }
                    
                    return $result;
                } 
                
                // 6. Nếu KHÔNG có ngữ cảnh và KHÔNG có topic -> [FALLBACK] Gợi ý sách phổ biến
                else {
                    // Cold Start Problem Solution: Fallback to Popular Books
                    $fallbackResult = $this->dbConnector->getPopularBooks(5);
                    
                    if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                        $message = "📚 Vì bạn chưa có lịch sử đọc, đây là những cuốn sách phổ biến nhất được mọi người yêu thích:\n\n";
                        foreach ($fallbackResult['data'] as $index => $book) {
                            $message .= ($index + 1) . ". '{$book['title']}' - {$book['author']}\n";
                        }
                        
                        return [
                            'success' => true,
                            'message' => trim($message),
                            'data' => $fallbackResult['data'],
                            'source' => 'popular_books_cold_start'
                        ];
                    }
                    
                    // Nếu fallback cũng thất bại -> Hỏi lại người dùng
                    return [
                        'success' => true,
                        'message' => "Bạn muốn tìm sách tương tự với cuốn nào? Vui lòng nêu tên sách cụ thể có trong hệ thống.",
                        'source' => 'recommendation_no_context'
                    ];
                }
                
                // Update context nếu tìm thấy sách
                if ($result['success'] && !empty($result['data'])) {
                    $this->updateContextWithBookResult($result);
                    if (!isset($result['message']) || empty($result['message'])) {
                        $result['message'] = $this->dbConnector->formatResponseForAI($result);
                    }
                }
                return $result;
                
            case 'book_search':
                // 1. Ưu tiên tìm theo Tác giả
                if (preg_match('/(?:sách|tác phẩm)\s+(?:của|viết bởi|bởi)\s+(.+?)$/iu', $message, $matches)) {
                    $authorName = trim($matches[1]);
                    $authorName = preg_replace('/\b(là|gì|nào)\b/iu', '', $authorName);
                    
                    $analysis['entities']['author'] = trim($authorName);
                    
                    // Gọi DBConnector
                    $result = $this->dbConnector->handleBookQuery($analysis);
                    
                    // [FIX QUAN TRỌNG] Gán source để dễ debug
                    $result['source'] = 'author_search_result';
                } 
                else {
                    // 2. Tìm kiếm chung
                    $searchKeyword = $this->extractSearchKeyword($message);
                    
                    if ($searchKeyword) {
                        $analysis['entities']['query_type'] = 'search_books';
                        $analysis['entities']['search_keyword'] = $searchKeyword;
                    } else {
                        $analysis['entities']['query_type'] = 'list_books';
                    }
                    
                    $result = $this->dbConnector->handleBookQuery($analysis);
                }
                
                // [FIX SỬA LỖI NULL RESPONSE]
                if ($result['success'] && !empty($result['data'])) {
                    $this->updateContextWithBookResult($result);
                    
                    // Kiểm tra xem message có tồn tại không, nếu không thì tạo mặc định
                    if (empty($result['message'])) {
                        $count = is_array($result['data']) ? count($result['data']) : 1;
                        $result['message'] = "Tìm thấy $count kết quả phù hợp:";
                    }
                    
                    // Format lại cho đẹp (thêm số thứ tự, xuống dòng)
                    $result['message'] = $this->dbConnector->formatResponseForAI($result);
                } 
                elseif ($result['success'] && empty($result['message'])) {
                     // Trường hợp success=true nhưng không có data và message (hiếm gặp)
                     $result['message'] = "Đã thực hiện yêu cầu nhưng không có dữ liệu trả về.";
                }
                
                return $result;
            case 'contextual_query':
                // Check if book_title was extracted from query first
                if (isset($analysis['entities']['book_title']) && !empty($analysis['entities']['book_title'])) {
                    // Book title extracted from query - route to book_query
                    $analysis['query_type'] = 'book_query';
                    error_log("Using extracted book title for contextual query: " . $analysis['entities']['book_title']);
                }
                // Otherwise try to use context memory
                else {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        // Use context - modify analysis to use current book
                        $analysis['entities']['book_title'] = $currentBook;
                        $analysis['query_type'] = 'book_query';
                        error_log("Using context for contextual query: " . $currentBook);
                    } else {
                        // No context - customize message based on query type
                        $contextMessage = 'Bạn đang muốn hỏi về sách nào?';
                        
                        if (isset($analysis['entities']['query_type'])) {
                            switch ($analysis['entities']['query_type']) {
                                case 'publisher_of_book':
                                    $contextMessage = 'Bạn muốn biết nhà xuất bản của sách nào? Vui lòng nêu tên sách.';
                                    break;
                                case 'author_of_book':
                                    $contextMessage = 'Bạn muốn biết tác giả của sách nào? Vui lòng nêu tên sách.';
                                    break;
                                case 'book_pages':
                                    $contextMessage = 'Bạn muốn biết số trang của sách nào? Vui lòng nêu tên sách.';
                                    break;
                                case 'book_description':
                                    $contextMessage = 'Bạn muốn biết nội dung của sách nào? Vui lòng nêu tên sách.';
                                    break;
                                default:
                                    $contextMessage = 'Bạn đang muốn hỏi về sách nào? Vui lòng nêu rõ tên sách.';
                            }
                        }
                        
                        return [
                            'success' => false,
                            'message' => $contextMessage,
                            'source' => 'contextual_no_context'
                        ];
                    }
                }
                // Fall through to book_query case
            case 'book_info':
                // Handle book information queries - route to book_query
                $analysis['query_type'] = 'book_query';
                error_log("Routing book_info to book_query");
                
                // [NEW] Handle contextual queries (sách này, nó, cuốn này)
                if (isset($analysis['is_contextual']) && $analysis['is_contextual']) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        $analysis['entities']['book_title'] = $currentBook;
                        error_log("🎯 Contextual query detected, using remembered book: " . $currentBook);
                        
                        // Determine the specific query type based on the question
                        if (isset($analysis['is_content_query']) && $analysis['is_content_query']) {
                            $analysis['entities']['query_type'] = 'book_description';
                        } elseif (isset($analysis['is_author_query']) && $analysis['is_author_query']) {
                            $analysis['entities']['query_type'] = 'author_of_book';
                        } elseif (isset($analysis['is_page_query']) && $analysis['is_page_query']) {
                            $analysis['entities']['query_type'] = 'book_pages';
                        } else {
                            // Default to description if not sure
                            $analysis['entities']['query_type'] = 'book_description';
                        }
                    } else {
                        return [
                            'success' => false,
                            'response' => 'Tôi không nhớ bạn vừa hỏi về sách nào. Bạn có thể nêu rõ tên sách được không?',
                            'message' => 'Tôi không nhớ bạn vừa hỏi về sách nào. Bạn có thể nêu rõ tên sách được không?',
                            'source' => 'contextual_no_context'
                        ];
                    }
                }
                // Fall through to book_query case
            case 'book_query':
                // ONLY use context if no book_title was extracted from query
                if (isset($analysis['entities']['query_type']) && 
                    $analysis['entities']['query_type'] === 'book_description' && 
                    !isset($analysis['entities']['book_title'])) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        $analysis['entities']['book_title'] = $currentBook;
                        error_log("Using context book for description query: " . $currentBook);
                    } else {
                        // No context available, suggest being more specific
                        return [
                            'success' => false,
                            'response' => 'Bạn muốn hỏi về nội dung sách nào? Vui lòng nêu rõ tên sách.',
                            'message' => 'Bạn muốn hỏi về nội dung sách nào? Vui lòng nêu rõ tên sách.',
                            'source' => 'no_context_available'
                        ];
                    }
                }
                
                // If asking for author but no book_title extracted, use context
                if (isset($analysis['entities']['query_type']) && 
                    $analysis['entities']['query_type'] === 'author_of_book' && 
                    !isset($analysis['entities']['book_title'])) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        $analysis['entities']['book_title'] = $currentBook;
                        error_log("Using context book for author query: " . $currentBook);
                    } else {
                        // No context available, suggest being more specific
                        return [
                            'success' => false,
                            'response' => 'Bạn muốn hỏi về tác giả của sách nào? Vui lòng nêu rõ tên sách.',
                            'message' => 'Bạn muốn hỏi về tác giả của sách nào? Vui lòng nêu rõ tên sách.',
                            'source' => 'no_context_available'
                        ];
                    }
                }
                
                // If asking for page count but no book_title extracted, use context
                if (isset($analysis['entities']['query_type']) && 
                    $analysis['entities']['query_type'] === 'book_pages' && 
                    !isset($analysis['entities']['book_title'])) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        $analysis['entities']['book_title'] = $currentBook;
                        error_log("Using context book for page query: " . $currentBook);
                    } else {
                        // No context available, suggest being more specific
                        return [
                            'success' => false,
                            'response' => 'Bạn muốn hỏi về số trang của sách nào? Vui lòng nêu rõ tên sách.',
                            'message' => 'Bạn muốn hỏi về số trang của sách nào? Vui lòng nêu rõ tên sách.',
                            'source' => 'no_context_available'
                        ];
                    }
                }
                
                // If asking for publisher but no book_title extracted, use context
                if (isset($analysis['entities']['query_type']) && 
                    $analysis['entities']['query_type'] === 'publisher_of_book' && 
                    !isset($analysis['entities']['book_title'])) {
                    $currentBook = $this->contextMemory->getCurrentBook();
                    if ($currentBook) {
                        $analysis['entities']['book_title'] = $currentBook;
                        error_log("Using context book for publisher query: " . $currentBook);
                    } else {
                        // No context available, suggest being more specific
                        return [
                            'success' => false,
                            'response' => 'Bạn muốn hỏi về nhà xuất bản của sách nào? Vui lòng nêu rõ tên sách.',
                            'message' => 'Bạn muốn hỏi về nhà xuất bản của sách nào? Vui lòng nêu rõ tên sách.',
                            'source' => 'no_context_available'
                        ];
                    }
                }
                
                // 1. Thử tìm kiếm chính xác (Logic cũ)
                $result = $this->dbConnector->handleBookQuery($analysis);
                
                // [FIX MỚI] 2. Fallback: Nếu tìm chính xác thất bại, thử Tìm kiếm Từ khóa (Search Mờ)
                if (!$result['success'] && isset($analysis['entities']['book_title'])) {
                    $bookTitle = $analysis['entities']['book_title'];
                    
                    // Log để debug
                    error_log("Exact match failed for '$bookTitle'. Trying keyword search fallback...");
                    
                    // Gọi hàm tìm kiếm rộng (tìm trong cả tiêu đề, mô tả, tác giả...)
                    $fallbackResult = $this->dbConnector->searchBooksByKeyword($bookTitle);
                    
                    // Nếu tìm kiếm rộng thành công -> Dùng kết quả này thay thế
                    if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                        $result = $fallbackResult;
                        $result['message'] = "Tôi không tìm thấy sách tên chính xác là '$bookTitle', nhưng tìm thấy kết quả tương tự:";
                        error_log("Fallback search successful for '$bookTitle'. Found " . count($fallbackResult['data']) . " results.");
                    }
                }
                
                // [FIX] Nếu sau khi fallback vẫn thất bại -> Trả về lỗi
                if (!$result['success']) {
                     return [
                        'success' => false,
                        'message' => $result['message'] ?? "Xin lỗi, tôi không tìm thấy cuốn sách nào liên quan đến '" . ($analysis['entities']['book_title'] ?? 'sách này') . "' trong thư viện.",
                        'source' => 'book_not_found_final',
                        'data' => null
                    ];
                }
                
                $this->updateContextWithBookResult($result);
                // Format response for better display - EXCEPT for specific queries that already have formatted responses
                if ($result['success'] && !empty($result['data'])) {
                    // Don't override message for specific query types that already have proper responses
                    if (!isset($result['source']) || !in_array($result['source'], ['book_author_query', 'book_publisher_query', 'book_content_query', 'book_pages_query'])) {
                        $result['message'] = $this->dbConnector->formatResponseForAI($result);
                    }
                }
                return $result;
                
            case 'user_query':
                $result = $this->dbConnector->handleUserQuery($analysis);
                if ($result['success'] && !empty($result['data'])) {
                    $result['message'] = $this->dbConnector->formatResponseForAI($result);
                }
                return $result;
                
            case 'reading_session_query':
                $result = $this->dbConnector->handleReadingSessionQuery($analysis);
                if ($result['success'] && !empty($result['data'])) {
                    $result['message'] = $this->dbConnector->formatResponseForAI($result);
                }
                return $result;
                
            case 'comment_review_query':
                $result = $this->dbConnector->handleCommentQuery($analysis);
                if ($result['success'] && !empty($result['data'])) {
                    $result['message'] = $this->dbConnector->formatResponseForAI($result);
                }
                return $result;
                
            case 'stats_query':
                $result = $this->dbConnector->handleStatsQuery($analysis);
                if ($result['success'] && !empty($result['data'])) {
                    $result['message'] = $this->dbConnector->formatResponseForAI($result);
                }
                return $result;
                
            case 'book_stats':
                // [THÊM MỚI] Case xử lý hỏi bình luận/thống kê
                // 1. Ưu tiên 1: Tìm tên sách trong câu hỏi (nếu người dùng nói rõ "bình luận của Số Đỏ")
                $targetBook = $analysis['entities']['book_title'] ?? null;
                
                // 2. Ưu tiên 2: Lấy từ Ngữ cảnh (Context) nếu câu hỏi là "sách này", "cuốn đó"
                if (!$targetBook) {
                    $targetBook = $this->contextMemory->getCurrentBook();
                }
                
                // 3. Xử lý
                if ($targetBook) {
                    // Nếu đã biết sách nào -> Gọi hàm đếm
                    return $this->dbConnector->getCommentCountByBook($targetBook);
                } else {
                    // Nếu không biết sách nào -> Hỏi lại hoặc trả về thống kê chung
                    $sysStats = $this->dbConnector->getSystemStats();
                    $total = $sysStats['data']['total_comments'] ?? 0;
                    
                    return [
                        'success' => true, // Vẫn là true để hiển thị tin nhắn
                        'message' => "Tổng toàn bộ thư viện có $total bình luận.\n\nBạn muốn xem số lượng bình luận của cuốn sách nào cụ thể? (Ví dụ: 'Bình luận của Số Đỏ')",
                        'source' => 'system_stats_fallback'
                    ];
                }
                
            case 'contextual_reading_query':
                // Handle "đoạn này hay", "chỗ này khó hiểu" - requires reading position
                require_once __DIR__ . '/ReadingContextHandler.php';
                $contextHandler = new ReadingContextHandler();
                $readingPosition = $this->contextMemory->getReadingPosition();
                $result = $contextHandler->handleContextualQuery($userMessage, $this->userId, $readingPosition);
                return $result;
                
            case 'reading_position_query':
                // Handle "đang đọc ở đâu", "tiến độ thế nào"
                require_once __DIR__ . '/ReadingContextHandler.php';
                $contextHandler = new ReadingContextHandler();
                $currentBook = $this->contextMemory->getCurrentBook();
                $result = $contextHandler->handleProgressQuery($this->userId, $currentBook);
                return $result;
                
            case 'bookmark_query':
                // Handle "bookmark của tôi", "đánh dấu trang này"
                require_once __DIR__ . '/ReadingContextHandler.php';
                $contextHandler = new ReadingContextHandler();
                $currentBook = $this->contextMemory->getCurrentBook();
                $result = $contextHandler->handleBookmarkQuery($this->userId, $currentBook);
                return $result;
                
            case 'progress_query':
                // Handle "tiến độ đọc", "đã đọc bao nhiêu"
                require_once __DIR__ . '/ReadingPositionTracker.php';
                $tracker = new ReadingPositionTracker();
                $result = $tracker->getReadingStats($this->userId);
                if ($result['success']) {
                    $suggestions = $tracker->suggestContinueReading($this->userId);
                    if ($suggestions['success'] && !empty($suggestions['data'])) {
                        $result['message'] .= "\n\n" . $suggestions['message'];
                        foreach ($suggestions['data'] as $suggestion) {
                            $result['message'] .= "\n• " . $suggestion['suggestion'];
                        }
                    }
                }
                return $result;
                
            case 'recommendation_query':
                // Handle book recommendation queries
                $currentBook = $this->contextMemory->getCurrentBook();
                if ($currentBook && isset($analysis['entities']['recommendation_type']) && 
                    $analysis['entities']['recommendation_type'] === 'similar_contextual') {
                    
                    // Find similar books based on current book context
                    $result = $this->dbConnector->handleRecommendationQuery($analysis, $currentBook);
                    
                    // [FALLBACK] Nếu không tìm thấy sách tương tự, trả về popular books
                    if (!$result['success'] || empty($result['data'])) {
                        $fallbackResult = $this->dbConnector->getPopularBooks(5);
                        if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                            $message = "Không tìm thấy sách tương tự với '$currentBook'. Đây là các sách phổ biến khác:\n\n";
                            foreach ($fallbackResult['data'] as $index => $book) {
                                $message .= ($index + 1) . ". '{$book['title']}' - {$book['author']}\n";
                            }
                            return [
                                'success' => true,
                                'message' => trim($message),
                                'data' => $fallbackResult['data'],
                                'source' => 'popular_books_fallback'
                            ];
                        }
                    }
                    
                    // Don't format again - recommendation query already formatted
                    return $result;
                } else {
                    // [FALLBACK] Không có context -> Trả về popular books
                    $fallbackResult = $this->dbConnector->getPopularBooks(5);
                    if ($fallbackResult['success'] && !empty($fallbackResult['data'])) {
                        $message = "📚 Vì bạn chưa có lịch sử đọc, đây là những cuốn sách phổ biến nhất:\n\n";
                        foreach ($fallbackResult['data'] as $index => $book) {
                            $message .= ($index + 1) . ". '{$book['title']}' - {$book['author']}\n";
                        }
                        return [
                            'success' => true,
                            'message' => trim($message),
                            'data' => $fallbackResult['data'],
                            'source' => 'popular_books_cold_start'
                        ];
                    }
                    
                    return [
                        'success' => false,
                        'message' => 'Bạn muốn tìm sách tương tự với cuốn nào? Vui lòng nêu rõ tên sách.',
                        'source' => 'recommendation_no_context'
                    ];
                }
                
            // ========== DEEP CONTENT ANALYSIS CASES ==========
            case 'content_analysis_query':
                return $this->handleContentAnalysisQuery($message, $analysis);
                
            case 'character_analysis_query':
                return $this->handleCharacterAnalysisQuery($message, $analysis);
                
            case 'motivation_analysis_query':
                return $this->handleMotivationAnalysisQuery($message, $analysis);
                
            case 'emotion_analysis_query':
                return $this->handleEmotionAnalysisQuery($message, $analysis);
                
            case 'theme_analysis_query':
                return $this->handleThemeAnalysisQuery($message, $analysis);
                
            case 'comparison_analysis_query':
                return $this->handleComparisonAnalysisQuery($message, $analysis);
                
            case 'mood_analysis_query':
                return $this->handleMoodAnalysisQuery($message, $analysis);
                
            default:
                return $this->handleUnknownQuery($message, $analysis);
        }
        
        return [
            'success' => false,
            'message' => 'Không thể xử lý câu hỏi này.',
            'source' => 'routing_failed'
        ];
    }
    
    /**
     * Update context when book result is found
     */
    /**
     * CẬP NHẬT LOGIC: Lưu ngữ cảnh linh hoạt hơn
     * Giúp AI nhớ sách ngay cả khi tìm thấy nhiều kết quả
     */
    private function updateContextWithBookResult($result) {
        // Chỉ xử lý nếu kết quả thành công và có dữ liệu
        if ($result['success'] && !empty($result['data'])) {
            $book = null;
            
            // Trường hợp 1: Data là mảng các sách (kết quả tìm kiếm)
            if (is_array($result['data'])) {
                // Lấy cuốn sách ĐẦU TIÊN làm ngữ cảnh (thường là kết quả chính xác nhất)
                // [FIX]: Thay đổi logic từ === 1 sang > 0
                if (count($result['data']) > 0 && isset($result['data'][0])) {
                    $book = $result['data'][0];
                    // Log để debug: xác nhận đã lưu sách nào
                    error_log("Context Memory Update: Auto-selected first book: " . $book['title']);
                }
            } 
            // Trường hợp 2: Data là object sách đơn lẻ (chi tiết sách)
            else {
                $book = $result['data'];
            }
            
            // Thực hiện lưu vào ContextMemory
            if ($book && isset($book['title'])) {
                $this->contextMemory->setCurrentBook($book['title']);
                
                if (isset($book['author'])) {
                    $this->contextMemory->setCurrentAuthor($book['author']);
                }
                
                // [MỚI] Lưu thêm ID sách nếu có để truy vấn chính xác hơn sau này
                if (isset($book['id'])) {
                    $this->contextMemory->addContext('current_book_id', $book['id']);
                }
            }
        }
    }
    
    /**
     * Handle unknown query with AI fallback (with restrictions)
     */
    /**
     * Handle unknown query with intelligent fallback
     */
    private function handleUnknownQuery($message, $analysis) {
        $lowerMessage = mb_strtolower($message, 'UTF-8');
        $trimMessage = trim($message);
        
        // 1. [ƯU TIÊN 1] Greeting - Chào hỏi xã giao
        // Bắt tất cả các dạng chào hỏi, kể cả có thêm text
        if (preg_match('/^(xin chào|chào|hello|hi|hey|chao ban|hế lô|helo)$/ui', $trimMessage)) {
            return [
                'success' => true,
                'message' => 'Xin chào! Tôi là AI Assistant của WebDocSach. Tôi có thể giúp bạn tìm sách, thông tin tác giả và hỗ trợ việc đọc sách. Bạn cần tìm cuốn nào?',
                'source' => 'greeting'
            ];
        }

        // 2. [ƯU TIÊN 2 - MỚI] Identity/Persona - Câu hỏi đời tư
        // Xử lý câu hỏi về tuổi, tên, người tạo
        if (preg_match('/(bao nhiêu tuổi|sinh năm|ai tạo ra|bạn tên gì|con ai|bạn là ai)/ui', $trimMessage)) {
            return [
                'success' => true,
                'message' => "Tôi là AI Assistant của WebDocSach. Tôi là một chương trình máy tính được thiết kế để giúp bạn khám phá thế giới sách, nên tôi không có tuổi tác hay cuộc sống cá nhân. Nhưng tôi biết rất nhiều về sách đấy!",
                'source' => 'bot_identity'
            ];
        }
        
        // 3. [ƯU TIÊN 3 - FIX] Smart Fallback: Coi tin nhắn lạ là Tên Sách
        // Nếu tin nhắn ngắn (< 50 ký tự) và không phải lệnh hệ thống
        // NHƯNG bỏ qua các từ chào hỏi cơ bản
        $isBasicGreeting = preg_match('/^(xin chào|chào|hello|hi|hey|ok|thanks|cảm ơn|bye|tạm biệt)$/ui', $trimMessage);
        if (strlen($trimMessage) < 50 && !$this->isDefinitelyOutOfScope($lowerMessage) && !$isBasicGreeting) {
            
            // Thử tìm kiếm trong CSDL
            $searchResult = $this->dbConnector->searchBooksByKeyword($trimMessage);
            
            // TRƯỜNG HỢP A: Tìm thấy sách (User gõ đúng tên sách)
            if ($searchResult['success'] && !empty($searchResult['data'])) {
                $this->updateContextWithBookResult($searchResult);
                $book = $searchResult['data'][0];
                
                return [
                    'success' => true,
                    'message' => "Tôi đoán bạn đang tìm cuốn sách '{$book['title']}' của tác giả {$book['author']} đúng không?\n\nTôi đã tìm thấy nó trong thư viện.",
                    'source' => 'smart_fallback_search_success',
                    'data' => $searchResult['data']
                ];
            } 
            
            // TRƯỜNG HỢP B: [FIX CHO "fghjkl"] Tìm không thấy -> Báo lỗi tìm kiếm
            // Thay vì fallback xuống câu chào chung chung, ta báo thẳng là không tìm thấy
            else {
                return [
                    'success' => true, // True để hiện tin nhắn
                    'message' => "Xin lỗi, tôi đã cố gắng tìm kiếm nhưng không thấy cuốn sách hay nội dung nào khớp với từ khóa '$trimMessage' trong thư viện WebDocSach.\n\nBạn có thể kiểm tra lại chính tả hoặc thử từ khóa khác nhé.",
                    'source' => 'smart_fallback_search_failed'
                ];
            }
        }
        
        // Check if this might be a book title query (logic cũ giữ lại)
        if ($this->containsKnownBookTitle($lowerMessage)) {
            // Try to search for the book directly
            $bookAnalysis = [
                'query_type' => 'book_query',
                'entities' => [
                    'book_title' => trim($lowerMessage)
                ],
                'actions' => [],
                'confidence' => 90
            ];
            
            $result = $this->dbConnector->handleBookQuery($bookAnalysis);
            if ($result['success']) {
                $this->updateContextWithBookResult($result);
                if (!empty($result['data'])) {
                    $book = is_array($result['data']) ? $result['data'][0] : $result['data'];
                    return [
                        'success' => true,
                        'message' => "Tôi tìm thấy sách '{$book['title']}' của tác giả {$book['author']}. Bạn muốn biết thêm thông tin gì về cuốn sách này?",
                        'source' => 'book_title_direct_search',
                        'data' => $result['data']
                    ];
                }
            }
        }
        
        // 3. Các logic fallback cũ (Help, Thank you...) giữ nguyên ở dưới...
        if (strpos($lowerMessage, 'help') !== false || strpos($lowerMessage, 'giúp') !== false) {
            return [
                'success' => true,
                'message' => 'Xin chào! Tôi là AI Assistant của WebDocSach. Tôi có thể giúp bạn tìm hiểu về sách, tác giả, người dùng và các hoạt động trong hệ thống. Bạn muốn hỏi gì?',
                'source' => 'greeting'
            ];
        }
        
        if (strpos($lowerMessage, 'help') !== false || strpos($lowerMessage, 'giúp') !== false) {
            return [
                'success' => true,
                'message' => 'Tôi có thể giúp bạn:\n• Tìm sách theo tên hoặc tác giả\n• Xem thông tin chi tiết sách\n• Tìm hiểu về người dùng\n• Xem thống kê hệ thống\n• Trả lời câu hỏi về hoạt động đọc\n\nVí dụ: "Tìm sách Clean Code", "Những cuốn sách có trong thư viện?", "Sách đó có bao nhiêu trang?"',
                'source' => 'help'
            ];
        }
        
        // Handle common general queries with helpful responses
        $lowerMessage = mb_strtolower($message, 'UTF-8');
        
        // Greeting patterns
        if (preg_match('/^(xin chào|chào|hello|hi|hey)\s*$/ui', trim($message))) {
            return [
                'success' => true,
                'message' => 'Xin chào! Tôi là AI Assistant của WebDocSach. Tôi có thể giúp bạn tìm sách, tác giả, thống kê đọc và nhiều thứ khác. Bạn muốn khám phá gì hôm nay?',
                'source' => 'greeting'
            ];
        }
        
        // Thank you patterns
        if (preg_match('/(cảm ơn|cám ơn|thanks|thank you)/ui', $message)) {
            return [
                'success' => true,
                'message' => 'Rất vui được giúp bạn! Nếu có thắc mắc gì khác về sách hoặc WebDocSach, đừng ngần ngại hỏi nhé.',
                'source' => 'gratitude'
            ];
        }
        
        // General questions about capabilities
        if (preg_match('/(bạn có thể|có thể làm|giúp được|làm được)/ui', $message)) {
            return [
                'success' => true,
                'message' => 'Tôi có thể giúp bạn: tìm sách theo tên/tác giả, xem thống kê đọc, gợi ý sách phù hợp, trả lời về tính năng WebDocSach, và trò chuyện về sách. Bạn muốn thử tính năng nào?',
                'source' => 'capabilities'
            ];
        }
        
        // If we can't understand, try AI API with restrictions
        return $this->callRestrictedAI($message, $analysis);
    }
    
    /**
     * Call AI API với giới hạn phạm vi
     */
    private function callRestrictedAI($message, $analysis) {
        // CRITICAL FIX: Detect questions about book chapters and handle with database data only
        $messageClean = mb_strtolower($message, 'UTF-8');
        if (preg_match('/(?:có|mấy|bao nhiêu).*(?:chương|chapter)/ui', $message) || 
            preg_match('/(?:chương|chapter).*(?:có|mấy|bao nhiêu)/ui', $message)) {
            
            // Try to extract book title from the message
            $bookTitle = $this->extractBookTitleFromMessage($message);
            if ($bookTitle) {
                $bookResult = $this->dbConnector->getBookByTitle($bookTitle);
                if ($bookResult['success'] && !empty($bookResult['data'])) {
                    $book = $bookResult['data'][0];
                    $chapterCount = $book['chapter_count'] ?? 0;
                    
                    if ($chapterCount > 0) {
                        return [
                            'success' => true,
                            'message' => "Cuốn '{$book['title']}' trong hệ thống có {$chapterCount} chương.",
                            'source' => 'database_chapters',
                            'data' => $bookResult['data']
                        ];
                    } else {
                        return [
                            'success' => true,
                            'message' => "Cuốn '{$book['title']}' đã có trong hệ thống nhưng chưa được chia chương. Bạn có thể liên hệ admin để cập nhật thông tin chi tiết.",
                            'source' => 'database_no_chapters',
                            'data' => $bookResult['data']
                        ];
                    }
                }
            }
            
            // If no book found or extracted, return generic database-only message
            return [
                'success' => true,
                'message' => 'Xin lỗi, tôi chỉ có thể cung cấp thông tin về số chương dựa trên dữ liệu có sẵn trong hệ thống. Hiện tại hệ thống chưa có thông tin chi tiết về số chương của sách này. Bạn có thể liên hệ admin để cập nhật thông tin sách.',
                'source' => 'database_only_chapters',
                'note' => 'AI không được tạo thông tin giả mạo về số chương'
            ];
        }
        
        // Create system prompt with balanced restrictions
        $systemPrompt = "Bạn là AI Assistant của WebDocSach - hệ thống thư viện sách trực tuyến.\n\n";
        $systemPrompt .= "HƯỚNG DẪN TRUY CẬP:\n";
        $systemPrompt .= "1. Tập trung chính vào WebDocSach, sách, tác giả, hoạt động đọc\n";
        $systemPrompt .= "2. Có thể trả lời các câu hỏi chung một cách ngắn gọn, nhưng luôn liên kết về sách\n";
        $systemPrompt .= "3. TRÁNH: chính trị, y tế chuyên sâu, tài chính phức tạp, tin tức thời sự\n";
        $systemPrompt .= "4. Luôn khuyến khích người dùng khám phá thư viện sách\n";
        $systemPrompt .= "5. Trả lời thân thiện, nhiệt tình về bất kỳ điều gì liên quan đến sách và đọc\n";
        $systemPrompt .= "6. **QUAN TRỌNG**: KHÔNG BAO GIỜ tạo ra thông tin giả mạo về số chương, số trang, hoặc chi tiết cụ thể của sách mà không có trong database.\n";
        $systemPrompt .= "7. Nếu không biết thông tin cụ thể về sách, hãy thừa nhận và hướng dẫn người dùng tìm nguồn chính thức.\n\n";
        
        // Add current database context
        $systemPrompt .= "DỮ LIỆU HIỆN TẠI:\n";
        $systemPrompt .= $this->getDatabaseContext();
        
        try {
            // Call Groq API (same as before but with restricted prompt)
            $apiKey = OPENAI_API_KEY; // Use API key from config
            $url = 'https://api.groq.com/openai/v1/chat/completions';
            
            $data = [
                'model' => 'llama-3.1-8b-instant',
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => $message]
                ],
                'max_tokens' => 500,
                'temperature' => 0.3
            ];
            
            $response = $this->makeHttpRequest($url, $data, $apiKey);
            
            if ($response && isset($response['choices'][0]['message']['content'])) {
                $aiResponse = trim($response['choices'][0]['message']['content']);
                
                // Validate AI response doesn't contain restricted topics
                if ($this->validateAIResponse($aiResponse)) {
                    return [
                        'success' => true,
                        'message' => $aiResponse,
                        'source' => 'ai_restricted'
                    ];
                }
            }
            
        } catch (Exception $e) {
            error_log("Restricted AI API Error: " . $e->getMessage());
        }
        
        // Fallback if AI fails or gives restricted response
        return [
            'success' => true,
            'message' => 'Xin chào! Tôi là AI Assistant của WebDocSach. Tôi có thể giúp bạn tìm hiểu về sách, tác giả, hoạt động đọc và các tính năng của thư viện. Bạn muốn hỏi gì về WebDocSach?',
            'source' => 'fallback_helpful'
        ];
    }
    
    /**
     * Extract book title from chapter question
     */
    private function extractBookTitleFromMessage($message) {
        // Common patterns for book titles in chapter questions
        $patterns = [
            // Pattern for "sách [title] có bao nhiêu chương/trang"
            '/(?:sách|cuốn)\s*["\'""]?([^"\'""]+?)["\'""]?\s*(?:có|mấy|bao nhiêu)/ui',
            // Pattern for "chương/trang của [title]"
            '/(?:chương|chapter|trang|page).*(?:của|in|of)\s*["\'""]?([^"\'""]+)["\'""]?/ui',
            // Pattern for "thể loại của [title]" - explicit book in category question
            '/(?:thể loại|loại|genre|category).*(?:của|cuốn|sách)\s*["\'""]?([^"\'""]+?)["\'""]?/ui',
            // Pattern to capture full title before "có bao nhiêu chương/trang" (but not contextual references)
            '/^([A-Za-z][^?!.]+?)\s*(?:có|mấy|bao nhiêu).*(?:chương|chapter|trang|page)/ui',
            // Pattern for explicit book titles in category questions (not contextual)
            '/^([A-Za-z][^?!.]{5,}?)\s*(?:thuộc|là)?\s*(?:thể loại|loại|genre|category)/ui'
        ];
        
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message, $matches)) {
                $title = trim($matches[1]);
                // Clean up common words that might be captured (but keep "The" for English titles)
                $title = preg_replace('/^(?:sách|cuốn)\s+/ui', '', $title);
                $title = preg_replace('/\s+(?:này|đó|kia|this|that|cuốn)$/ui', '', $title);
                
                // Don't return single words or contextual references that are likely not book titles
                $invalidTitles = ['có', 'mấy', 'bao', 'nhiêu', 'trang', 'chương', 'page', 'chapter', 'thể', 'loại', 'genre', 'category', 'thuộc', 'thuôc', 'là', 'gì', 'này', 'đó', 'kia', 'cuốn'];
                
                // Additional validation: reject if contains only contextual references + typos
                $contextualPatterns = [
                    '/^(này|đó|kia)\s*(thuộc|thuôc|là)/ui',
                    '/^(thuộc|thuôc|là)\s*(này|đó|kia)/ui',
                    '/^(này|đó|kia)\s*(thuộc|thuôc)/ui'
                ];
                
                $isContextualOnly = false;
                foreach ($contextualPatterns as $contextPattern) {
                    if (preg_match($contextPattern, $title)) {
                        $isContextualOnly = true;
                        break;
                    }
                }
                
                if (!$isContextualOnly && strlen($title) > 3 && !in_array(mb_strtolower($title, 'UTF-8'), $invalidTitles)) {
                    return $title;
                }
            }
        }
        
        return null;
    }
    
    /**
     * Validate AI response doesn't contain restricted content
     */
    private function validateAIResponse($response) {
        $lowerResponse = mb_strtolower($response, 'UTF-8');
        
        foreach ($this->restrictedTopics as $topic) {
            if (strpos($lowerResponse, $topic) !== false) {
                error_log("AI response contains restricted topic: $topic");
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * Get database context for AI
     */
    private function getDatabaseContext() {
        try {
            $context = "";
            
            // Get recent books
            $booksResult = $this->dbConnector->getAllBooks(10);
            if ($booksResult['success']) {
                $context .= "Sách mới nhất:\n";
                foreach ($booksResult['data'] as $book) {
                    $context .= "• '{$book['title']}' - {$book['author']}\n";
                }
                $context .= "\n";
            }
            
            // Get system stats
            $statsResult = $this->dbConnector->getSystemStats();
            if ($statsResult['success']) {
                $stats = $statsResult['data'];
                $context .= "Thống kê hệ thống:\n";
                $context .= "• Tổng số sách: {$stats['total_books']}\n";
                $context .= "• Tổng số người dùng: {$stats['total_users']}\n";
                $context .= "• Tổng số bình luận: {$stats['total_comments']}\n\n";
            }
            
            return $context;
            
        } catch (Exception $e) {
            error_log("Error getting database context: " . $e->getMessage());
            return "Dữ liệu hệ thống WebDocSach đang được tải...\n\n";
        }
    }
    
    /**
     * Make HTTP request to AI API
     */
    private function makeHttpRequest($url, $data, $apiKey) {
        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ];
        
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        
        if (curl_errno($ch)) {
            $curlError = curl_error($ch);
            curl_close($ch);
            throw new Exception('cURL Error: ' . $curlError);
        }
        
        curl_close($ch);
        
        if ($httpCode !== 200) {
            error_log("HTTP Error $httpCode - Response: " . substr($response, 0, 500));
            throw new Exception("HTTP Error: $httpCode - " . ($response ? substr($response, 0, 100) : 'No response'));
        }

        // Handle potential UTF-16 surrogate issues in the response
        $cleanResponse = $response;
        if (strpos($response, '\u') !== false) {
            // Fix common UTF-16 surrogate issues
            $cleanResponse = preg_replace('/\\\\u(?![0-9a-fA-F]{4})[0-9a-fA-F]{1,3}/', '', $response);
            $cleanResponse = preg_replace('/\\\\u[dD][89aAbB][0-9a-fA-F]{2}(?!\\\\u[dD][c-fC-F][0-9a-fA-F]{2})/', '', $cleanResponse);
        }

        $decoded = json_decode($cleanResponse, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            error_log("JSON Decode Error: " . json_last_error_msg());
            error_log("Raw response: " . substr($response, 0, 1000));
            error_log("Clean response: " . substr($cleanResponse, 0, 1000));
            
            // Try with different options
            $decoded = json_decode($cleanResponse, true, 512, JSON_INVALID_UTF8_IGNORE);
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception('JSON Decode Error: ' . json_last_error_msg());
            }
        }
        
        return $decoded;
    }
    
    /**
     * Save interaction to context memory với ngữ cảnh nâng cao
     */
    private function saveToContext($message, $result, $analysis) {
        try {
            // Save full conversation với metadata
            $this->contextMemory->addConversation($message, $result['message']);
            
            // Extract và save entities từ kết quả
            if ($result['success'] && isset($result['data'])) {
                $this->extractAndSaveEntities($result['data'], $analysis);
            }
            
            // CHỈ update book context khi query là book_query (hỏi về sách cụ thể)
            // KHÔNG update khi là book_search (tìm kiếm) vì book_title là search keyword
            if (isset($analysis['entities']['book_title']) && 
                isset($analysis['query_type']) && 
                $analysis['query_type'] === 'book_query') {
                $this->contextMemory->setCurrentBook($analysis['entities']['book_title']);
            }
            
            // Update author context nếu có
            if (isset($analysis['entities']['author'])) {
                $this->contextMemory->setCurrentAuthor($analysis['entities']['author']);
            }
            
        } catch (Exception $e) {
            error_log("Error saving to context: " . $e->getMessage());
        }
    }
    
    /**
     * Extract và save entities từ database result
     * CHỈ lưu sách ĐẦU TIÊN để tránh ghi đè context
     */
    private function extractAndSaveEntities($data, $analysis) {
        if (is_array($data) && !empty($data)) {
            // CHỈ lấy sách đầu tiên (quan trọng nhất)
            $firstItem = $data[0];
            if (isset($firstItem['title'])) {
                $this->contextMemory->setCurrentBook($firstItem['title']);
            }
            if (isset($firstItem['author'])) {
                $this->contextMemory->setCurrentAuthor($firstItem['author']);
            }
        } else if (is_object($data)) {
            if (isset($data->title)) {
                $this->contextMemory->setCurrentBook($data->title);
            }
            if (isset($data->author)) {
                $this->contextMemory->setCurrentAuthor($data->author);
            }
        }
    }
    
    /**
     * Create standardized response
     */
    private function createResponse($success, $message, $source, $data = null, $startTime = null) {
        $response = [
            'success' => $success,
            'response' => $message,
            'source' => $source,
            'timestamp' => time()
        ];
        
        if ($data !== null) {
            $response['data'] = $data;
        }
        
        if ($startTime !== null) {
            $processingTime = round((microtime(true) - $startTime) * 1000, 2);
            $response['processing_time_ms'] = $processingTime;
        }
        
        return $response;
    }
    
    /**
     * Get current context for debugging
     */
    public function getCurrentContext() {
        return $this->contextMemory->getCurrentContext();
    }
    
    /**
     * Get conversation context cho debugging
     */
    public function getConversationContext($message = null) {
        if ($message) {
            return $this->contextMemory->getConversationContext($message);
        }
        return $this->contextMemory->getRecentConversations(5);
    }
    
    /**
     * Get current entities từ context
     */
    public function getCurrentEntities() {
        $context = $this->contextMemory->getCurrentContext();
        return [
            'current_book' => $this->contextMemory->getCurrentBook(),
            'current_author' => $this->contextMemory->getCurrentAuthor(),
            'reading_position' => $this->contextMemory->getReadingPosition(),
            'recent_conversations' => $this->contextMemory->getRecentConversations(3)
        ];
    }
    
    /**
     * Get query execution log
     */
    public function getQueryLog() {
        return $this->dbConnector->getQueryLog();
    }
    
    /**
     * Clear context
     */
    public function clearContext() {
        $this->contextMemory->clearContext();
    }
    
    /**
     * Set reading position for user
     */
    public function setReadingPosition($bookTitle, $page, $chapter = null) {
        if ($this->userId) {
            $tracker = new ReadingPositionTracker();
            
            // Get book ID
            $dbResult = $this->dbConnector->getBookByTitle($bookTitle);
            if ($dbResult['success'] && !empty($dbResult['data'])) {
                $bookId = $dbResult['data'][0]['id'];
                
                // Update in database
                $result = $tracker->updatePosition($this->userId, $bookId, $page, $chapter, $this->sessionId);
                
                // Update in context memory
                $this->contextMemory->setReadingPosition($bookTitle, $page, $chapter);
                
                return $result;
            }
        }
        
        // Just update context if no user ID
        $this->contextMemory->setReadingPosition($bookTitle, $page, $chapter);
        return [
            'success' => true,
            'message' => "Đã ghi nhớ vị trí đọc: trang $page cuốn ' $bookTitle '" . ($chapter ? " - $chapter" : "")
        ];
    }
    
    /**
     * Get current reading position
     */
    public function getCurrentReadingPosition() {
        return $this->contextMemory->getReadingPosition();
    }
    
    /**
     * Create bookmark at current position
     */
    public function createBookmark($note = null) {
        if (!$this->userId) {
            return [
                'success' => false,
                'message' => 'Cần đăng nhập để tạo bookmark'
            ];
        }
        
        $position = $this->contextMemory->getReadingPosition();
        if (!$position) {
            return [
                'success' => false,
                'message' => 'Cần biết vị trí đang đọc để tạo bookmark'
            ];
        }
        
        $bookManager = new BookmarkManager();
        $dbResult = $this->dbConnector->getBookByTitle($position['book']);
        
        if ($dbResult['success'] && !empty($dbResult['data'])) {
            $bookId = $dbResult['data'][0]['id'];
            return $bookManager->createBookmark(
                $this->userId, 
                $bookId, 
                $position['page'], 
                $position['chapter'],
                null,
                $note
            );
        }
        
        return [
            'success' => false,
            'message' => 'Không tìm thấy thông tin sách để tạo bookmark'
        ];
    }
    
    /**
     * Get reading suggestions for user
     */
    public function getReadingSuggestions() {
        if (!$this->userId) {
            return [
                'success' => false,
                'message' => 'Cần đăng nhập để xem gợi ý đọc'
            ];
        }
        
        $tracker = new ReadingPositionTracker();
        return $tracker->suggestContinueReading($this->userId);
    }
    
    // ========== DEEP CONTENT ANALYSIS HANDLERS ==========
    
    /**
     * Handle content analysis queries (messages, themes, meanings)
     */
    private function handleContentAnalysisQuery($message, $analysis) {
        // Content analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích nội dung đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách như tác giả, số trang, mô tả.',
            'source' => 'content_analysis_disabled'
        ];
    }
    
    /**
     * Handle character analysis queries  
     */
    private function handleCharacterAnalysisQuery($message, $analysis) {
        // Character analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích nhân vật đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách.',
            'source' => 'character_analysis_disabled'
        ];
    }
    
    /**
     * Handle motivation analysis queries
     */
    private function handleMotivationAnalysisQuery($message, $analysis) {
        // Motivation analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích động lực đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách.',
            'source' => 'motivation_analysis_disabled'
        ];
    }
    
    /**
     * Handle emotion analysis queries
     */
    private function handleEmotionAnalysisQuery($message, $analysis) {
        // Emotion analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích cảm xúc đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách.',
            'source' => 'emotion_analysis_disabled'
        ];
    }
    
    /**
     * Handle theme analysis queries
     */
    private function handleThemeAnalysisQuery($message, $analysis) {
        // Theme analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích chủ đề đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách.',
            'source' => 'theme_analysis_disabled'
        ];
    }
    
    /**
     * Handle comparison analysis queries
     */
    private function handleComparisonAnalysisQuery($message, $analysis) {
        // Comparison analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng so sánh sách đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của từng sách.',
            'source' => 'comparison_analysis_disabled'
        ];
    }
    
    /**
     * Trích xuất chủ đề từ câu hỏi tư vấn
     * Ví dụ: "gợi ý sách về kinh doanh" -> "kinh doanh"
     */
    private function extractRecommendationTopic($message) {
        $lowerMessage = mb_strtolower($message, 'UTF-8');
        
        // Pattern để tìm chủ đề sau các từ khóa "về", "chủ đề", "thể loại"
        $patterns = [
            '/(?:gợi ý|tư vấn|đề xuất|recommend)\s+sách\s+(?:về|thuộc|chủ đề|thể loại)\s+([^?!.\n]+)/ui',
            '/sách\s+(?:về|thuộc|chủ đề|thể loại)\s+([^?!.\n]+)/ui',
            '/(?:gợi ý|tư vấn|đề xuất).*?([đầu tư|kinh doanh|tài chính|văn học|tiểu thuyết|khoa học|công nghệ|lịch sử|thiếu nhi|kinh tế]+)/ui'
        ];
        
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message, $matches)) {
                $topic = trim($matches[1]);
                // Xóa các từ thừa nếu có
                $topic = preg_replace('/\s*(nào|hay|không|gì|nha|nhé|đi)\s*/ui', ' ', $topic);
                $topic = trim($topic);
                if (!empty($topic)) {
                    error_log("DEBUG: Extracted topic from pattern: " . $topic);
                    return $topic;
                }
            }
        }
        
        // Kiểm tra các từ khóa đã có trong forceSearchMap
        $forceSearchKeywords = [
            'đầu tư', 'investment', 'dau tu', 'd?u tu',
            'tài chính', 'finance', 'tai chinh', 't?i ch?nh',
            'kinh doanh', 'business',
            'văn học', 'literature', 'van hoc', 'v?n h?c',
            'tiểu thuyết', 'novel', 'tieu thuyet', 'ti?u thuy?t',
            'khoa học', 'science', 'khoa hoc',
            'công nghệ', 'technology', 'cong nghe',
            'lịch sử', 'history', 'lich su',
            'thiếu nhi', 'children', 'thieu nhi',
            'kinh tế', 'economics', 'kinh te'
        ];
        
        foreach ($forceSearchKeywords as $keyword) {
            if (stripos($lowerMessage, $keyword) !== false) {
                error_log("DEBUG: Found keyword in message: " . $keyword);
                return $keyword;
            }
        }

        return null;
    }
    
    /**
     * Lấy danh sách sách phổ biến nhất
     */
    private function getPopularBooks($limit = 5) {
        try {
            $conn = $this->dbConnector->getConnection();
            
            // Truy vấn sách được đọc nhiều nhất (dựa vào view_count hoặc rating)
            $sql = "SELECT b.id, b.title, b.author, b.description, b.cover_image_url, 
                           b.total_pages, b.publication_year, b.view_count,
                           GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') as categories
                    FROM books b
                    LEFT JOIN book_categories bc ON b.id = bc.book_id
                    LEFT JOIN categories c ON bc.category_id = c.id
                    WHERE b.is_active = 1
                    GROUP BY b.id
                    ORDER BY b.view_count DESC, b.created_at DESC
                    LIMIT ?";
            
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('i', $limit);
            $stmt->execute();
            $result = $stmt->get_result();
            
            $books = [];
            while ($row = $result->fetch_assoc()) {
                $books[] = $row;
            }
            
            if (empty($books)) {
                return [
                    'success' => false,
                    'message' => 'Hiện tại chưa có dữ liệu thống kê sách phổ biến.',
                    'data' => null
                ];
            }
            
            return [
                'success' => true,
                'message' => 'Tìm thấy ' . count($books) . ' cuốn sách phổ biến',
                'data' => $books,
                'count' => count($books)
            ];
            
        } catch (Exception $e) {
            error_log("Error in getPopularBooks: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi lấy danh sách sách phổ biến.',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Extract search keyword from user message
     */
    private function extractSearchKeyword($message) {
        // Patterns to extract search keywords from Vietnamese queries
        $patterns = [
            // [THÊM MỚI] Patterns để lấy tên tác giả
            '/sách của\s+(.+?)(?:\?|$)/iu',       // Lấy tên sau "sách của" đến hết câu hoặc dấu hỏi
            '/tác phẩm của\s+(.+?)(?:\?|$)/iu',   // Lấy tên sau "tác phẩm của" đến hết câu hoặc dấu hỏi
            '/cuốn sách của\s+(.+?)(?:\?|$)/iu',  // Lấy tên sau "cuốn sách của" đến hết câu hoặc dấu hỏi
            
            '/sách về\s+(.+?)(?:\?|$)/iu',        // "sách về [keyword]" đến hết câu hoặc dấu hỏi
            '/tìm sách\s+(.+?)(?:\?|$)/iu',       // "tìm sách [keyword]" đến hết câu hoặc dấu hỏi
            '/có sách nào về\s+(.+?)(?:\?|$)/iu', // "có sách nào về [keyword]" đến hết câu hoặc dấu hỏi
            '/gợi ý sách\s+(.+?)(?:\?|$)/iu',     // "gợi ý sách [keyword]" đến hết câu hoặc dấu hỏi
            '/những sách\s+(.+?)(?:\?|$)/iu',     // "những sách [keyword]" đến hết câu hoặc dấu hỏi
        ];
        
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message, $matches)) {
                $keyword = trim($matches[1]);
                
                // Clean up common stopwords
                $keyword = preg_replace('/\b(gì|nào|thế nào|như thế nào)\b/iu', '', $keyword);
                $keyword = trim($keyword);
                
                // Check if this is actually a "list all books" request
                if (preg_match('/có.*trong.*thư.*viện|trong.*thư.*viện|library|all.*book/iu', $keyword)) {
                    return null; // Return null to trigger list_books
                }
                
                if (!empty($keyword)) {
                    return $keyword;
                }
            }
        }
        
        return null;
    }

    /**
     * Handle mood analysis queries
     */
    private function handleMoodAnalysisQuery($message, $analysis) {
        // Mood analysis is temporarily disabled
        return [
            'success' => false,
            'message' => 'Chức năng phân tích tâm trạng đang được phát triển. Bạn có thể hỏi về thông tin cơ bản của sách.',
            'source' => 'mood_analysis_disabled'
        ];
    }
}
?>