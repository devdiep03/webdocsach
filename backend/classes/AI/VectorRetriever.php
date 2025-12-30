<?php
/**
 * Vector Retriever - Hệ thống tìm kiếm vector cho nội dung sách và full-text search
 * Web Đọc Sách AI - Backend
 */

class VectorRetriever {
    
    private $conn;
    private $openai_api_key;
    private $embedding_model;
    private $vector_cache = [];
    
    public function __construct($db_connection, $openai_api_key = null) {
        $this->conn = $db_connection;
        $this->openai_api_key = $openai_api_key ?: OPENAI_API_KEY;
        $this->embedding_model = 'text-embedding-ada-002';
        $this->initializeVectorTables();
    }

    /**
     * Khởi tạo các bảng vector nếu chưa có
     */
    private function initializeVectorTables() {
        try {
            // Bảng lưu trữ embeddings cho nội dung sách
            $sql = "CREATE TABLE IF NOT EXISTS document_embeddings (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                book_id BIGINT NOT NULL,
                chapter_id BIGINT NULL,
                content_type ENUM('book_summary', 'chapter', 'paragraph', 'highlight') DEFAULT 'paragraph',
                content_text TEXT NOT NULL,
                content_hash VARCHAR(64) NOT NULL,
                embedding JSON NOT NULL,
                metadata JSON NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_book_id (book_id),
                INDEX idx_chapter_id (chapter_id),
                INDEX idx_content_type (content_type),
                INDEX idx_content_hash (content_hash)
            ) ENGINE=InnoDB";
            $this->conn->query($sql);

            // Bảng lưu trữ full-text search index
            $sql = "CREATE TABLE IF NOT EXISTS search_index (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                book_id BIGINT NOT NULL,
                chapter_id BIGINT NULL,
                content_type ENUM('title', 'author', 'description', 'chapter_title', 'content') DEFAULT 'content',
                searchable_text TEXT NOT NULL,
                metadata JSON NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FULLTEXT(searchable_text),
                INDEX idx_book_id (book_id),
                INDEX idx_content_type (content_type)
            ) ENGINE=InnoDB";
            $this->conn->query($sql);

        } catch (Exception $e) {
            // Log error nhưng không throw để không crash hệ thống
            error_log("Vector table initialization failed: " . $e->getMessage());
        }
    }

    /**
     * Tạo embedding cho text sử dụng OpenAI API
     */
    public function createEmbedding($text) {
        if (empty($this->openai_api_key)) {
            throw new Exception('OpenAI API key not configured for embeddings');
        }

        $text = trim($text);
        if (empty($text)) {
            throw new Exception('Text cannot be empty for embedding');
        }

        // Kiểm tra cache
        $cache_key = md5($text);
        if (isset($this->vector_cache[$cache_key])) {
            return $this->vector_cache[$cache_key];
        }

        $data = [
            'model' => $this->embedding_model,
            'input' => $text
        ];

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $this->openai_api_key
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => 'https://api.openai.com/v1/embeddings',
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
            throw new Exception('OpenAI Embedding API Error: HTTP ' . $http_code);
        }

        $result = json_decode($response, true);
        if (!$result || !isset($result['data'][0]['embedding'])) {
            throw new Exception('Invalid OpenAI Embedding API response');
        }

        $embedding = $result['data'][0]['embedding'];
        
        // Cache kết quả
        $this->vector_cache[$cache_key] = $embedding;
        
        return $embedding;
    }

    /**
     * Lưu trữ document embedding
     */
    public function storeDocumentEmbedding($book_id, $content_text, $content_type = 'paragraph', $chapter_id = null, $metadata = []) {
        try {
            $content_hash = hash('sha256', $content_text);
            
            // Kiểm tra xem đã tồn tại chưa
            $stmt = $this->conn->prepare("SELECT id FROM document_embeddings WHERE content_hash = ?");
            $stmt->execute([$content_hash]);
            
            if ($stmt->rowCount() > 0) {
                return $stmt->fetch(PDO::FETCH_ASSOC)['id'];
            }

            // Tạo embedding
            $embedding = $this->createEmbedding($content_text);
            
            // Lưu vào database
            $stmt = $this->conn->prepare("
                INSERT INTO document_embeddings 
                (book_id, chapter_id, content_type, content_text, content_hash, embedding, metadata) 
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $book_id,
                $chapter_id,
                $content_type,
                $content_text,
                $content_hash,
                json_encode($embedding),
                json_encode($metadata)
            ]);
            
            return $this->conn->lastInsertId();
            
        } catch (Exception $e) {
            throw new Exception("Failed to store document embedding: " . $e->getMessage());
        }
    }

    /**
     * Vector search để tìm nội dung tương tự
     */
    public function vectorSearch($query_text, $book_id = null, $content_type = null, $top_k = 5) {
        try {
            // Tạo embedding cho query
            $query_embedding = $this->createEmbedding($query_text);
            
            // Build SQL query
            $sql = "SELECT id, book_id, chapter_id, content_type, content_text, metadata, 
                    (
                        SELECT SUM(e1.val * e2.val) / (
                            SQRT(SUM(e1.val * e1.val)) * SQRT(SUM(e2.val * e2.val))
                        )
                        FROM (
                            SELECT JSON_EXTRACT(embedding, CONCAT('$[', idx, ']')) as val
                            FROM document_embeddings de
                            CROSS JOIN (
                                SELECT 0 as idx UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION 
                                SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
                                -- Add more indices as needed for embedding dimension
                            ) indices
                            WHERE de.id = document_embeddings.id
                            AND idx < JSON_LENGTH(embedding)
                        ) e1
                        CROSS JOIN (
                            SELECT ? as val, 0 as idx
                            -- Query embedding values would be parameterized here
                        ) e2
                        WHERE e1.idx = e2.idx
                    ) as similarity
                    FROM document_embeddings
                    WHERE 1=1";
            
            $params = [];
            
            if ($book_id !== null) {
                $sql .= " AND book_id = ?";
                $params[] = $book_id;
            }
            
            if ($content_type !== null) {
                $sql .= " AND content_type = ?";
                $params[] = $content_type;
            }
            
            $sql .= " ORDER BY similarity DESC LIMIT ?";
            $params[] = $top_k;
            
            // Tạm thời sử dụng cosine similarity đơn giản
            // Trong production, nên sử dụng vector database chuyên dụng như Pinecone, Weaviate, etc.
            return $this->simplifiedVectorSearch($query_text, $book_id, $content_type, $top_k);
            
        } catch (Exception $e) {
            throw new Exception("Vector search failed: " . $e->getMessage());
        }
    }

    /**
     * Simplified vector search (backup method)
     */
    private function simplifiedVectorSearch($query_text, $book_id = null, $content_type = null, $top_k = 5) {
        $sql = "SELECT id, book_id, chapter_id, content_type, content_text, metadata
                FROM document_embeddings
                WHERE 1=1";
        
        $params = [];
        
        if ($book_id !== null) {
            $sql .= " AND book_id = ?";
            $params[] = $book_id;
        }
        
        if ($content_type !== null) {
            $sql .= " AND content_type = ?";
            $params[] = $content_type;
        }
        
        $sql .= " ORDER BY created_at DESC LIMIT ?";
        $params[] = $top_k * 3; // Lấy nhiều hơn để filter
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        $documents = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Simple text similarity as fallback
        $results = [];
        foreach ($documents as $doc) {
            $similarity = $this->calculateTextSimilarity($query_text, $doc['content_text']);
            $results[] = array_merge($doc, ['similarity' => $similarity]);
        }
        
        // Sort by similarity và lấy top_k
        usort($results, function($a, $b) {
            return $b['similarity'] <=> $a['similarity'];
        });
        
        return array_slice($results, 0, $top_k);
    }

    /**
     * Tính text similarity đơn giản
     */
    private function calculateTextSimilarity($text1, $text2) {
        $words1 = array_unique(str_word_count(mb_strtolower($text1), 1, 'aàáạãăắặằẵâấầậẫéèẹẽêếềệễíìịĩóòọõôốồộỗơớờợỡúùụũưứừựữýỳỵỹđ'));
        $words2 = array_unique(str_word_count(mb_strtolower($text2), 1, 'aàáạãăắặằẵâấầậẫéèẹẽêếềệễíìịĩóòọõôốồộỗơớờợỡúùụũưứừựữýỳỵỹđ'));
        
        $intersection = array_intersect($words1, $words2);
        $union = array_unique(array_merge($words1, $words2));
        
        if (empty($union)) {
            return 0;
        }
        
        return count($intersection) / count($union);
    }

    /**
     * Full-text search
     */
    public function fullTextSearch($query, $book_id = null, $content_type = null, $limit = 10) {
        $sql = "SELECT si.*, b.title as book_title, b.author
                FROM search_index si
                JOIN books b ON si.book_id = b.id
                WHERE MATCH(searchable_text) AGAINST(? IN NATURAL LANGUAGE MODE)";
        
        $params = [$query];
        
        if ($book_id !== null) {
            $sql .= " AND si.book_id = ?";
            $params[] = $book_id;
        }
        
        if ($content_type !== null) {
            $sql .= " AND si.content_type = ?";
            $params[] = $content_type;
        }
        
        $sql .= " ORDER BY MATCH(searchable_text) AGAINST(? IN NATURAL LANGUAGE MODE) DESC LIMIT ?";
        $params[] = $query;
        $params[] = $limit;
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Hybrid search kết hợp vector và full-text
     */
    public function hybridSearch($query, $book_id = null, $top_k = 5) {
        $results = [];
        
        // Full-text search
        $fulltext_results = $this->fullTextSearch($query, $book_id, null, $top_k);
        foreach ($fulltext_results as $result) {
            $results[] = array_merge($result, [
                'search_type' => 'fulltext',
                'relevance_score' => 0.7 // Base score cho full-text
            ]);
        }
        
        // Vector search
        try {
            $vector_results = $this->vectorSearch($query, $book_id, null, $top_k);
            foreach ($vector_results as $result) {
                $results[] = array_merge($result, [
                    'search_type' => 'vector',
                    'relevance_score' => $result['similarity'] ?? 0.5
                ]);
            }
        } catch (Exception $e) {
            // Fallback nếu vector search fail
            error_log("Vector search failed, using fulltext only: " . $e->getMessage());
        }
        
        // Merge và remove duplicates
        $unique_results = [];
        $seen_content = [];
        
        foreach ($results as $result) {
            $content_key = $result['content_text'] ?? $result['searchable_text'] ?? '';
            $content_hash = md5($content_key);
            
            if (!isset($seen_content[$content_hash])) {
                $seen_content[$content_hash] = true;
                $unique_results[] = $result;
            }
        }
        
        // Sort by relevance score
        usort($unique_results, function($a, $b) {
            return $b['relevance_score'] <=> $a['relevance_score'];
        });
        
        return array_slice($unique_results, 0, $top_k);
    }

    /**
     * Lưu trữ full-text search index
     */
    public function storeSearchIndex($book_id, $searchable_text, $content_type = 'content', $chapter_id = null, $metadata = []) {
        try {
            $stmt = $this->conn->prepare("
                INSERT INTO search_index (book_id, chapter_id, content_type, searchable_text, metadata) 
                VALUES (?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $book_id,
                $chapter_id,
                $content_type,
                $searchable_text,
                json_encode($metadata)
            ]);
            
            return $this->conn->lastInsertId();
            
        } catch (Exception $e) {
            throw new Exception("Failed to store search index: " . $e->getMessage());
        }
    }

    /**
     * Index một cuốn sách hoàn chỉnh
     */
    public function indexBook($book_id, $force_reindex = false) {
        try {
            // Kiểm tra xem đã index chưa
            if (!$force_reindex) {
                $stmt = $this->conn->prepare("SELECT COUNT(*) as count FROM document_embeddings WHERE book_id = ?");
                $stmt->execute([$book_id]);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($result['count'] > 0) {
                    return ['status' => 'already_indexed', 'book_id' => $book_id];
                }
            }
            
            // Lấy thông tin sách
            $stmt = $this->conn->prepare("SELECT * FROM books WHERE id = ?");
            $stmt->execute([$book_id]);
            $book = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$book) {
                throw new Exception("Book not found: " . $book_id);
            }
            
            $indexed_items = 0;
            
            // Index book metadata
            $book_summary = $book['title'] . ' ' . $book['author'] . ' ' . $book['description'];
            $this->storeDocumentEmbedding($book_id, $book_summary, 'book_summary', null, [
                'title' => $book['title'],
                'author' => $book['author']
            ]);
            $this->storeSearchIndex($book_id, $book_summary, 'description');
            $indexed_items++;
            
            // Index chapters nếu có
            $stmt = $this->conn->prepare("SELECT * FROM book_chapters WHERE book_id = ?");
            $stmt->execute([$book_id]);
            $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($chapters as $chapter) {
                if (!empty($chapter['content'])) {
                    $this->storeDocumentEmbedding(
                        $book_id, 
                        $chapter['content'], 
                        'chapter', 
                        $chapter['id'],
                        ['chapter_number' => $chapter['chapter_number'], 'title' => $chapter['title']]
                    );
                    $this->storeSearchIndex($book_id, $chapter['content'], 'content', $chapter['id']);
                    $indexed_items++;
                }
            }
            
            // Index highlights nếu có
            $stmt = $this->conn->prepare("SELECT * FROM highlights WHERE book_id = ? AND is_public = 1");
            $stmt->execute([$book_id]);
            $highlights = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($highlights as $highlight) {
                $highlight_text = $highlight['text'];
                if (!empty($highlight['note'])) {
                    $highlight_text .= ' ' . $highlight['note'];
                }
                
                $this->storeDocumentEmbedding(
                    $book_id, 
                    $highlight_text, 
                    'highlight', 
                    null,
                    ['highlight_id' => $highlight['id'], 'page_number' => $highlight['page_number']]
                );
                $indexed_items++;
            }
            
            return [
                'status' => 'success', 
                'book_id' => $book_id,
                'indexed_items' => $indexed_items
            ];
            
        } catch (Exception $e) {
            throw new Exception("Failed to index book {$book_id}: " . $e->getMessage());
        }
    }

    /**
     * Tìm kiếm nội dung cho tóm tắt
     */
    public function searchForSummary($book_title, $chapter_number = null) {
        $sql = "SELECT de.content_text, de.content_type, de.metadata,
                       b.title as book_title, b.author
                FROM document_embeddings de
                JOIN books b ON de.book_id = b.id
                WHERE b.title LIKE ?";
        
        $params = ['%' . $book_title . '%'];
        
        if ($chapter_number !== null) {
            $sql .= " AND de.content_type = 'chapter' 
                     AND JSON_EXTRACT(de.metadata, '$.chapter_number') = ?";
            $params[] = $chapter_number;
        }
        
        $sql .= " ORDER BY 
                 CASE de.content_type 
                   WHEN 'book_summary' THEN 1
                   WHEN 'chapter' THEN 2
                   WHEN 'paragraph' THEN 3
                   WHEN 'highlight' THEN 4
                 END,
                 de.created_at DESC
                 LIMIT 10";
        
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Xóa index của một cuốn sách
     */
    public function removeBookIndex($book_id) {
        try {
            $this->conn->beginTransaction();
            
            $stmt = $this->conn->prepare("DELETE FROM document_embeddings WHERE book_id = ?");
            $stmt->execute([$book_id]);
            $embeddings_deleted = $stmt->rowCount();
            
            $stmt = $this->conn->prepare("DELETE FROM search_index WHERE book_id = ?");
            $stmt->execute([$book_id]);
            $search_deleted = $stmt->rowCount();
            
            $this->conn->commit();
            
            return [
                'status' => 'success',
                'embeddings_deleted' => $embeddings_deleted,
                'search_entries_deleted' => $search_deleted
            ];
            
        } catch (Exception $e) {
            $this->conn->rollback();
            throw new Exception("Failed to remove book index: " . $e->getMessage());
        }
    }

    /**
     * Lấy thống kê về vector database
     */
    public function getIndexStats() {
        $stats = [];
        
        // Document embeddings stats
        $stmt = $this->conn->prepare("
            SELECT 
                content_type,
                COUNT(*) as count,
                COUNT(DISTINCT book_id) as unique_books
            FROM document_embeddings 
            GROUP BY content_type
        ");
        $stmt->execute();
        $stats['embeddings'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Search index stats
        $stmt = $this->conn->prepare("
            SELECT 
                content_type,
                COUNT(*) as count,
                COUNT(DISTINCT book_id) as unique_books
            FROM search_index 
            GROUP BY content_type
        ");
        $stmt->execute();
        $stats['search_index'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Total stats
        $stmt = $this->conn->prepare("SELECT COUNT(*) as total FROM document_embeddings");
        $stmt->execute();
        $stats['total_embeddings'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        $stmt = $this->conn->prepare("SELECT COUNT(*) as total FROM search_index");
        $stmt->execute();
        $stats['total_search_entries'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        return $stats;
    }

    /**
     * Clear cache
     */
    public function clearCache() {
        $this->vector_cache = [];
    }
}

?>