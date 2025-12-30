<?php
/**
 * QueryRouter - Phân loại và định tuyến câu hỏi
 */

class QueryRouter {
    private $patterns = [
        // [FIX] Thêm book_stats lên ĐẦU để ưu tiên nhận diện
        'book_stats' => [
            '/bao nhiêu bình luận/iu',
            '/có mấy bình luận/iu',
            '/bao nhiêu comment/iu',
            '/có.*bình luận.*không/iu',
            '/đánh giá.*thế nào/iu',
            '/review.*ra sao/iu',
            '/sách này.*bình luận/iu', // Bắt cụ thể "sách này có bao nhiêu bình luận"
            '/mấy comment/iu',
            '/số bình luận/iu',
            '/comment count/iu'
        ],
        'recommendation' => [
            '/gợi ý.*tương tự/iu',   // Bắt "gợi ý sách tương tự"
            '/sách.*tương tự/iu',    // Bắt "sách nào tương tự"
            '/sách.*giống/iu',       // Bắt "sách giống cuốn này"
            '/tựa như/iu',
            '/nên đọc gì tiếp/iu',
            '/gợi ý\s+sách/iu',      // "gợi ý sách"
            '/goi\s+y\s+sach/i',     // No diacritics
            '/recommend\s+(me\s+)?a?\s*(book|sách)/i',  // "recommend me a book"
            '/recommend/i',
            '/tư vấn sách/iu',
            '/tu van sach/i',        // No diacritics
            '/sách nào hay/iu',
            '/nên đọc sách gì/iu',
            '/sách hay/iu',
            '/đề xuất sách/iu',
            '/de xuat sach/i',       // No diacritics
            '/sách phù hợp/iu',
            '/sách tương tự/iu',
            '/sach tuong tu/i',      // No diacritics
            '/gợi ý.*sách/iu',
            '/goi y.*sach/i',        // No diacritics
            '/sách.*gợi ý/iu',
            '/muốn đọc sách/iu',
            '/suggestion/i',
            '/what.*should.*read/i'
        ],
        'book_search' => [
            // [THÊM MỚI] Patterns cho tìm sách theo tác giả
            '/sách của\s+.+/ui',       // Bắt "sách của Nguyễn Nhật Ánh"
            '/tác phẩm của\s+.+/ui',   // Bắt "tác phẩm của Nam Cao"
            '/cuốn sách của\s+.+/ui',  // Bắt "cuốn sách của..."
            
            '/tìm sách/i',
            '/tìm kiếm sách/i', 
            '/có sách nào/i',
            '/sách về\s+\w+/ui',   // "sách về [keyword]" - use 'u' flag for Unicode
            '/những cuốn.*thư viện/i',
            '/nhựng cuốn.*thư viện/i',  // Handle typo
            '/nh.*ng cu.*n.*th.*vi.*n/i',  // Flexible pattern for encoding issues
            '/cuốn.*có.*thư viện/i',
            '/cu.*n.*c.*th.*vi.*n/i',  // Flexible for encoding
            '/sách.*có.*thư viện/i',
            '/danh sách sách/i',
            '/list.*book/i',
            '/books.*library/i',
            '/cuốn nào/i',
            '/có cuốn nào/i',
            '/những sách/i',
            '/các sách/i',
            '/có.*trong.*thư.*viện/i',  // More flexible
            '/.*cuốn.*thư.*viện/i'  // Very flexible
        ],
        'book_info' => [
            '/thông tin sách/i',
            '/chi tiết sách/i',
            '/sách (.+) có gì/i',
            '/nội dung sách/i',
            '/^([A-Za-z0-9\s]{3,50})\s+nói về\s+/i',      // "[specific_book_title] nói về [something]" - more restrictive
            '/^([A-Za-z0-9\s]{3,50})\s+kể về\s+/i',       // "[specific_book_title] kể về [something]" - more restrictive
            '/về gì/i',
            '/mô tả/i',
            '/nội dung/i',
            '/kể về/i',
            '/nói về/i',
            '/bao nhiêu trang/i',
            '/có bao nhiêu trang/i',
            '/.*trang/i',  // General page queries
            '/.*có.*trang/i',
            '/số trang/i',
            '/pages/i',
            '/page count/i',
            '/tác giả/i',
            '/author/i',
            '/ai viết/i',
            '/người viết/i',
            '/viết bởi/i',
            '/tác giả là ai/i',
            '/ai là tác giả/i',
            '/tác giả của/i',
            '/xuất bản/i',
            '/nhà xuất bản/i',
            '/publisher/i',
            '/do ai xuất bản/i',
            '/ai xuất bản/i',
            '/tác giả của/i',        // Add specific author query patterns
            '/tác giả là ai/i',      // "tác giả là ai"
            '/ai là tác giả/i',      // "ai là tác giả"
            '/của (.+) là ai/i',     // "của [book] là ai"
            '/(.+) tác giả/i',       // "[book] tác giả"
            '/(.+) ai viết/i',       // "[book] ai viết"
            '/(.+) viết bởi/i',      // "[book] viết bởi"
            '/ai viết (.+)/i',       // "ai viết [book]"
            '/tác giả cuốn/i',       // "tác giả cuốn"
            '/author of/i',          // English patterns
            '/who wrote/i',
            '/written by/i',
            '/.*viết/i',
            '/nhà xuất bản/i',
            '/publisher/i',
            '/số đỏ/i',  // Specific book titles
            '/^s[ố]* *đ[ỏ]*/i',  // More specific pattern for "số đỏ"
            '/nhà giả kim/i',
            '/đắc nhân tâm/i',
            '/clean code/i',
            '/java/i',
            '/python/i'
        ],
        'reading_stats' => [
            '/thống kê/i',
            '/đã đọc bao nhiêu/i',
            '/tiến độ/i',
            '/reading progress/i',
            '/số lượng/i',
            '/bao nhiêu.*sách/i',
            '/tổng.*sách/i'
        ],
        'user_activity' => [
            '/hoạt động/i',
            '/lịch sử/i',
            '/đã làm gì/i',
            '/activity/i'
        ],
        'general_help' => [
            '/hướng dẫn/i',
            '/cách sử dụng/i',
            '/help/i',
            '/giúp đỡ/i',
            '/hello/i',
            '/xin chào/i',
            '/chào/i'
        ]
    ];

    public function classifyQuery($message) {
        $message = trim($message);
        $lowerMessage = mb_strtolower($message, 'UTF-8');
        
        error_log("🔍 QueryRouter::classifyQuery() called with: '$message'");
        error_log("🔍 Lowercased message: '$lowerMessage'");
        
        // Array to store all potential matches with their scores
        $allMatches = [];
        
        // [FIX] Danh sách sách THẬT SỰ CÓ TRONG DATABASE 
        // Chỉ map những cuốn sách thực sự tồn tại để tránh lỗi "sách không tồn tại"
        $bookTitles = [
            // Sách Văn Học Kinh Điển - NHỮNG CUỐN THẬT SỰ CÓ TRONG DATABASE
            'Pride and Prejudice' => ['pride', 'prejudice', 'kiêu hãnh', 'định kiến'],
            '1984' => ['1984', 'nineteen eighty four', 'orwell', 'một chín tám bốn'],
            'Nhà giả kim' => ['nhà giả kim', 'nha gia kim', 'alchemist', 'giả kim', 'gia kim'],
            'To Kill a Mockingbird' => ['to kill mockingbird', 'mockingbird', 'chim nhại', 'harper lee'],
            'The Great Gatsby' => ['great gatsby', 'gatsby', 'jay gatsby', 'fitzgerald'],
            'Little Women' => ['little women', 'phụ nữ nhỏ bé', 'louisa alcott'],
            'The Catcher in the Rye' => ['catcher rye', 'catcher', 'holden caulfield', 'salinger'],
            'The Picture of Dorian Gray' => ['dorian gray', 'oscar wilde', 'dorian', 'chân dung'],
            'Into the Wild' => ['into the wild', 'vào hoang dã', 'jon krakauer'],
            'Ngọn Đèn Trong Đêm Bão' => ['ngọn đèn', 'đêm bão', 'ngon den', 'dem bao'],
            
            // Sách Kinh Tế & Đầu Tư - CUỐN DUY NHẤT CÓ TRONG DATABASE
            'The Intelligent Investor' => ['intelligent investor', 'nhà đầu tư thông minh', 'benjamin graham', 'investment', 'đầu tư thông minh'],
        ];
        
        $extractedTitle = null;
        foreach ($bookTitles as $canonicalTitle => $variants) {
            foreach ($variants as $variant) {
                if (strpos($lowerMessage, $variant) !== false) {
                    $extractedTitle = $canonicalTitle;
                    error_log("📚 EXTRACTED TITLE: '$canonicalTitle' from variant '$variant' in message '$message'");
                    break 2;
                }
            }
        }
        
        if (!$extractedTitle) {
            error_log("📚 NO TITLE EXTRACTED from message: '$message'");
        }
        
        // Check for page-related queries
        $isPageQuery = preg_match('/bao nhi[êế]u trang|có.*trang|s[ố].*trang|.*trang/ui', $message);
        
        // Check for author-related queries  
        $isAuthorQuery = preg_match('/ai vi[ếê]t|t[áa]c gi[áa]|author|ng[ườư]*i vi[ếê]t|vi[ếê]t b[ở]*i|t[áa]c gi[áa].*l[àa].*ai|t[áa]c gi[áa].*c[ủ]a/ui', $message);
        
        // Check for content/description queries
        $isContentQuery = preg_match('/n[ội]i dung|m[ô] t[ả]|k[ể] v[ề]|n[ó]i v[ề]|v[ề] g[ì]|content|description|kh[á]i qu[á]t/ui', $message);
        
        // Check for publisher-related queries
        $isPublisherQuery = preg_match('/xu[ấ]t b[ả]n|nh[à] xu[ấ]t b[ả]n|publisher|do ai xu[ấ]t b[ả]n|ai xu[ấ]t b[ả]n/ui', $message);
        
        // [NEW] Check for contextual queries - referring to previously mentioned book
        // Pattern 1: Explicit pronouns - FIX: "này" uses dot-below diacritic
        $isContextualQuery = preg_match('/s[áa]ch n[àầậy]+|cu[ố]n n[àầậy]+|n[óoồộ]+|n[óoồộ]+ n[óoồộ]+i|n[óoồộ]+ k[ể]|thi[ế]u n[àầậy]+|c[ủ]a n[óoồộ]+|n[óoồộ]+ c[óoồộ]+|n[óoồộ]+ l[àậ]+|it|this book|this one/ui', $message);
        
        // Pattern 2: Questions about book properties with "này" (this) or contextual words  
        $hasThisReference = preg_match('/n[àầậy]+|s[áa]ch n[óoồộ]+i|cu[ố]n n[óoồộ]+i/', $message);
        
        // Pattern 3: Pure contextual questions (start with question words, no specific book mentioned)
        $isPureContextualQuestion = preg_match('/^(n[óo]i v[ề]|k[ể] v[ề]|v[ề] g[ì]|n[ội]i dung g[ì]|bao nhi[êế]u trang|ai vi[ếê]t|t[áa]c gi[áa] l[àa] ai)/ui', trim($message));
        
        // Pattern 3b: Mid-sentence contextual questions (common patterns)
        $isMidContextualQuestion = preg_match('/(^|\\s)(n[óo]i v[ề] n[ội]i dung g[ì]|n[óo]i v[ề] g[ì]|k[ể] v[ề] g[ì]|c[óo] n[ội]i dung g[ì])/ui', $message);
        
        // Pattern 4: Asking about book properties but no specific book title found
        $hasSpecificBookName = !empty($extractedTitle);
        $isBookPropertyQuery = ($isContentQuery || $isAuthorQuery || $isPageQuery || $isPublisherQuery);
        $isImplicitContextual = ($isBookPropertyQuery && !$hasSpecificBookName);
        
        // Test individual patterns for debugging with specific Vietnamese words
        $testSachNay = preg_match('/sách này/', $lowerMessage);
        $testNay = preg_match('/này/', $lowerMessage);
        $testNoiVe = preg_match('/nói về/', $lowerMessage);
        $testNoiVeNoiDung = preg_match('/nói về nội dung/', $lowerMessage);
        error_log("🧪 Simple pattern tests: sách này=$testSachNay, này=$testNay, nói về=$testNoiVe, nói về nội dung=$testNoiVeNoiDung");
        
        // Debug all variables
        error_log("🔍 DEBUG for '$message':");
        error_log("   - isContextualQuery (explicit): " . ($isContextualQuery ? 'YES' : 'NO'));
        error_log("   - hasThisReference: " . ($hasThisReference ? 'YES' : 'NO'));
        error_log("   - isPureContextualQuestion: " . ($isPureContextualQuestion ? 'YES' : 'NO'));
        error_log("   - isMidContextualQuestion: " . ($isMidContextualQuestion ? 'YES' : 'NO'));
        error_log("   - isImplicitContextual: " . ($isImplicitContextual ? 'YES' : 'NO'));
        error_log("   - isContentQuery: " . ($isContentQuery ? 'YES' : 'NO'));
        error_log("   - extractedTitle: " . ($extractedTitle ?: 'NULL'));
        error_log("   - hasSpecificBookName: " . ($hasSpecificBookName ? 'YES' : 'NO'));
        
        // Combine all contextual indicators
        if ($isContextualQuery || $hasThisReference || $isPureContextualQuestion || $isMidContextualQuestion || $isImplicitContextual) {
            $isContextualQuery = true;
        }
        
        // If it's a contextual query, mark it as contextual book_info
        if ($isContextualQuery) {
            error_log("🎯 CONTEXTUAL QUERY DETECTED: '$message'");
            error_log("   - hasThisReference: " . ($hasThisReference ? 'YES' : 'NO'));
            error_log("   - isPureContextual: " . ($isPureContextualQuestion ? 'YES' : 'NO'));
            error_log("   - isImplicitContextual: " . ($isImplicitContextual ? 'YES' : 'NO'));
            error_log("   - Query types: Content=$isContentQuery, Author=$isAuthorQuery, Page=$isPageQuery");
            return [
                'type' => 'book_info',
                'confidence' => 0.9,
                'message' => $message,
                'is_contextual' => true,
                'is_page_query' => $isPageQuery,
                'is_author_query' => $isAuthorQuery,
                'is_content_query' => $isContentQuery,
                'is_publisher_query' => $isPublisherQuery
            ];
        }
        
        foreach ($this->patterns as $type => $patterns) {
            foreach ($patterns as $pattern) {
                if (preg_match($pattern, $message, $matches)) {
                    // Calculate confidence score dynamically
                    $confidence = $this->calculateConfidence($message, $pattern, $matches);
                    
                    $result = [
                        'type' => $type,
                        'confidence' => $confidence,
                        'message' => $message,
                        'matched_pattern' => $pattern
                    ];
                    
                    // Add to all matches for comparison
                    $allMatches[] = $result;
                }
            }
        }
        
        // If we have multiple matches, choose the one with highest confidence
        if (!empty($allMatches)) {
            // Sort by confidence descending
            usort($allMatches, function($a, $b) {
                return $b['confidence'] <=> $a['confidence'];
            });
            
            $bestMatch = $allMatches[0];
            error_log("🎯 Best match: type={$bestMatch['type']}, confidence={$bestMatch['confidence']}");
            
            // Add extracted book title if found, but NOT for author searches
            if ($extractedTitle && $bestMatch['type'] !== 'book_search') {
                $bestMatch['extracted_title'] = $extractedTitle;
            }
            
            // Add query type flags
            if ($isPageQuery && $bestMatch['type'] === 'book_info') {
                $bestMatch['is_page_query'] = true;
            }
            if ($isAuthorQuery && $bestMatch['type'] === 'book_info') {
                $bestMatch['is_author_query'] = true;
            }
            if ($isContentQuery && $bestMatch['type'] === 'book_info') {
                $bestMatch['is_content_query'] = true;
            }
            if ($isPublisherQuery && $bestMatch['type'] === 'book_info') {
                $bestMatch['is_publisher_query'] = true;
            }
            
            return $bestMatch;
        }
        
        // Special handling for queries that mention book titles but didn't match patterns
        if ($extractedTitle) {
            return [
                'type' => 'book_info',
                'confidence' => 0.7,
                'message' => $message,
                'extracted_title' => $extractedTitle,
                'is_page_query' => $isPageQuery,
                'is_author_query' => $isAuthorQuery,
                'is_content_query' => $isContentQuery,
                'is_publisher_query' => $isPublisherQuery
            ];
        }
        
        // Default case
        return [
            'type' => 'general',
            'confidence' => 0.3,
            'message' => $message
        ];
    }

    public function extractKeywords($message) {
        // Loại bỏ stop words tiếng Việt
        $stopWords = ['là', 'của', 'với', 'và', 'có', 'được', 'trong', 'để', 'cho', 'về'];
        $words = explode(' ', strtolower($message));
        
        return array_filter($words, function($word) use ($stopWords) {
            return !in_array($word, $stopWords) && strlen($word) > 2;
        });
    }
    
    /**
     * Calculate confidence score based on pattern match quality
     * Factors considered:
     * 1. Match length (longer matches = higher confidence)
     * 2. Match position (earlier in message = higher confidence)
     * 3. Keyword density (more keywords matched = higher confidence)
     */
    private function calculateConfidence($message, $pattern, $matches) {
        $baseScore = 0.6; // Base confidence
        
        // Get the matched text (full match is in $matches[0])
        $matchedText = isset($matches[0]) ? $matches[0] : '';
        $matchLength = mb_strlen($matchedText, 'UTF-8');
        $messageLength = mb_strlen($message, 'UTF-8');
        
        // Factor 1: Match length ratio (0 to 0.3 points)
        // Longer matches relative to message length = more specific = higher confidence
        $lengthRatio = $messageLength > 0 ? ($matchLength / $messageLength) : 0;
        $lengthScore = min(0.3, $lengthRatio * 0.3);
        
        // Factor 2: Match position (0 to 0.1 points)
        // Earlier matches = more likely to be primary intent
        $matchPosition = mb_strpos(mb_strtolower($message, 'UTF-8'), mb_strtolower($matchedText, 'UTF-8'));
        $positionScore = $matchPosition === false ? 0 : (1 - ($matchPosition / max($messageLength, 1))) * 0.1;
        
        // Factor 3: Keyword count in pattern (0 to 0.1 points)
        // More complex patterns (with more keywords) = more specific = higher confidence
        $keywordCount = preg_match_all('/\w+/', $pattern);
        $keywordScore = min(0.1, ($keywordCount / 10) * 0.1);
        
        // Calculate final confidence
        $confidence = $baseScore + $lengthScore + $positionScore + $keywordScore;
        $confidence = min(0.95, max(0.3, $confidence)); // Clamp between 0.3 and 0.95
        
        error_log("📊 Confidence calculation: base=$baseScore, length=$lengthScore, position=$positionScore, keyword=$keywordScore => total=$confidence");
        
        return round($confidence, 2);
    }
}
?>