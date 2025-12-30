<?php
/**
 * Query Broker - Logic AI chuyển đổi câu hỏi tự nhiên thành query phù hợp
 * Web Đọc Sách AI - Backend
 */

require_once __DIR__ . '/IntentClassifier.php';
require_once __DIR__ . '/SmartSuggestion.php';

class QueryBroker {
    
    private $intent_classifier;
    private $conn;
    private $smart_suggestion;
    
    // Query types
    const QUERY_TYPE_SQL = 'sql';
    const QUERY_TYPE_VECTOR = 'vector';
    const QUERY_TYPE_HYBRID = 'hybrid';
    const QUERY_TYPE_ACTION = 'action';
    
    public function __construct($db_connection) {
        $this->intent_classifier = new IntentClassifier();
        $this->conn = $db_connection;
        $this->smart_suggestion = new SmartSuggestion($db_connection);
    }

    /**
     * Xử lý câu hỏi và chuyển đổi thành query plan
     */
    public function processQuery($user_text, $user_id, $user_role = 'user') {
        // 1. Check for typos and suggest corrections
        $typoCheck = $this->smart_suggestion->handleTypoInQuery($user_text);
        
        if ($typoCheck['has_corrections']) {
            return [
                'status' => 'clarification_needed',
                'suggestions' => [$typoCheck['suggestion_message']],
                'typo_corrections' => $typoCheck,
                'corrected_query' => $typoCheck['corrected_query']
            ];
        }
        
        // 2. Phân loại intent và entity
        $classification = $this->intent_classifier->classify($user_text);
        
        // 3. Kiểm tra confidence
        if ($classification['confidence'] < 0.5) {
            // Enhance suggestions với smart suggestions
            $suggestions = $this->intent_classifier->getSuggestions($user_text, $classification);
            $smartSuggestions = $this->smart_suggestion->suggestCorrections($user_text);
            
            if (!empty($smartSuggestions)) {
                $suggestions[] = "Có phải bạn muốn tìm: " . 
                                implode(', ', array_column($smartSuggestions, 'suggested'));
            }
            
            return [
                'status' => 'clarification_needed',
                'suggestions' => $suggestions,
                'smart_suggestions' => $smartSuggestions,
                'classification' => $classification
            ];
        }
        
        // Tạo query plan
        $query_plan = $this->createQueryPlan($classification, $user_id, $user_role);
        
        // Kiểm tra permission preview
        $permission_check = $this->checkPermissionPreview($query_plan, $user_id, $user_role);
        
        if (!$permission_check['allowed']) {
            return [
                'status' => 'permission_denied',
                'message' => $permission_check['message'],
                'classification' => $classification
            ];
        }
        
        // Kiểm tra xem có cần xác nhận không
        if ($this->intent_classifier->requiresConfirmation($classification)) {
            return [
                'status' => 'confirmation_required',
                'query_plan' => $query_plan,
                'confirmation_message' => $this->generateConfirmationMessage($classification),
                'classification' => $classification
            ];
        }
        
        return [
            'status' => 'ready',
            'query_plan' => $query_plan,
            'classification' => $classification
        ];
    }

    /**
     * Tạo query plan từ classification
     */
    private function createQueryPlan($classification, $user_id, $user_role) {
        $intent = $classification['intent'];
        $entities = $classification['entities'];
        
        // Thêm original_text vào entities để các hàm khác có thể sử dụng
        if (isset($classification['original_text'])) {
            $entities['original_text'] = $classification['original_text'];
        }
        
        $query_plan = [
            'type' => $this->determineQueryType($intent, $entities),
            'intent' => $intent,
            'entities' => $entities,
            'user_id' => $user_id,
            'user_role' => $user_role,
            'queries' => [],
            'post_processing' => [],
            'response_format' => 'structured'
        ];

        switch ($intent) {
            case IntentClassifier::INTENT_GET_ENTITY:
                $query_plan['queries'] = $this->buildGetEntityQueries($entities);
                break;
                
            case IntentClassifier::INTENT_LIST:
                $query_plan['queries'] = $this->buildListQueries($entities);
                $query_plan['post_processing'][] = 'pagination';
                break;
                
            case IntentClassifier::INTENT_SUMMARY:
                $query_plan['type'] = self::QUERY_TYPE_VECTOR;
                $query_plan['queries'] = $this->buildSummaryQueries($entities);
                $query_plan['response_format'] = 'narrative';
                break;
                
            case IntentClassifier::INTENT_ACTION:
                $query_plan['type'] = self::QUERY_TYPE_ACTION;
                $query_plan['queries'] = $this->buildActionQueries($entities);
                $query_plan['post_processing'][] = 'confirmation_required';
                break;
                
            case IntentClassifier::INTENT_UPDATE:
                $query_plan['type'] = self::QUERY_TYPE_ACTION;
                $query_plan['queries'] = $this->buildUpdateQueries($entities);
                break;
                
            case IntentClassifier::INTENT_SEARCH:
                $query_plan['type'] = self::QUERY_TYPE_HYBRID;
                $query_plan['queries'] = $this->buildSearchQueries($entities);
                break;
                
            case IntentClassifier::INTENT_STATS:
                $query_plan['queries'] = $this->buildStatsQueries($entities);
                $query_plan['post_processing'][] = 'format_numbers';
                break;
        }
        
        return $query_plan;
    }

    /**
     * Xác định loại query cần thiết
     */
    private function determineQueryType($intent, $entities) {
        switch ($intent) {
            case IntentClassifier::INTENT_SUMMARY:
                return self::QUERY_TYPE_VECTOR;
                
            case IntentClassifier::INTENT_ACTION:
            case IntentClassifier::INTENT_UPDATE:
                return self::QUERY_TYPE_ACTION;
                
            case IntentClassifier::INTENT_SEARCH:
                // Nếu tìm kiếm nội dung văn bản
                if (isset($entities['book_title']) || isset($entities['chapter_number'])) {
                    return self::QUERY_TYPE_HYBRID;
                }
                return self::QUERY_TYPE_SQL;
                
            default:
                return self::QUERY_TYPE_SQL;
        }
    }

    /**
     * Build queries cho GET_ENTITY intent
     */
    private function buildGetEntityQueries($entities) {
        $queries = [];
        
        if (isset($entities['book_title'])) {
            $queries[] = [
                'template' => 'get_book_by_title',
                'params' => ['title' => $entities['book_title']],
                'priority' => 1
            ];
        }
        
        if (isset($entities['highlight_id'])) {
            $queries[] = [
                'template' => 'get_highlight_by_id',
                'params' => ['id' => $entities['highlight_id']],
                'priority' => 1
            ];
        }
        
        if (isset($entities['user_id'])) {
            $queries[] = [
                'template' => 'get_user_by_id',
                'params' => ['id' => $entities['user_id']],
                'priority' => 1
            ];
        }
        
        return $queries;
    }

    /**
     * Build queries cho LIST intent
     */
    private function buildListQueries($entities) {
        $queries = [];
        $limit = isset($entities['limit']) ? $entities['limit'] : 10;
        $offset = 0;
        
        // Xử lý queries về reviews/đánh giá
        if (isset($entities['book_title']) && $this->isReviewQuery($entities)) {
            $queries[] = [
                'template' => 'count_book_reviews',
                'params' => [
                    'book_title' => '%' . $entities['book_title'] . '%'
                ],
                'priority' => 1
            ];
            
            $queries[] = [
                'template' => 'list_book_reviews',
                'params' => [
                    'book_title' => '%' . $entities['book_title'] . '%',
                    'limit' => $limit,
                    'offset' => $offset
                ],
                'priority' => 2
            ];
            
            return $queries;
        }
        
        // Xác định bảng chính cần truy vấn
        if (isset($entities['book_title'])) {
            if (isset($entities['user_id'])) {
                // Highlights của user trong sách
                $queries[] = [
                    'template' => 'list_user_highlights_in_book',
                    'params' => [
                        'user_id' => $entities['user_id'],
                        'book_title' => $entities['book_title'],
                        'limit' => $limit,
                        'offset' => $offset
                    ],
                    'priority' => 1
                ];
            } else {
                // Tất cả highlights trong sách
                $queries[] = [
                    'template' => 'list_highlights_in_book',
                    'params' => [
                        'book_title' => $entities['book_title'],
                        'limit' => $limit,
                        'offset' => $offset
                    ],
                    'priority' => 1
                ];
            }
        } elseif (isset($entities['user_id'])) {
            // Tất cả highlights của user
            $queries[] = [
                'template' => 'list_user_highlights',
                'params' => [
                    'user_id' => $entities['user_id'],
                    'limit' => $limit,
                    'offset' => $offset
                ],
                'priority' => 1
            ];
        } else {
            // Liệt kê chung
            $queries[] = [
                'template' => 'list_recent_highlights',
                'params' => [
                    'limit' => $limit,
                    'offset' => $offset
                ],
                'priority' => 1
            ];
        }
        
        return $queries;
    }

    /**
     * Build queries cho SUMMARY intent
     */
    private function buildSummaryQueries($entities) {
        $queries = [];
        
        if (isset($entities['book_title'])) {
            if (isset($entities['chapter_number'])) {
                // Tóm tắt chương cụ thể
                $queries[] = [
                    'template' => 'vector_search_chapter_content',
                    'params' => [
                        'book_title' => $entities['book_title'],
                        'chapter_number' => $entities['chapter_number'],
                        'top_k' => 5
                    ],
                    'priority' => 1
                ];
            } else {
                // Tóm tắt toàn bộ sách
                $queries[] = [
                    'template' => 'vector_search_book_content',
                    'params' => [
                        'book_title' => $entities['book_title'],
                        'top_k' => 10
                    ],
                    'priority' => 1
                ];
            }
        }
        
        return $queries;
    }

    /**
     * Build queries cho ACTION intent
     */
    private function buildActionQueries($entities) {
        $queries = [];
        
        if (isset($entities['highlight_id'])) {
            $queries[] = [
                'template' => 'delete_highlight',
                'params' => ['id' => $entities['highlight_id']],
                'priority' => 1,
                'type' => 'write'
            ];
        }
        
        if (isset($entities['comment_id'])) {
            $queries[] = [
                'template' => 'delete_comment',
                'params' => ['id' => $entities['comment_id']],
                'priority' => 1,
                'type' => 'write'
            ];
        }
        
        if (isset($entities['user_id'])) {
            $queries[] = [
                'template' => 'deactivate_user',
                'params' => ['id' => $entities['user_id']],
                'priority' => 1,
                'type' => 'write'
            ];
        }
        
        return $queries;
    }

    /**
     * Build queries cho UPDATE intent
     */
    private function buildUpdateQueries($entities) {
        $queries = [];
        
        // Tương tự như ACTION nhưng cho update operations
        if (isset($entities['highlight_id'])) {
            $queries[] = [
                'template' => 'update_highlight',
                'params' => $entities,
                'priority' => 1,
                'type' => 'write'
            ];
        }
        
        return $queries;
    }

    /**
     * Build queries cho SEARCH intent
     */
    private function buildSearchQueries($entities) {
        $queries = [];
        
        // SQL search cho metadata
        $queries[] = [
            'template' => 'search_books_metadata',
            'params' => $entities,
            'priority' => 1
        ];
        
        // Vector search cho nội dung
        if (isset($entities['book_title'])) {
            $queries[] = [
                'template' => 'vector_search_content',
                'params' => $entities,
                'priority' => 2
            ];
        }
        
        return $queries;
    }

    /**
     * Build queries cho STATS intent
     */
    private function buildStatsQueries($entities) {
        $queries = [];
        
        if (isset($entities['user_id'])) {
            $queries[] = [
                'template' => 'user_reading_stats',
                'params' => ['user_id' => $entities['user_id']],
                'priority' => 1
            ];
        } else {
            $queries[] = [
                'template' => 'general_stats',
                'params' => [],
                'priority' => 1
            ];
        }
        
        return $queries;
    }

    /**
     * Kiểm tra permission preview
     */
    private function checkPermissionPreview($query_plan, $user_id, $user_role) {
        $queries = $query_plan['queries'];
        
        foreach ($queries as $query) {
            // Kiểm tra quyền cho từng loại query
            if (isset($query['type']) && $query['type'] === 'write') {
                if ($user_role !== 'admin' && $user_role !== 'manager') {
                    // User thường chỉ được sửa/xóa dữ liệu của chính họ
                    if (isset($query['params']['user_id']) && $query['params']['user_id'] != $user_id) {
                        return [
                            'allowed' => false,
                            'message' => 'Bạn không có quyền thực hiện hành động này với dữ liệu của người khác.'
                        ];
                    }
                }
            }
            
            // Kiểm tra quyền xem dữ liệu riêng tư
            if ($query['template'] === 'get_user_by_id' || 
                $query['template'] === 'list_user_highlights') {
                if (isset($query['params']['user_id']) && 
                    $query['params']['user_id'] != $user_id && 
                    $user_role !== 'admin') {
                    return [
                        'allowed' => false,
                        'message' => 'Bạn không có quyền xem thông tin cá nhân của người khác.'
                    ];
                }
            }
        }
        
        return ['allowed' => true];
    }

    /**
     * Tạo confirmation message
     */
    private function generateConfirmationMessage($classification) {
        $intent = $classification['intent'];
        $entities = $classification['entities'];
        
        $messages = [];
        
        if ($intent === IntentClassifier::INTENT_ACTION) {
            if (isset($entities['highlight_id'])) {
                $messages[] = "Bạn chắc chắn muốn xóa highlight ID {$entities['highlight_id']}?";
            }
            if (isset($entities['comment_id'])) {
                $messages[] = "Bạn chắc chắn muốn xóa comment ID {$entities['comment_id']}?";
            }
            if (isset($entities['user_id'])) {
                $messages[] = "Bạn chắc chắn muốn vô hiệu hóa user ID {$entities['user_id']}?";
            }
        }
        
        $message = implode(' ', $messages);
        $message .= " Hành động này không thể hoàn tác. Vui lòng xác nhận [Có]/[Không].";
        
        return $message;
    }

    /**
     * Xử lý context từ session trước đó
     */
    public function processWithContext($user_text, $user_id, $session_context = []) {
        $classification = $this->intent_classifier->classify($user_text);
        
        // Nếu thiếu context, thử lấy từ session
        if (empty($classification['entities']['book_title']) && 
            isset($session_context['last_book_title'])) {
            $classification['entities']['book_title'] = $session_context['last_book_title'];
        }
        
        if (empty($classification['entities']['user_id']) && 
            isset($session_context['target_user_id'])) {
            $classification['entities']['user_id'] = $session_context['target_user_id'];
        }
        
        return $this->processQuery($user_text, $user_id);
    }

    /**
     * Phân tích complexity của query để rate limiting
     */
    public function analyzeComplexity($query_plan) {
        $complexity_score = 0;
        
        foreach ($query_plan['queries'] as $query) {
            switch ($query['template']) {
                case 'general_stats':
                case 'vector_search_book_content':
                    $complexity_score += 5; // High complexity
                    break;
                case 'list_user_highlights':
                case 'search_books_metadata':
                    $complexity_score += 2; // Medium complexity
                    break;
                default:
                    $complexity_score += 1; // Low complexity
            }
        }
        
        return [
            'score' => $complexity_score,
            'level' => $complexity_score <= 2 ? 'low' : ($complexity_score <= 5 ? 'medium' : 'high')
        ];
    }

    /**
     * Check if query is about reviews/đánh giá
     */
    private function isReviewQuery($entities) {
        $review_indicators = [
            'đánh giá', 'review', 'reviews', 'đánh_giá', 'nhận xét', 
            'bình luận', 'rating', 'đánh_giá', 'phản_hồi'
        ];
        
        // Check trong original text context nếu có
        if (isset($entities['original_text'])) {
            $text = strtolower($entities['original_text']);
            foreach ($review_indicators as $indicator) {
                if (strpos($text, $indicator) !== false) {
                    return true;
                }
            }
        }
        
        // Check trong entities
        return isset($entities['review_id']) || 
               isset($entities['rating']) ||
               (isset($entities['context']) && strpos(strtolower($entities['context']), 'đánh giá') !== false);
    }
}

?>