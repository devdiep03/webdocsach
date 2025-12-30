<?php
/**
 * Response Synthesizer - Module tạo câu trả lời từ dữ liệu truy xuất với evidence và nguồn trích dẫn
 * Web Đọc Sách AI - Backend
 */

class ResponseSynthesizer {
    
    private $conn;
    private $openai_api_key;
    private $model;
    
    // Response formats
    const FORMAT_STRUCTURED = 'structured';
    const FORMAT_NARRATIVE = 'narrative';
    const FORMAT_LIST = 'list';
    const FORMAT_TABLE = 'table';
    const FORMAT_JSON = 'json';
    
    // Evidence types
    const EVIDENCE_DATABASE = 'database';
    const EVIDENCE_VECTOR = 'vector';
    const EVIDENCE_CALCULATION = 'calculation';
    
    public function __construct($db_connection, $openai_api_key = null) {
        $this->conn = $db_connection;
        $this->openai_api_key = $openai_api_key ?: OPENAI_API_KEY;
        $this->model = OPENAI_MODEL ?: 'gpt-3.5-turbo';
    }

    /**
     * Tổng hợp câu trả lời từ dữ liệu đã truy xuất
     */
    public function synthesizeResponse($classification, $retrieved_data, $response_format = self::FORMAT_STRUCTURED) {
        try {
            $intent = $classification['intent'];
            $entities = $classification['entities'];
            $original_question = $classification['original_text'];
            
            // Chuẩn bị evidence từ dữ liệu
            $evidence = $this->prepareEvidence($retrieved_data);
            
            // Kiểm tra xem có dữ liệu không
            if (empty($evidence)) {
                return $this->generateNoDataResponse($classification);
            }
            
            // Tạo response theo intent
            switch ($intent) {
                case IntentClassifier::INTENT_GET_ENTITY:
                    return $this->synthesizeEntityResponse($classification, $evidence, $response_format);
                    
                case IntentClassifier::INTENT_LIST:
                    return $this->synthesizeListResponse($classification, $evidence, $response_format);
                    
                case IntentClassifier::INTENT_SUMMARY:
                    return $this->synthesizeSummaryResponse($classification, $evidence, $response_format);
                    
                case IntentClassifier::INTENT_STATS:
                    return $this->synthesizeStatsResponse($classification, $evidence, $response_format);
                    
                case IntentClassifier::INTENT_SEARCH:
                    return $this->synthesizeSearchResponse($classification, $evidence, $response_format);
                    
                case IntentClassifier::INTENT_ACTION:
                case IntentClassifier::INTENT_UPDATE:
                    return $this->synthesizeActionResponse($classification, $evidence, $response_format);
                    
                default:
                    return $this->synthesizeGenericResponse($classification, $evidence, $response_format);
            }
            
        } catch (Exception $e) {
            return $this->generateErrorResponse($e->getMessage());
        }
    }

    /**
     * Chuẩn bị evidence từ retrieved data
     */
    private function prepareEvidence($retrieved_data) {
        $evidence = [];
        
        foreach ($retrieved_data as $source => $data) {
            if (empty($data)) {
                continue;
            }
            
            switch ($source) {
                case 'sql_results':
                    foreach ($data as $result) {
                        if (is_array($result['result'])) {
                            foreach ($result['result'] as $row) {
                                $evidence[] = [
                                    'type' => self::EVIDENCE_DATABASE,
                                    'source' => $result['template'],
                                    'data' => $row,
                                    'confidence' => 1.0
                                ];
                            }
                        } elseif ($result['result'] !== null) {
                            $evidence[] = [
                                'type' => self::EVIDENCE_DATABASE,
                                'source' => $result['template'],
                                'data' => $result['result'],
                                'confidence' => 1.0
                            ];
                        }
                    }
                    break;
                    
                case 'vector_results':
                    foreach ($data as $result) {
                        $evidence[] = [
                            'type' => self::EVIDENCE_VECTOR,
                            'source' => 'vector_search',
                            'data' => $result,
                            'confidence' => $result['similarity'] ?? 0.5
                        ];
                    }
                    break;
                    
                case 'calculations':
                    foreach ($data as $calc) {
                        $evidence[] = [
                            'type' => self::EVIDENCE_CALCULATION,
                            'source' => $calc['type'],
                            'data' => $calc['result'],
                            'confidence' => 1.0
                        ];
                    }
                    break;
            }
        }
        
        // Sort by confidence
        usort($evidence, function($a, $b) {
            return $b['confidence'] <=> $a['confidence'];
        });
        
        return $evidence;
    }

    /**
     * Tổng hợp response cho GET_ENTITY
     */
    private function synthesizeEntityResponse($classification, $evidence, $format) {
        $entities = $classification['entities'];
        
        if (isset($entities['book_title'])) {
            return $this->synthesizeBookResponse($evidence, $format);
        } elseif (isset($entities['highlight_id'])) {
            return $this->synthesizeHighlightResponse($evidence, $format);
        } elseif (isset($entities['user_id'])) {
            return $this->synthesizeUserResponse($evidence, $format);
        }
        
        return $this->synthesizeGenericEntityResponse($evidence, $format);
    }

    /**
     * Tổng hợp response cho sách
     */
    private function synthesizeBookResponse($evidence, $format) {
        $book_data = null;
        $book_stats = [];
        
        foreach ($evidence as $item) {
            if ($item['type'] === self::EVIDENCE_DATABASE) {
                $data = $item['data'];
                if (isset($data['title'])) {
                    $book_data = $data;
                } elseif (isset($data['avg_rating'])) {
                    $book_stats = array_merge($book_stats, $data);
                }
            }
        }
        
        if (!$book_data) {
            return [
                'content' => 'Không tìm thấy thông tin về cuốn sách này trong hệ thống.',
                'evidence' => [],
                'has_data' => false
            ];
        }
        
        $response_content = $this->formatBookInfo($book_data, $book_stats, $format);
        $evidence_list = $this->formatEvidence($evidence);
        
        return [
            'content' => $response_content,
            'evidence' => $evidence_list,
            'has_data' => true,
            'source_count' => count($evidence)
        ];
    }

    /**
     * Format thông tin sách
     */
    private function formatBookInfo($book_data, $stats, $format) {
        switch ($format) {
            case self::FORMAT_NARRATIVE:
                $content = "**{$book_data['title']}**\n\n";
                $content .= "**Tác giả:** {$book_data['author']}\n\n";
                
                if (isset($book_data['category_name'])) {
                    $content .= "**Thể loại:** {$book_data['category_name']}\n\n";
                }
                
                $content .= "**Mô tả:** {$book_data['description']}\n\n";
                
                if (isset($book_data['avg_rating'])) {
                    $rating = round($book_data['avg_rating'], 1);
                    $review_count = $book_data['review_count'] ?? 0;
                    $content .= "**Đánh giá:** {$rating}/5.0 ({$review_count} đánh giá)\n\n";
                }
                
                $content .= "*Nguồn: Cơ sở dữ liệu hệ thống*";
                break;
                
            case self::FORMAT_JSON:
                $content = json_encode($book_data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
                break;
                
            default: // STRUCTURED
                $content = "**Thông tin sách**\n\n";
                $content .= "• **Tên sách:** {$book_data['title']}\n";
                $content .= "• **Tác giả:** {$book_data['author']}\n";
                
                if (isset($book_data['category_name'])) {
                    $content .= "• **Thể loại:** {$book_data['category_name']}\n";
                }
                
                if (isset($book_data['avg_rating'])) {
                    $rating = round($book_data['avg_rating'], 1);
                    $review_count = $book_data['review_count'] ?? 0;
                    $content .= "• **Đánh giá:** {$rating}/5.0 ({$review_count} đánh giá)\n";
                }
                
                $content .= "\n**Mô tả:**\n{$book_data['description']}";
        }
        
        return $content;
    }

    /**
     * Tổng hợp response cho LIST
     */
    private function synthesizeListResponse($classification, $evidence, $format) {
        $entities = $classification['entities'];
        $list_items = [];
        
        foreach ($evidence as $item) {
            if ($item['type'] === self::EVIDENCE_DATABASE && is_array($item['data'])) {
                $list_items[] = $item['data'];
            }
        }
        
        if (empty($list_items)) {
            return [
                'content' => 'Không tìm thấy dữ liệu phù hợp với yêu cầu.',
                'evidence' => [],
                'has_data' => false
            ];
        }
        
        $response_content = $this->formatList($list_items, $entities, $format);
        $evidence_list = $this->formatEvidence($evidence);
        
        return [
            'content' => $response_content,
            'evidence' => $evidence_list,
            'has_data' => true,
            'total_items' => count($list_items)
        ];
    }

    /**
     * Format danh sách
     */
    private function formatList($items, $entities, $format) {
        $item_type = $this->detectListType($items[0]);
        $total = count($items);
        
        switch ($format) {
            case self::FORMAT_TABLE:
                return $this->formatAsTable($items, $item_type);
                
            case self::FORMAT_JSON:
                return json_encode($items, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
                
            default: // LIST hoặc STRUCTURED
                $content = "**Kết quả tìm thấy: {$total} mục**\n\n";
                
                foreach ($items as $index => $item) {
                    $content .= ($index + 1) . ". " . $this->formatListItem($item, $item_type) . "\n\n";
                }
                
                return $content;
        }
    }

    /**
     * Xác định loại list
     */
    private function detectListType($sample_item) {
        if (isset($sample_item['book_title'])) {
            return 'highlight';
        } elseif (isset($sample_item['title']) && isset($sample_item['author'])) {
            return 'book';
        } elseif (isset($sample_item['username'])) {
            return 'user';
        } elseif (isset($sample_item['rating'])) {
            return 'review';
        }
        
        return 'generic';
    }

    /**
     * Format một item trong list
     */
    private function formatListItem($item, $type) {
        switch ($type) {
            case 'highlight':
                $content = "**Highlight từ {$item['book_title']}**\n";
                $content .= "└ *\"{$item['text']}\"*";
                if (isset($item['page_number'])) {
                    $content .= " (trang {$item['page_number']})";
                }
                return $content;
                
            case 'book':
                $content = "**{$item['title']}** - {$item['author']}";
                if (isset($item['avg_rating'])) {
                    $rating = round($item['avg_rating'], 1);
                    $content .= " ({$rating}⭐)";
                }
                return $content;
                
            case 'user':
                return "**{$item['full_name']}** (@{$item['username']})";
                
            case 'review':
                $content = "**Đánh giá {$item['rating']}/5** cho \"{$item['book_title']}\"";
                if (isset($item['username'])) {
                    $content .= " bởi {$item['username']}";
                }
                return $content;
                
            default:
                return json_encode($item, JSON_UNESCAPED_UNICODE);
        }
    }

    /**
     * Tổng hợp response cho SUMMARY sử dụng AI
     */
    private function synthesizeSummaryResponse($classification, $evidence, $format) {
        $entities = $classification['entities'];
        $book_title = $entities['book_title'] ?? 'cuốn sách';
        $chapter_number = $entities['chapter_number'] ?? null;
        
        // Chuẩn bị nội dung để tóm tắt
        $content_passages = [];
        foreach ($evidence as $item) {
            if ($item['type'] === self::EVIDENCE_VECTOR || $item['type'] === self::EVIDENCE_DATABASE) {
                $data = $item['data'];
                if (isset($data['content_text'])) {
                    $content_passages[] = $data['content_text'];
                } elseif (isset($data['description'])) {
                    $content_passages[] = $data['description'];
                }
            }
        }
        
        if (empty($content_passages)) {
            return [
                'content' => "Không tìm thấy nội dung để tóm tắt cho {$book_title}.",
                'evidence' => [],
                'has_data' => false
            ];
        }
        
        // Gọi AI để tóm tắt
        try {
            $summary = $this->generateAISummary($content_passages, $book_title, $chapter_number);
            
            return [
                'content' => $summary,
                'evidence' => $this->formatEvidence($evidence),
                'has_data' => true,
                'ai_generated' => true
            ];
            
        } catch (Exception $e) {
            // Fallback: tóm tắt đơn giản
            $fallback_summary = $this->generateSimpleSummary($content_passages, $book_title, $chapter_number);
            
            return [
                'content' => $fallback_summary,
                'evidence' => $this->formatEvidence($evidence),
                'has_data' => true,
                'ai_generated' => false
            ];
        }
    }

    /**
     * Tạo tóm tắt bằng AI
     */
    private function generateAISummary($passages, $book_title, $chapter_number = null) {
        $combined_content = implode("\n\n", array_slice($passages, 0, 5)); // Giới hạn để tránh quá dài
        
        $prompt = "Bạn là một AI chuyên gia về sách. Hãy tóm tắt nội dung dưới đây một cách ngắn gọn, súc tích và dễ hiểu. ";
        
        if ($chapter_number) {
            $prompt .= "Đây là nội dung chương {$chapter_number} của cuốn sách \"{$book_title}\". ";
        } else {
            $prompt .= "Đây là nội dung của cuốn sách \"{$book_title}\". ";
        }
        
        $prompt .= "CHỈ sử dụng thông tin được cung cấp, không tự thêm thông tin. Nếu thông tin không đủ, hãy nói rõ.\n\nNội dung:\n{$combined_content}";
        
        $messages = [
            [
                'role' => 'system',
                'content' => 'Bạn là một AI chuyên gia tóm tắt nội dung. Luôn dựa vào thông tin được cung cấp, không tự suy diễn. Trả lời bằng tiếng Việt.'
            ],
            [
                'role' => 'user',
                'content' => $prompt
            ]
        ];
        
        return $this->callOpenAI($messages);
    }

    /**
     * Tạo tóm tắt đơn giản
     */
    private function generateSimpleSummary($passages, $book_title, $chapter_number = null) {
        $combined = implode(" ", $passages);
        $sentences = preg_split('/[.!?]+/', $combined);
        $sentences = array_filter(array_map('trim', $sentences));
        
        $summary_sentences = array_slice($sentences, 0, 3);
        $summary = implode('. ', $summary_sentences) . '.';
        
        $prefix = $chapter_number ? 
            "Tóm tắt chương {$chapter_number} của \"{$book_title}\":\n\n" : 
            "Tóm tắt \"{$book_title}\":\n\n";
            
        return $prefix . $summary . "\n\n*Nguồn: Tóm tắt tự động từ nội dung có sẵn*";
    }

    /**
     * Tổng hợp response cho STATS
     */
    private function synthesizeStatsResponse($classification, $evidence, $format) {
        $stats_data = [];
        
        foreach ($evidence as $item) {
            if ($item['type'] === self::EVIDENCE_DATABASE) {
                $stats_data = array_merge($stats_data, $item['data']);
            }
        }
        
        if (empty($stats_data)) {
            return [
                'content' => 'Không có dữ liệu thống kê.',
                'evidence' => [],
                'has_data' => false
            ];
        }
        
        $response_content = $this->formatStats($stats_data, $format);
        
        return [
            'content' => $response_content,
            'evidence' => $this->formatEvidence($evidence),
            'has_data' => true,
            'stats_data' => $stats_data
        ];
    }

    /**
     * Format thống kê
     */
    private function formatStats($stats, $format) {
        switch ($format) {
            case self::FORMAT_JSON:
                return json_encode($stats, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
                
            default:
                $content = "**Thống kê hệ thống**\n\n";
                
                foreach ($stats as $key => $value) {
                    $label = $this->getStatsLabel($key);
                    $formatted_value = $this->formatStatsValue($value);
                    $content .= "• **{$label}:** {$formatted_value}\n";
                }
                
                return $content;
        }
    }

    /**
     * Lấy label cho stats
     */
    private function getStatsLabel($key) {
        $labels = [
            'total_books' => 'Tổng số sách',
            'total_users' => 'Tổng số người dùng',
            'total_highlights' => 'Tổng số highlight',
            'total_reviews' => 'Tổng số đánh giá',
            'books_started' => 'Sách đã bắt đầu đọc',
            'books_completed' => 'Sách đã hoàn thành',
            'avg_completion' => 'Tỷ lệ hoàn thành trung bình',
            'last_reading_date' => 'Lần đọc gần nhất'
        ];
        
        return $labels[$key] ?? ucfirst(str_replace('_', ' ', $key));
    }

    /**
     * Format giá trị stats
     */
    private function formatStatsValue($value) {
        if (is_numeric($value)) {
            if (strpos((string)$value, '.') !== false) {
                return number_format($value, 1) . '%';
            } else {
                return number_format($value);
            }
        }
        
        return $value;
    }

    /**
     * Format evidence
     */
    private function formatEvidence($evidence) {
        $formatted = [];
        
        foreach ($evidence as $item) {
            $formatted[] = [
                'type' => $item['type'],
                'source' => $item['source'],
                'confidence' => $item['confidence'],
                'description' => $this->getEvidenceDescription($item)
            ];
        }
        
        return $formatted;
    }

    /**
     * Lấy mô tả evidence
     */
    private function getEvidenceDescription($evidence) {
        switch ($evidence['type']) {
            case self::EVIDENCE_DATABASE:
                return "Dữ liệu từ cơ sở dữ liệu - " . $evidence['source'];
            case self::EVIDENCE_VECTOR:
                return "Tìm kiếm ngữ nghĩa - độ tương đồng: " . round($evidence['confidence'], 2);
            case self::EVIDENCE_CALCULATION:
                return "Tính toán - " . $evidence['source'];
            default:
                return "Nguồn không xác định";
        }
    }

    /**
     * Response khi không có dữ liệu
     */
    private function generateNoDataResponse($classification) {
        $entities = $classification['entities'];
        
        if (isset($entities['book_title'])) {
            $suggestion = "Bạn có thể thử:\n• Kiểm tra lại tên sách\n• Thêm sách vào hệ thống nếu chưa có";
        } elseif (isset($entities['user_id'])) {
            $suggestion = "Người dùng này có thể chưa có dữ liệu hoặc đã được ẩn.";
        } else {
            $suggestion = "Hãy thử cung cấp thêm thông tin chi tiết hoặc kiểm tra lại yêu cầu.";
        }
        
        return [
            'content' => "Không tìm thấy thông tin trong hệ thống.\n\n" . $suggestion,
            'evidence' => [],
            'has_data' => false,
            'suggestions' => [$suggestion]
        ];
    }

    /**
     * Response cho action/update
     */
    private function synthesizeActionResponse($classification, $evidence, $format) {
        $entities = $classification['entities'];
        $action_type = $classification['intent'];
        
        if ($action_type === IntentClassifier::INTENT_ACTION) {
            $content = "Hành động đã được thực hiện thành công.";
            
            if (isset($entities['highlight_id'])) {
                $content = "Đã xóa highlight ID {$entities['highlight_id']}.";
            } elseif (isset($entities['comment_id'])) {
                $content = "Đã xóa comment ID {$entities['comment_id']}.";
            }
        } else {
            $content = "Cập nhật đã được thực hiện thành công.";
        }
        
        return [
            'content' => $content,
            'evidence' => $this->formatEvidence($evidence),
            'has_data' => true,
            'action_completed' => true
        ];
    }

    /**
     * Response generic
     */
    private function synthesizeGenericResponse($classification, $evidence, $format) {
        if (empty($evidence)) {
            return $this->generateNoDataResponse($classification);
        }
        
        $content = "Đây là thông tin tìm được:\n\n";
        
        foreach ($evidence as $index => $item) {
            $content .= ($index + 1) . ". " . $this->formatGenericEvidence($item) . "\n\n";
        }
        
        return [
            'content' => $content,
            'evidence' => $this->formatEvidence($evidence),
            'has_data' => true
        ];
    }

    /**
     * Format generic evidence
     */
    private function formatGenericEvidence($evidence) {
        $data = $evidence['data'];
        
        if (is_array($data)) {
            $key_value_pairs = [];
            foreach ($data as $key => $value) {
                if (!is_array($value) && !is_object($value)) {
                    $key_value_pairs[] = "**{$key}:** {$value}";
                }
            }
            return implode(", ", array_slice($key_value_pairs, 0, 3));
        }
        
        return (string)$data;
    }

    /**
     * Response lỗi
     */
    private function generateErrorResponse($error_message) {
        return [
            'content' => "Xin lỗi, đã xảy ra lỗi khi xử lý yêu cầu của bạn. Vui lòng thử lại sau.",
            'evidence' => [],
            'has_data' => false,
            'error' => true,
            'error_message' => $error_message
        ];
    }

    /**
     * Gọi OpenAI API
     */
    private function callOpenAI($messages) {
        if (empty($this->openai_api_key)) {
            throw new Exception('OpenAI API key not configured');
        }
        
        $data = [
            'model' => $this->model,
            'messages' => $messages,
            'max_tokens' => 500,
            'temperature' => 0.3
        ];

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $this->openai_api_key
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => OPENAI_API_URL,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_TIMEOUT => 30
        ]);

        $response = curl_exec($ch);
        $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($http_code !== 200) {
            throw new Exception('OpenAI API Error: HTTP ' . $http_code);
        }

        $result = json_decode($response, true);
        if (!$result || !isset($result['choices'][0]['message']['content'])) {
            throw new Exception('Invalid OpenAI API response');
        }

        return $result['choices'][0]['message']['content'];
    }

    /**
     * Format as table
     */
    private function formatAsTable($items, $type) {
        if (empty($items)) {
            return "Không có dữ liệu để hiển thị.";
        }
        
        $headers = $this->getTableHeaders($type);
        $rows = [];
        
        foreach ($items as $item) {
            $row = [];
            foreach ($headers as $header => $key) {
                $row[] = $item[$key] ?? '-';
            }
            $rows[] = $row;
        }
        
        return $this->createMarkdownTable(array_keys($headers), $rows);
    }

    /**
     * Lấy headers cho table
     */
    private function getTableHeaders($type) {
        switch ($type) {
            case 'book':
                return [
                    'Tên sách' => 'title',
                    'Tác giả' => 'author',
                    'Đánh giá' => 'avg_rating'
                ];
            case 'highlight':
                return [
                    'Sách' => 'book_title',
                    'Nội dung' => 'text',
                    'Trang' => 'page_number'
                ];
            default:
                return ['Dữ liệu' => 'title'];
        }
    }

    /**
     * Tạo markdown table
     */
    private function createMarkdownTable($headers, $rows) {
        $table = "| " . implode(" | ", $headers) . " |\n";
        $table .= "|" . str_repeat(" --- |", count($headers)) . "\n";
        
        foreach ($rows as $row) {
            $table .= "| " . implode(" | ", $row) . " |\n";
        }
        
        return $table;
    }
}

?>