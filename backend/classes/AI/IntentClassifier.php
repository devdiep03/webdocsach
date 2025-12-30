<?php
/**
 * Intent Classifier - Phân loại ý định và trích xuất entity từ câu hỏi tiếng Việt
 * Web Đọc Sách AI - Backend
 */

class IntentClassifier {
    
    // Các intent chính
    const INTENT_GET_ENTITY = 'GET_ENTITY';          // Lấy thông tin chi tiết (sách, chương, highlight cụ thể)
    const INTENT_LIST = 'LIST';                      // Liệt kê danh sách (highlights, reviews, comments, etc.)
    const INTENT_SUMMARY = 'SUMMARY';                // Tóm tắt nội dung
    const INTENT_ACTION = 'ACTION';                  // Thực hiện hành động (xóa, vô hiệu hóa, etc.)
    const INTENT_UPDATE = 'UPDATE';                  // Cập nhật dữ liệu
    const INTENT_SEARCH = 'SEARCH';                  // Tìm kiếm
    const INTENT_STATS = 'STATS';                    // Thống kê, báo cáo
    const INTENT_UNKNOWN = 'UNKNOWN';                // Không xác định được

    // Patterns cho từng intent
    private $intent_patterns = [
        self::INTENT_LIST => [
            'danh sách', 'liệt kê', 'tất cả', 'có bao nhiêu', 'số lượng',
            'những', 'các', 'hiển thị', 'xem', 'có nhiều', 'có ít', 'có đánh giá',
            'có review', 'đánh giá nào', 'review nào', 'có mấy', 'reviews', 'đánh giá gì'
        ],
        self::INTENT_GET_ENTITY => [
            'thông tin', 'chi tiết', 'là gì', 'nói về', 'mô tả', 'giới thiệu',
            'có gì', 'như thế nào', 'ra sao', 'có', 'là'
        ],
        self::INTENT_SUMMARY => [
            'tóm tắt', 'tổng hợp', 'kết luận', 'rút gọn', 'chính',
            'quan trọng', 'nội dung', 'ý chính'
        ],
        self::INTENT_ACTION => [
            'xóa', 'xoá', 'vô hiệu', 'khóa', 'mở khóa', 'duyệt',
            'từ chối', 'phê duyệt', 'hủy', 'ngừng'
        ],
        self::INTENT_UPDATE => [
            'cập nhật', 'chỉnh sửa', 'thay đổi', 'sửa', 'đổi',
            'thêm', 'bổ sung', 'điều chỉnh'
        ],
        self::INTENT_SEARCH => [
            'tìm', 'tìm kiếm', 'search', 'find', 'tìm thấy',
            'có không', 'có tồn tại', 'có ai'
        ],
        self::INTENT_STATS => [
            'thống kê', 'báo cáo', 'report', 'phân tích',
            'biểu đồ', 'số liệu', 'xu hướng', 'top'
        ]
    ];

    // Entity patterns
    private $entity_patterns = [
        'book_title' => [
            'pattern' => '/(?:sách|cuốn)\s+["\']?([^"\']+)["\']?/i',
            'keywords' => ['sách', 'cuốn', 'tác phẩm', 'đầu sách']
        ],
        'chapter_number' => [
            'pattern' => '/(?:chương|chapter|phần)\s+(\d+)/i',
            'keywords' => ['chương', 'chapter', 'phần']
        ],
        'user_id' => [
            'pattern' => '/(?:user|người dùng|user_id)\s*[=:]\s*(\d+)/i',
            'keywords' => ['user', 'người dùng', 'user_id']
        ],
        'highlight_id' => [
            'pattern' => '/(?:highlight|đánh dấu)\s*(?:id\s*[=:])?\s*(\d+)/i',
            'keywords' => ['highlight', 'đánh dấu', 'ghi chú']
        ],
        'comment_id' => [
            'pattern' => '/(?:comment|bình luận)\s*(?:id\s*[=:])?\s*(\d+)/i',
            'keywords' => ['comment', 'bình luận']
        ],
        'review_id' => [
            'pattern' => '/(?:review|đánh giá)\s*(?:id\s*[=:])?\s*(\d+)/i',
            'keywords' => ['review', 'đánh giá']
        ],
        'date_range' => [
            'pattern' => '/(?:từ|from)\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(?:đến|to)\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i',
            'keywords' => ['từ', 'đến', 'trong khoảng', 'thời gian']
        ],
        'page_number' => [
            'pattern' => '/(?:trang|page)\s+(\d+)/i',
            'keywords' => ['trang', 'page']
        ],
        'status' => [
            'pattern' => '/(?:trạng thái|status)\s+([a-z_]+)/i',
            'keywords' => ['trạng thái', 'status', 'tình trạng']
        ]
    ];

    /**
     * Phân loại intent và trích xuất entity từ câu hỏi
     */
    public function classify($user_text) {
        // Chuẩn hóa text
        $normalized_text = $this->normalizeText($user_text);
        
        // Phân loại intent
        $intent = $this->classifyIntent($normalized_text);
        
        // Trích xuất entities
        $entities = $this->extractEntities($normalized_text);
        
        // Xác định confidence score
        $confidence = $this->calculateConfidence($normalized_text, $intent, $entities);
        
        return [
            'intent' => $intent,
            'entities' => $entities,
            'confidence' => $confidence,
            'normalized_text' => $normalized_text,
            'original_text' => $user_text
        ];
    }

    /**
     * Chuẩn hóa text tiếng Việt
     */
    private function normalizeText($text) {
        // Chuyển về chữ thường
        $text = mb_strtolower($text, 'UTF-8');
        
        // Loại bỏ dấu câu thừa
        $text = preg_replace('/[^\p{L}\p{N}\s\-\/=:]/u', ' ', $text);
        
        // Loại bỏ khoảng trắng thừa
        $text = preg_replace('/\s+/', ' ', trim($text));
        
        return $text;
    }

    /**
     * Phân loại intent
     */
    private function classifyIntent($text) {
        $intent_scores = [];
        
        foreach ($this->intent_patterns as $intent => $patterns) {
            $score = 0;
            foreach ($patterns as $pattern) {
                if (strpos($text, $pattern) !== false) {
                    $score += 1;
                }
            }
            $intent_scores[$intent] = $score;
        }
        
        // Tìm intent có điểm cao nhất
        arsort($intent_scores);
        $top_intent = array_key_first($intent_scores);
        
        // Nếu không có pattern nào match, trả về UNKNOWN
        if ($intent_scores[$top_intent] === 0) {
            return self::INTENT_UNKNOWN;
        }
        
        return $top_intent;
    }

    /**
     * Trích xuất entities
     */
    private function extractEntities($text) {
        $entities = [];
        
        foreach ($this->entity_patterns as $entity_type => $config) {
            $pattern = $config['pattern'];
            
            if (preg_match($pattern, $text, $matches)) {
                switch ($entity_type) {
                    case 'book_title':
                        $entities['book_title'] = trim($matches[1]);
                        break;
                    case 'chapter_number':
                        $entities['chapter_number'] = intval($matches[1]);
                        break;
                    case 'user_id':
                        $entities['user_id'] = intval($matches[1]);
                        break;
                    case 'highlight_id':
                        $entities['highlight_id'] = intval($matches[1]);
                        break;
                    case 'comment_id':
                        $entities['comment_id'] = intval($matches[1]);
                        break;
                    case 'review_id':
                        $entities['review_id'] = intval($matches[1]);
                        break;
                    case 'page_number':
                        $entities['page_number'] = intval($matches[1]);
                        break;
                    case 'status':
                        $entities['status'] = $matches[1];
                        break;
                    case 'date_range':
                        $entities['date_from'] = $this->parseDate($matches[1]);
                        $entities['date_to'] = $this->parseDate($matches[2]);
                        break;
                }
            }
        }
        
        // Trích xuất thêm một số entities đặc biệt
        $entities = array_merge($entities, $this->extractSpecialEntities($text));
        
        return $entities;
    }

    /**
     * Trích xuất entities đặc biệt
     */
    private function extractSpecialEntities($text) {
        $entities = [];
        
        // Trích xuất book title từ context của review/đánh giá
        if (preg_match('/(?:đánh giá|review|reviews)/i', $text)) {
            // Pattern: "sách [Title] có [đánh giá|review]"
            if (preg_match('/(?:sách|cuốn)\s+([^có]+?)\s+có\s+(?:nhiều\s+|bao nhiêu\s+|mấy\s+)?(?:đánh giá|review)/i', $text, $matches)) {
                $entities['book_title'] = trim($matches[1]);
            }
            // Pattern: "[Title] có [đánh giá|review]"
            elseif (preg_match('/^([^có]+?)\s+có\s+(?:đánh giá|review|bao nhiêu)/i', $text, $matches)) {
                $entities['book_title'] = trim($matches[1]);
            }
            // Pattern: "reviews for [Title]"
            elseif (preg_match('/reviews?\s+for\s+(.+)$/i', $text, $matches)) {
                $entities['book_title'] = trim($matches[1]);
            }
        }
        
        // Tìm số lượng/giới hạn
        if (preg_match('/(\d+)\s*(?:cái|cuốn|bản|đầu|người|user)/i', $text, $matches)) {
            $entities['limit'] = intval($matches[1]);
        }
        
        // Tìm tác giả
        if (preg_match('/(?:tác giả|author)\s+([^,]+)/i', $text, $matches)) {
            $entities['author'] = trim($matches[1]);
        }
        
        // Tìm thể loại
        if (preg_match('/(?:thể loại|category|genre)\s+([^,]+)/i', $text, $matches)) {
            $entities['category'] = trim($matches[1]);
        }
        
        // Tìm rating
        if (preg_match('/(?:rating|đánh giá)\s+(\d+(?:\.\d+)?)/i', $text, $matches)) {
            $entities['rating'] = floatval($matches[1]);
        }
        
        return $entities;
    }

    /**
     * Tính confidence score
     */
    private function calculateConfidence($text, $intent, $entities) {
        $base_score = 0.5;
        
        // Tăng điểm nếu có intent rõ ràng
        if ($intent !== self::INTENT_UNKNOWN) {
            $base_score += 0.3;
        }
        
        // Tăng điểm theo số lượng entity tìm được
        $entity_count = count($entities);
        $base_score += min(0.2, $entity_count * 0.05);
        
        // Giảm điểm nếu câu quá ngắn hoặc quá dài
        $word_count = str_word_count($text);
        if ($word_count < 3) {
            $base_score -= 0.2;
        } elseif ($word_count > 50) {
            $base_score -= 0.1;
        }
        
        return min(1.0, max(0.0, $base_score));
    }

    /**
     * Parse date string
     */
    private function parseDate($date_string) {
        $formats = ['d/m/Y', 'd-m-Y', 'm/d/Y', 'm-d-Y', 'Y-m-d'];
        
        foreach ($formats as $format) {
            $date = DateTime::createFromFormat($format, $date_string);
            if ($date !== false) {
                return $date->format('Y-m-d');
            }
        }
        
        return null;
    }

    /**
     * Lấy gợi ý clarification khi intent không rõ
     */
    public function getSuggestions($user_text, $classification_result) {
        $suggestions = [];
        
        if ($classification_result['confidence'] < 0.7) {
            if (empty($classification_result['entities']['book_title'])) {
                $suggestions[] = "Bạn đang nói về sách nào? (vui lòng ghi rõ tên sách)";
            }
            
            if ($classification_result['intent'] === self::INTENT_UNKNOWN) {
                $suggestions[] = "Bạn muốn tôi giúp gì? (xem thông tin, liệt kê, tóm tắt, tìm kiếm, hoặc thống kê)";
            }
            
            if (empty($classification_result['entities'])) {
                $suggestions[] = "Vui lòng cung cấp thêm chi tiết cụ thể về yêu cầu của bạn.";
            }
        }
        
        return $suggestions;
    }

    /**
     * Kiểm tra xem có cần xác nhận hành động không
     */
    public function requiresConfirmation($classification_result) {
        $intent = $classification_result['intent'];
        $entities = $classification_result['entities'];
        
        // Các hành động nguy hiểm cần xác nhận
        $dangerous_actions = [self::INTENT_ACTION, self::INTENT_UPDATE];
        
        if (in_array($intent, $dangerous_actions)) {
            // Xác nhận nếu có ID cụ thể
            if (isset($entities['highlight_id']) || 
                isset($entities['comment_id']) || 
                isset($entities['review_id']) ||
                isset($entities['user_id'])) {
                return true;
            }
        }
        
        return false;
    }
}

?>