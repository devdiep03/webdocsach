<?php
/**
 * ContextMemory - Quản lý ngữ cảnh hội thoại nâng cao
 */

class ContextMemory {
    private $session_id;
    private $memory = [];
    private $entities = [];
    private $conversationFlow = [];
    
    public function __construct($session_id) {
        $this->session_id = $session_id;
        $this->loadMemory();
    }
    
    private function loadMemory() {
        error_log("ContextMemory: Loading memory for session: " . $this->session_id);
        
        // Try file storage first (more reliable than PHP sessions for API)
        $fileName = __DIR__ . '/../storage/context_' . $this->session_id . '.json';
        if (file_exists($fileName)) {
            $data = json_decode(file_get_contents($fileName), true);
            if ($data) {
                $this->memory = $data['memory'] ?? [];
                $this->entities = $data['entities'] ?? [];
                $this->conversationFlow = $data['flow'] ?? [];
                error_log("ContextMemory: Loaded memory from file successfully");
                return;
            }
        }
        
        // Fallback to session storage
        error_log("ContextMemory: Session data available: " . json_encode($_SESSION));
        
        if (isset($_SESSION['ai_memory_' . $this->session_id])) {
            $data = $_SESSION['ai_memory_' . $this->session_id];
            $this->memory = $data['memory'] ?? [];
            $this->entities = $data['entities'] ?? [];
            $this->conversationFlow = $data['flow'] ?? [];
            error_log("ContextMemory: Loaded memory from session successfully");
        } else {
            error_log("ContextMemory: No existing memory found for session");
        }
    }
    
    public function saveMemory() {
        $data = [
            'memory' => $this->memory,
            'entities' => $this->entities,
            'flow' => $this->conversationFlow,
            'last_updated' => time()
        ];
        
        // Save to file storage (more reliable)
        $storageDir = __DIR__ . '/../storage';
        if (!is_dir($storageDir)) {
            mkdir($storageDir, 0755, true);
        }
        
        $fileName = $storageDir . '/context_' . $this->session_id . '.json';
        file_put_contents($fileName, json_encode($data, JSON_UNESCAPED_UNICODE));
        
        // Also save to session as backup
        $_SESSION['ai_memory_' . $this->session_id] = $data;
        
        error_log("ContextMemory: Saved memory for session: " . $this->session_id);
        error_log("ContextMemory: File saved: " . $fileName);
    }
    
    public function addContext($key, $value) {
        $this->memory[$key] = [
            'value' => $value,
            'timestamp' => time()
        ];
        $this->saveMemory();
    }
    
    public function getContext($key) {
        return isset($this->memory[$key]) ? $this->memory[$key]['value'] : null;
    }
    
    public function getAllContext() {
        return $this->memory;
    }
    
    public function addConversation($message, $response) {
        if (!isset($this->memory['conversations'])) {
            $this->memory['conversations'] = [];
        }
        
        $conversationEntry = [
            'id' => uniqid(),
            'message' => $message,
            'response' => $response,
            'timestamp' => time(),
            'entities_mentioned' => $this->extractEntities($message),
            'intent' => $this->detectIntent($message)
        ];
        
        $this->memory['conversations'][] = $conversationEntry;
        
        // Update conversation flow
        $this->updateConversationFlow($conversationEntry);
        
        // Giữ chỉ 15 cuộc hội thoại gần nhất
        if (count($this->memory['conversations']) > 15) {
            $this->memory['conversations'] = array_slice($this->memory['conversations'], -15);
        }
        
        $this->saveMemory();
    }
    
    public function getRecentConversations($limit = 5) {
        if (!isset($this->memory['conversations'])) {
            return [];
        }
        
        return array_slice($this->memory['conversations'], -$limit);
    }
    
    public function clearMemory() {
        $this->memory = [];
        unset($_SESSION['ai_memory_' . $this->session_id]);
    }
    
    // Additional methods needed by AILogicCore
    
    /**
     * Save context from interaction
     */
    public function saveContext($message, $response, $queryType, $entitiesMentioned = []) {
        $this->addConversation($message, $response);
        
        // Save query type for context
        $this->addContext('last_query_type', $queryType);
        
        // Save entities mentioned
        if (!empty($entitiesMentioned)) {
            $this->addContext('last_entities', $entitiesMentioned);
        }
    }
    
    /**
     * Set current book context
     */
    public function setCurrentBook($bookTitle) {
        error_log("ContextMemory: Setting current book to: " . $bookTitle);
        $this->addContext('current_book', $bookTitle);
        error_log("ContextMemory: Book context saved. Session ID: " . $this->session_id);
    }
    
    /**
     * Get current book from context
     */
    public function getCurrentBook() {
        $book = $this->getContext('current_book');
        error_log("ContextMemory: Getting current book: " . ($book ?? 'null') . " from session: " . $this->session_id);
        return $book;
    }
    
    /**
     * Set current author context
     */
    public function setCurrentAuthor($author) {
        $this->addContext('current_author', $author);
    }
    
    /**
     * Get current author from context
     */
    public function getCurrentAuthor() {
        return $this->getContext('current_author');
    }
    
    /**
     * Set reading position - Enhanced với paragraph/sentence level
     */
    public function setReadingPosition($bookTitle, $page, $chapter = null, $paragraph = null, $sentence = null) {
        $position = [
            'book' => $bookTitle,
            'page' => $page,
            'chapter' => $chapter,
            'paragraph' => $paragraph,
            'sentence' => $sentence,
            'timestamp' => time()
        ];
        $this->addContext('reading_position', $position);
        
        // Also update current reading context for AI awareness
        $this->addContext('current_reading_location', [
            'book' => $bookTitle,
            'chapter' => $chapter,
            'page' => $page,
            'paragraph' => $paragraph,
            'sentence' => $sentence,
            'detailed_location' => $this->generateLocationDescription($page, $chapter, $paragraph, $sentence)
        ]);
    }
    
    /**
     * Get reading position
     */
    public function getReadingPosition() {
        return $this->getContext('reading_position');
    }
    
    /**
     * Get current context (alias for getAllContext for compatibility)
     */
    public function getCurrentContext() {
        return $this->getAllContext();
    }
    
    /**
     * Clear context (alias for clearMemory for compatibility)
     */
    public function clearContext() {
        $this->clearMemory();
    }
    
    /**
     * Extract entities from message (books, authors, etc.)
     */
    private function extractEntities($message) {
        $entities = [];
        $message = strtolower($message);
        
        // Look for book patterns
        if (preg_match_all('/(?:sách|cuốn|tác phẩm)\s+"([^"]+)"/u', $message, $matches)) {
            foreach ($matches[1] as $book) {
                $entities['books'][] = $book;
            }
        }
        
        // Look for author patterns
        if (preg_match_all('/(?:tác giả|viết bởi|của)\s+([A-Za-zÀ-ỹ\s]+)/u', $message, $matches)) {
            foreach ($matches[1] as $author) {
                $entities['authors'][] = trim($author);
            }
        }
        
        // Look for genre patterns
        if (preg_match_all('/(?:thể loại|loại)\s+([A-Za-zÀ-ỹ\s]+)/u', $message, $matches)) {
            foreach ($matches[1] as $genre) {
                $entities['genres'][] = trim($genre);
            }
        }
        
        return $entities;
    }
    
    /**
     * Detect intent from message
     */
    private function detectIntent($message) {
        $message = strtolower($message);
        
        $intents = [
            'search_book' => ['tìm', 'tìm kiếm', 'có sách nào', 'sách về'],
            'book_info' => ['thông tin', 'chi tiết', 'giới thiệu', 'nói về'],
            'recommendation' => ['gợi ý', 'đề xuất', 'nên đọc', 'hay'],
            'reading_progress' => ['đang đọc', 'vị trí', 'trang', 'chương'],
            'review' => ['đánh giá', 'review', 'cảm nhận', 'nhận xét'],
            'author_info' => ['tác giả', 'người viết', 'ai viết']
        ];
        
        foreach ($intents as $intent => $keywords) {
            foreach ($keywords as $keyword) {
                if (strpos($message, $keyword) !== false) {
                    return $intent;
                }
            }
        }
        
        return 'general';
    }
    
    /**
     * Update conversation flow for context awareness
     */
    private function updateConversationFlow($conversationEntry) {
        $this->conversationFlow[] = [
            'id' => $conversationEntry['id'],
            'intent' => $conversationEntry['intent'],
            'entities' => $conversationEntry['entities_mentioned'],
            'timestamp' => $conversationEntry['timestamp']
        ];
        
        // Update current entities
        if (!empty($conversationEntry['entities_mentioned'])) {
            foreach ($conversationEntry['entities_mentioned'] as $type => $entityList) {
                if (!isset($this->entities[$type])) {
                    $this->entities[$type] = [];
                }
                foreach ($entityList as $entity) {
                    $this->entities[$type][$entity] = time();
                }
            }
        }
        
        // Keep only last 20 flow entries
        if (count($this->conversationFlow) > 20) {
            $this->conversationFlow = array_slice($this->conversationFlow, -20);
        }
    }
    
    /**
     * Get context for current conversation
     */
    public function getConversationContext($message) {
        $context = [
            'current_entities' => $this->getCurrentEntities(),
            'recent_intent' => $this->getRecentIntent(),
            'conversation_flow' => $this->getRecentFlow(3),
            'suggested_context' => $this->suggestContext($message)
        ];
        
        return $context;
    }
    
    /**
     * Get current active entities
     */
    private function getCurrentEntities() {
        $currentTime = time();
        $activeEntities = [];
        
        foreach ($this->entities as $type => $entityList) {
            foreach ($entityList as $entity => $timestamp) {
                // Consider entity active if mentioned in last 10 minutes
                if ($currentTime - $timestamp < 600) {
                    $activeEntities[$type][] = $entity;
                }
            }
        }
        
        return $activeEntities;
    }
    
    /**
     * Get recent intent from conversation
     */
    private function getRecentIntent() {
        if (empty($this->conversationFlow)) {
            return null;
        }
        
        $recentFlow = array_slice($this->conversationFlow, -3);
        $intents = array_column($recentFlow, 'intent');
        
        return array_count_values($intents);
    }
    
    /**
     * Get recent conversation flow
     */
    private function getRecentFlow($limit = 5) {
        return array_slice($this->conversationFlow, -$limit);
    }
    
    /**
     * Suggest context based on current message and history
     */
    private function suggestContext($message) {
        $suggestions = [];
        $currentEntities = $this->getCurrentEntities();
        $message = strtolower($message);
        
        // If message is vague but we have recent book context
        if (isset($currentEntities['books']) && 
            (strpos($message, 'nó') !== false || 
             strpos($message, 'cuốn này') !== false || 
             strpos($message, 'sách này') !== false ||
             strpos($message, 'tác phẩm này') !== false)) {
            
            $suggestions['assumed_book'] = end($currentEntities['books']);
            $suggestions['confidence'] = 'high';
        }
        
        // If asking about author but we have recent book context
        if (isset($currentEntities['books']) && 
            (strpos($message, 'tác giả') !== false ||
             strpos($message, 'ai viết') !== false)) {
            
            $suggestions['book_for_author'] = end($currentEntities['books']);
            $suggestions['confidence'] = 'medium';
        }
        
        return $suggestions;
    }
    
    /**
     * Resolve pronoun references in message
     */
    public function resolveReferences($message) {
        $context = $this->getConversationContext($message);
        $resolvedMessage = $message;
        $wasResolved = false;
        
        if (isset($context['suggested_context']['assumed_book'])) {
            $bookTitle = $context['suggested_context']['assumed_book'];
            
            // Replace pronouns with actual book title
            $pronouns = ['nó', 'cuốn này', 'sách này', 'tác phẩm này'];
            foreach ($pronouns as $pronoun) {
                if (strpos($resolvedMessage, $pronoun) !== false) {
                    $resolvedMessage = str_ireplace($pronoun, '"' . $bookTitle . '"', $resolvedMessage);
                    $wasResolved = true;
                }
            }
        }
        
        // Handle implicit contextual queries
        $currentBook = $this->getCurrentBook();
        if ($currentBook && !$wasResolved) {
            $message = mb_strtolower($message, 'UTF-8');
            
            // IMPORTANT: Check if message already contains a book title
            // If it does, DON'T apply context - treat it as new query
            $bookTitlePatterns = [
                'số đỏ', 's? d?', 'clean code', 'atomic habits', 'đắc nhân tâm', 'd?c nh?n t?m',
                'nhà giả kim', 'nh? gi? kim', 'sapiens', 'python', 'java', 'javascript'
            ];
            
            $hasBookTitle = false;
            foreach ($bookTitlePatterns as $pattern) {
                if (strpos($message, $pattern) !== false) {
                    $hasBookTitle = true;
                    error_log("DEBUG resolveReferences: Found book title in message: " . $pattern . " - NOT applying context");
                    break;
                }
            }
            
            // Only apply implicit context if NO book title found in message
            if (!$hasBookTitle) {
                // Check if this is an implicit query that needs book context
                $implicitQueries = [
                    'tác giả là ai' => 'author_of_book',
                    't?c gi? l? ai' => 'author_of_book',
                    'ai viết' => 'author_of_book',
                    'ai vi?t' => 'author_of_book',
                    'có bao nhiêu trang' => 'book_pages',
                    'bao nhiêu trang' => 'book_pages',
                    'số trang' => 'book_pages',
                    'nội dung' => 'book_description',
                    'n?i dung' => 'book_description',
                    'nói về gì' => 'book_description',
                    'n?i v? g?' => 'book_description',
                    'về gì' => 'book_description',
                    'v? g?' => 'book_description',
                    'kể về' => 'book_description',
                    'k? v?' => 'book_description',
                    'mô tả' => 'book_description',
                    'do ai xuất bản' => 'publisher_of_book',
                    'ai xuất bản' => 'publisher_of_book',
                    'nhà xuất bản' => 'publisher_of_book',
                    'xuất bản' => 'publisher_of_book'
                ];
                
                // Instead of transforming the message, set query intent and keep original message
                foreach ($implicitQueries as $pattern => $queryType) {
                    if (strpos($message, $pattern) !== false) {
                        // Don't change the message, just mark it for context application
                        return [
                            'original_message' => $message,
                            'resolved_message' => $message, // Keep original message
                            'context_used' => ['current_book' => $currentBook],
                            'was_resolved' => true,
                            'query_type' => $queryType, // Add the query type hint
                            'has_book_title' => $hasBookTitle ?? false
                        ];
                    }
                }
            }
        }
        
        return [
            'original_message' => $message,
            'resolved_message' => $resolvedMessage,
            'context_used' => $context,
            'was_resolved' => $wasResolved,
            'has_book_title' => $hasBookTitle ?? false
        ];
    }
    
    /**
     * Generate detailed location description for AI context
     */
    private function generateLocationDescription($page, $chapter, $paragraph, $sentence) {
        $location = [];
        
        if ($chapter) $location[] = "chương $chapter";
        if ($page) $location[] = "trang $page";
        if ($paragraph) $location[] = "đoạn $paragraph";
        if ($sentence) $location[] = "câu $sentence";
        
        return implode(', ', $location);
    }
    
    /**
     * Get current reading location with detailed context
     */
    public function getCurrentReadingLocation() {
        return $this->getContext('current_reading_location');
    }
    
    /**
     * Handle contextual reading queries like "đoạn này hay", "chỗ này khó hiểu"
     */
    public function resolveReadingContext($message) {
        $currentLocation = $this->getCurrentReadingLocation();
        if (!$currentLocation) return null;
        
        $message = mb_strtolower($message, 'UTF-8');
        
        // Detect contextual reading references
        $contextualPhrases = [
            'đoạn này', 'chỗ này', 'phần này', 'ở đây', 'đây', 'tại đây',
            'đoạn văn này', 'câu này', 'trang này', 'chương này',
            'nội dung này', 'ý này', 'chỗ vừa đọc'
        ];
        
        foreach ($contextualPhrases as $phrase) {
            if (strpos($message, $phrase) !== false) {
                return [
                    'location' => $currentLocation,
                    'contextual_phrase' => $phrase,
                    'resolved_reference' => "Tại {$currentLocation['detailed_location']} trong sách \"{$currentLocation['book']}\""
                ];
            }
        }
        
        return null;
    }
    
    /**
     * Check if current message refers to previous context
     */
    public function hasContextualReference($message) {
        $message = mb_strtolower($message, 'UTF-8');
        error_log("DEBUG hasContextualReference: checking message: " . $message);
        
        // FIRST: Check if message contains a book title - if yes, it's NOT contextual
        $bookTitlePatterns = [
            'số đỏ', 's? d?', 'clean code', 'atomic habits', 'đắc nhân tâm', 'd?c nh?n t?m',
            'nhà giả kim', 'nh? gi? kim', 'sapiens', 'python', 'java', 'javascript',
            'artificial intelligence', 'tắt đèn', 't?t d?n'
        ];
        
        foreach ($bookTitlePatterns as $pattern) {
            if (strpos($message, $pattern) !== false) {
                error_log("DEBUG hasContextualReference: Found book title: " . $pattern . " - NOT contextual");
                return false; // Has book title = not contextual
            }
        }
        
        $contextualWords = [
            'nó', 'cuốn này', 'sách này', 'tác phẩm này', 'tác giả này',
            'họ', 'người đó', 'cái đó', 'điều đó', 'n?', 'c?a n?'  // Add encoded versions
        ];
        
        // Also check for implicit contextual queries that need current book
        $implicitContextQueries = [
            'tác giả là ai', 'ai viết', 'người viết', 'viết bởi', 'author',
            'có bao nhiêu trang', 'bao nhiêu trang', 'số trang', 'pages',
            'nội dung', 'mô tả', 'kể về', 'nói về', 'về gì',
            't?c gi? l? ai', 'ai vi?t', 'ng??i vi?t',  // Encoded versions
            'do ai xuất bản', 'ai xuất bản', 'nhà xuất bản', 'xuất bản', 'publisher'  // Publisher queries
        ];
        
        // Check explicit contextual words first
        foreach ($contextualWords as $word) {
            if (strpos($message, $word) !== false) {
                error_log("DEBUG hasContextualReference: found explicit word: " . $word);
                return true;
            }
        }
        
        // Check implicit contextual queries (queries that need context to make sense)
        foreach ($implicitContextQueries as $query) {
            if (strpos($message, $query) !== false) {
                error_log("DEBUG hasContextualReference: found implicit contextual query: " . $query);
                return true;
            }
        }
        
        error_log("DEBUG hasContextualReference: no contextual words found");
        return false;
    }
}
?>