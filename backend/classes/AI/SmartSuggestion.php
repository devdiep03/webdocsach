<?php
/**
 * Smart Suggestion System - Fuzzy matching và auto-correction cho WebDocSach
 */

class SmartSuggestion {
    private $conn;
    private $cache = [];
    
    public function __construct($db) {
        $this->conn = $db;
        $this->loadBookIndex();
    }
    
    /**
     * Load book index for fast searching
     */
    private function loadBookIndex() {
        try {
            $sql = "SELECT id, title, author, 
                           LOWER(title) as title_lower,
                           LOWER(author) as author_lower
                    FROM books ORDER BY title";
            $stmt = $this->conn->query($sql);
            
            $this->cache['books'] = [];
            $this->cache['authors'] = [];
            $this->cache['titles'] = [];
            
            // Check connection type
            if ($this->conn instanceof PDO) {
                while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                    $this->cache['books'][] = $row;
                    $this->cache['titles'][] = $row['title_lower'];
                    
                    // Split author names for better matching
                    $authors = explode(',', $row['author_lower']);
                    foreach ($authors as $author) {
                        $this->cache['authors'][] = trim($author);
                    }
                }
            } else {
                while ($row = $stmt->fetch_assoc()) {
                    $this->cache['books'][] = $row;
                    $this->cache['titles'][] = $row['title_lower'];
                    
                    // Split author names for better matching
                    $authors = explode(',', $row['author_lower']);
                    foreach ($authors as $author) {
                        $author = trim($author);
                        if (!in_array($author, $this->cache['authors'])) {
                            $this->cache['authors'][] = $author;
                        }
                    }
                }
            }
            
        } catch (Exception $e) {
            error_log("SmartSuggestion: Failed to load book index - " . $e->getMessage());
        }
    }
    
    /**
     * Suggest corrections cho user query
     */
    public function suggestCorrections($query, $type = 'all') {
        $query = trim($query);
        if (strlen($query) < 2) return [];
        
        $suggestions = [];
        
        switch ($type) {
            case 'book_title':
                $suggestions = $this->suggestBookTitles($query);
                break;
            case 'author':
                $suggestions = $this->suggestAuthors($query);
                break;
            case 'all':
            default:
                $suggestions = array_merge(
                    $this->suggestBookTitles($query),
                    $this->suggestAuthors($query)
                );
                break;
        }
        
        // Sort by relevance score
        usort($suggestions, function($a, $b) {
            return $b['score'] <=> $a['score'];
        });
        
        return array_slice($suggestions, 0, 5);
    }
    
    /**
     * Suggest book titles với fuzzy matching
     */
    private function suggestBookTitles($query) {
        $suggestions = [];
        $query_lower = mb_strtolower($query, 'UTF-8');
        
        foreach ($this->cache['books'] as $book) {
            $score = $this->calculateSimilarity($query_lower, $book['title_lower']);
            
            if ($score > 0.4) { // Threshold for relevance
                $suggestions[] = [
                    'type' => 'book_title',
                    'original' => $book['title'],
                    'suggested' => $book['title'],
                    'author' => $book['author'],
                    'score' => $score,
                    'book_id' => $book['id'],
                    'reason' => $this->explainSuggestion($query_lower, $book['title_lower'], $score)
                ];
            }
        }
        
        return $suggestions;
    }
    
    /**
     * Suggest authors với fuzzy matching
     */
    private function suggestAuthors($query) {
        $suggestions = [];
        $query_lower = mb_strtolower($query, 'UTF-8');
        
        foreach ($this->cache['authors'] as $author) {
            $score = $this->calculateSimilarity($query_lower, $author);
            
            if ($score > 0.5) {
                // Find books by this author
                $books = array_filter($this->cache['books'], function($book) use ($author) {
                    return strpos($book['author_lower'], $author) !== false;
                });
                
                $suggestions[] = [
                    'type' => 'author',
                    'original' => $query,
                    'suggested' => $author,
                    'score' => $score,
                    'books_count' => count($books),
                    'sample_books' => array_slice(array_column($books, 'title'), 0, 3),
                    'reason' => $this->explainSuggestion($query_lower, $author, $score)
                ];
            }
        }
        
        return $suggestions;
    }
    
    /**
     * Calculate similarity score between two strings
     */
    private function calculateSimilarity($str1, $str2) {
        // Multiple similarity algorithms for better accuracy
        
        // 1. Levenshtein distance
        $len1 = mb_strlen($str1, 'UTF-8');
        $len2 = mb_strlen($str2, 'UTF-8');
        $maxLen = max($len1, $len2);
        
        if ($maxLen == 0) return 1.0;
        
        $levenshtein = levenshtein($str1, $str2);
        $levenshteinScore = 1 - ($levenshtein / $maxLen);
        
        // 2. Substring matching
        $substringScore = 0;
        if (strpos($str2, $str1) !== false) {
            $substringScore = 0.8 + (mb_strlen($str1, 'UTF-8') / mb_strlen($str2, 'UTF-8')) * 0.2;
        } elseif (strpos($str1, $str2) !== false) {
            $substringScore = 0.7 + (mb_strlen($str2, 'UTF-8') / mb_strlen($str1, 'UTF-8')) * 0.2;
        }
        
        // 3. Word matching for multi-word queries
        $words1 = explode(' ', $str1);
        $words2 = explode(' ', $str2);
        $wordMatches = 0;
        
        foreach ($words1 as $word1) {
            if (strlen(trim($word1)) < 2) continue;
            
            foreach ($words2 as $word2) {
                if (strlen(trim($word2)) < 2) continue;
                
                if (strpos($word2, $word1) !== false || strpos($word1, $word2) !== false) {
                    $wordMatches++;
                    break;
                }
            }
        }
        
        $wordScore = count($words1) > 0 ? $wordMatches / count($words1) : 0;
        
        // 4. Soundex for Vietnamese (approximation)
        $soundexScore = 0;
        if (function_exists('soundex')) {
            $soundexScore = (soundex($str1) === soundex($str2)) ? 0.6 : 0;
        }
        
        // Combined score với weights
        $finalScore = ($levenshteinScore * 0.4) + 
                     ($substringScore * 0.3) + 
                     ($wordScore * 0.2) + 
                     ($soundexScore * 0.1);
        
        return min(1.0, $finalScore);
    }
    
    /**
     * Explain tại sao suggestion này được đưa ra
     */
    private function explainSuggestion($query, $suggestion, $score) {
        if ($score > 0.9) return 'Khớp hoàn toàn';
        if ($score > 0.8) return 'Rất giống';
        if ($score > 0.7) return 'Có thể bạn có ý muốn nói';
        if ($score > 0.6) return 'Gần giống';
        if ($score > 0.5) return 'Có liên quan';
        return 'Có thể liên quan';
    }
    
    /**
     * Smart auto-complete cho search box
     */
    public function autoComplete($partial, $limit = 8) {
        if (strlen(trim($partial)) < 2) return [];
        
        $completions = [];
        $partial_lower = mb_strtolower(trim($partial), 'UTF-8');
        
        // Search in titles
        foreach ($this->cache['books'] as $book) {
            if (strpos($book['title_lower'], $partial_lower) === 0) {
                $completions[] = [
                    'type' => 'title',
                    'text' => $book['title'],
                    'description' => "Sách của {$book['author']}",
                    'priority' => 10,
                    'book_id' => $book['id']
                ];
            } elseif (strpos($book['title_lower'], $partial_lower) !== false) {
                $completions[] = [
                    'type' => 'title',
                    'text' => $book['title'],
                    'description' => "Sách của {$book['author']}",
                    'priority' => 8,
                    'book_id' => $book['id']
                ];
            }
        }
        
        // Search in authors
        foreach ($this->cache['authors'] as $author) {
            if (strpos($author, $partial_lower) === 0) {
                $books = array_filter($this->cache['books'], function($book) use ($author) {
                    return strpos($book['author_lower'], $author) !== false;
                });
                
                $completions[] = [
                    'type' => 'author',
                    'text' => $author,
                    'description' => count($books) . " sách",
                    'priority' => 9
                ];
            } elseif (strpos($author, $partial_lower) !== false) {
                $books = array_filter($this->cache['books'], function($book) use ($author) {
                    return strpos($book['author_lower'], $author) !== false;
                });
                
                $completions[] = [
                    'type' => 'author',
                    'text' => $author,
                    'description' => count($books) . " sách",
                    'priority' => 7
                ];
            }
        }
        
        // Sort by priority
        usort($completions, function($a, $b) {
            return $b['priority'] <=> $a['priority'];
        });
        
        return array_slice($completions, 0, $limit);
    }
    
    /**
     * Handle typo correction trong AI queries
     */
    public function handleTypoInQuery($userQuery) {
        $corrections = [];
        $words = explode(' ', $userQuery);
        $correctedWords = [];
        $hasCorrection = false;
        
        foreach ($words as $word) {
            $word = trim($word);
            if (strlen($word) < 3) {
                $correctedWords[] = $word;
                continue;
            }
            
            // Check if word might be a typo of book title or author
            $suggestions = $this->suggestCorrections($word);
            
            if (!empty($suggestions) && $suggestions[0]['score'] > 0.7) {
                $best = $suggestions[0];
                $correctedWords[] = $best['suggested'];
                $corrections[] = [
                    'original' => $word,
                    'corrected' => $best['suggested'],
                    'type' => $best['type'],
                    'confidence' => $best['score']
                ];
                $hasCorrection = true;
            } else {
                $correctedWords[] = $word;
            }
        }
        
        if ($hasCorrection) {
            return [
                'has_corrections' => true,
                'original_query' => $userQuery,
                'corrected_query' => implode(' ', $correctedWords),
                'corrections' => $corrections,
                'suggestion_message' => $this->generateCorrectionMessage($corrections)
            ];
        }
        
        return ['has_corrections' => false];
    }
    
    /**
     * Generate friendly correction message
     */
    private function generateCorrectionMessage($corrections) {
        if (count($corrections) == 1) {
            $corr = $corrections[0];
            return "Bạn có ý nói \"{$corr['corrected']}\" không?";
        } else {
            $items = array_map(function($c) {
                return "\"{$c['corrected']}\"";
            }, $corrections);
            return "Có phải bạn muốn nói " . implode(', ', $items) . " không?";
        }
    }
    
    /**
     * Get related search suggestions
     */
    public function getRelatedSuggestions($bookId) {
        try {
            $sql = "SELECT b2.id, b2.title, b2.author,
                           COUNT(*) as common_readers
                    FROM books b1
                    JOIN user_library ul1 ON b1.id = ul1.book_id
                    JOIN user_library ul2 ON ul1.user_id = ul2.user_id 
                    JOIN books b2 ON ul2.book_id = b2.id
                    WHERE b1.id = ? AND b2.id != ?
                    GROUP BY b2.id, b2.title, b2.author
                    ORDER BY common_readers DESC, b2.title
                    LIMIT 5";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$bookId, $bookId]);
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
            
        } catch (Exception $e) {
            error_log("Related suggestions error: " . $e->getMessage());
            return [];
        }
    }
}
?>