<?php
/**
 * Enhanced Book Search API with Fuzzy Search and Entity Recognition
 * Implements flexible database querying as per WebDocSach AI specifications
 */

header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Input parameters with enhanced validation
    $searchParams = [
        'title' => $_GET['title'] ?? '',
        'author' => $_GET['author'] ?? '',
        'category' => $_GET['category'] ?? '',
        'query' => $_GET['q'] ?? $_GET['query'] ?? '',
        'exact' => filter_var($_GET['exact'] ?? false, FILTER_VALIDATE_BOOLEAN),
        'fuzzy' => filter_var($_GET['fuzzy'] ?? true, FILTER_VALIDATE_BOOLEAN),
        'limit' => min(50, max(1, (int)($_GET["limit"] ?? 10))),
        'page' => max(1, (int)($_GET["page"] ?? 1)),
        'similarity_threshold' => min(1, max(0, (float)($_GET["similarity_threshold"] ?? 0.6)))
    ];
    
    $offset = ($searchParams['page'] - 1) * $searchParams['limit'];
    
    // Audit log entry for search
    $auditLog = [
        'timestamp' => date('Y-m-d H:i:s'),
        'search_type' => 'book_search',
        'parameters' => $searchParams,
        'user_ip' => $_SERVER['REMOTE_ADDR'] ?? 'unknown'
    ];
    
    $searchResults = [];
    $totalResults = 0;
    $searchStrategy = 'unknown';
    
    // SEARCH STRATEGY 1: Exact Match (highest priority)
    if (!empty($searchParams['title']) && $searchParams['exact']) {
        $sql = "SELECT *, 
                       'exact_title' as match_type,
                       1.0 as confidence_score
                FROM books 
                WHERE LOWER(title) = LOWER(?) 
                LIMIT {$searchParams['limit']} OFFSET $offset";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$searchParams['title']]);
        $searchResults = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $searchStrategy = 'exact_title_match';
        
        // Count total for pagination
        $countSql = "SELECT COUNT(*) FROM books WHERE LOWER(title) = LOWER(?)";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute([$searchParams['title']]);
        $totalResults = $countStmt->fetchColumn();
    }
    
    // SEARCH STRATEGY 2: Fuzzy Search (LIKE queries) - if no exact match or fuzzy requested
    if ((empty($searchResults) || $searchParams['fuzzy']) && !empty($searchParams['title'])) {
        $searchTerm = "%{$searchParams['title']}%";
        
        // Multi-level fuzzy search with confidence scoring
        $sql = "SELECT *, 
                       CASE 
                           WHEN LOWER(title) LIKE LOWER(?) THEN 'title_contains'
                           WHEN LOWER(title) LIKE LOWER(CONCAT('%', ?, '%')) THEN 'title_partial'
                           WHEN LOWER(author) LIKE LOWER(CONCAT('%', ?, '%')) THEN 'author_contains'
                           ELSE 'general_match'
                       END as match_type,
                       CASE 
                           WHEN LOWER(title) LIKE LOWER(?) THEN 0.9
                           WHEN LOWER(title) LIKE LOWER(CONCAT('%', ?, '%')) THEN 0.7
                           WHEN LOWER(author) LIKE LOWER(CONCAT('%', ?, '%')) THEN 0.6
                           ELSE 0.4
                       END as confidence_score
                FROM books 
                WHERE LOWER(title) LIKE LOWER(?) 
                   OR LOWER(author) LIKE LOWER(?) 
                   OR LOWER(description) LIKE LOWER(?)
                ORDER BY confidence_score DESC, created_at DESC
                LIMIT {$searchParams['limit']} OFFSET $offset";
        
        $fuzzyTerm = $searchParams['title'];
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $searchTerm, $fuzzyTerm, $fuzzyTerm, // for CASE conditions
            $searchTerm, $fuzzyTerm, $fuzzyTerm, // for CASE confidence
            $searchTerm, $searchTerm, $searchTerm // for WHERE conditions
        ]);
        
        $fuzzyResults = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Merge with exact results if we had any
        if (!empty($searchResults)) {
            $searchResults = array_merge($searchResults, $fuzzyResults);
        } else {
            $searchResults = $fuzzyResults;
        }
        
        $searchStrategy = empty($searchResults) ? 'fuzzy_title_match' : 'exact_and_fuzzy';
        
        // Count total for pagination
        $countSql = "SELECT COUNT(*) FROM books 
                     WHERE LOWER(title) LIKE LOWER(?) 
                        OR LOWER(author) LIKE LOWER(?) 
                        OR LOWER(description) LIKE LOWER(?)";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute([$searchTerm, $searchTerm, $searchTerm]);
        $totalResults += $countStmt->fetchColumn();
    }
    
    // SEARCH STRATEGY 3: Author Search
    if (!empty($searchParams['author'])) {
        $authorTerm = "%{$searchParams['author']}%";
        
        $sql = "SELECT *, 
                       'author_match' as match_type,
                       0.8 as confidence_score
                FROM books 
                WHERE LOWER(author) LIKE LOWER(?)
                ORDER BY created_at DESC
                LIMIT {$searchParams['limit']} OFFSET $offset";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$authorTerm]);
        $authorResults = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $searchResults = array_merge($searchResults, $authorResults);
        $searchStrategy = 'author_search';
    }
    
    // SEARCH STRATEGY 4: Category Search
    if (!empty($searchParams['category'])) {
        $categoryTerm = "%{$searchParams['category']}%";
        
        $sql = "SELECT *, 
                       'category_match' as match_type,
                       0.7 as confidence_score
                FROM books 
                WHERE LOWER(categories) LIKE LOWER(?)
                ORDER BY created_at DESC
                LIMIT {$searchParams['limit']} OFFSET $offset";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$categoryTerm]);
        $categoryResults = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $searchResults = array_merge($searchResults, $categoryResults);
        $searchStrategy = 'category_search';
    }
    
    // SEARCH STRATEGY 5: General Query Search (fallback)
    if (!empty($searchParams['query']) && empty($searchResults)) {
        $queryTerm = "%{$searchParams['query']}%";
        
        $sql = "SELECT *, 
                       'general_query' as match_type,
                       CASE 
                           WHEN LOWER(title) LIKE LOWER(?) THEN 0.8
                           WHEN LOWER(author) LIKE LOWER(?) THEN 0.7
                           WHEN LOWER(description) LIKE LOWER(?) THEN 0.5
                           ELSE 0.3
                       END as confidence_score
                FROM books 
                WHERE LOWER(title) LIKE LOWER(?) 
                   OR LOWER(author) LIKE LOWER(?) 
                   OR LOWER(description) LIKE LOWER(?) 
                   OR LOWER(categories) LIKE LOWER(?)
                ORDER BY confidence_score DESC, created_at DESC
                LIMIT {$searchParams['limit']} OFFSET $offset";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $queryTerm, $queryTerm, $queryTerm, // for CASE conditions
            $queryTerm, $queryTerm, $queryTerm, $queryTerm // for WHERE conditions
        ]);
        $searchResults = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $searchStrategy = 'general_query_search';
        
        // Count total
        $countSql = "SELECT COUNT(*) FROM books 
                     WHERE LOWER(title) LIKE LOWER(?) 
                        OR LOWER(author) LIKE LOWER(?) 
                        OR LOWER(description) LIKE LOWER(?) 
                        OR LOWER(categories) LIKE LOWER(?)";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute([$queryTerm, $queryTerm, $queryTerm, $queryTerm]);
        $totalResults = $countStmt->fetchColumn();
    }
    
    // Filter by confidence threshold
    $filteredResults = array_filter($searchResults, function($book) use ($searchParams) {
        return ($book['confidence_score'] ?? 0) >= $searchParams['similarity_threshold'];
    });
    
    // Remove duplicates based on book ID
    $uniqueResults = [];
    $seenIds = [];
    foreach ($filteredResults as $book) {
        if (!in_array($book['id'], $seenIds)) {
            $uniqueResults[] = $book;
            $seenIds[] = $book['id'];
        }
    }
    
    // Limit results after deduplication
    $finalResults = array_slice($uniqueResults, 0, $searchParams['limit']);
    
    // Generate suggestions if no results found
    $suggestions = [];
    if (empty($finalResults)) {
        // Suggest popular books or related categories
        $suggestionSql = "SELECT title, author, categories FROM books 
                         ORDER BY created_at DESC 
                         LIMIT 5";
        $suggestionStmt = $pdo->prepare($suggestionSql);
        $suggestionStmt->execute();
        $suggestions = $suggestionStmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Prepare response with comprehensive metadata
    $response = [
        "success" => true,
        "data" => [
            "books" => $finalResults,
            "total_results" => count($finalResults),
            "total_available" => $totalResults,
            "page" => $searchParams['page'],
            "limit" => $searchParams['limit'],
            "has_more" => $totalResults > ($offset + count($finalResults))
        ],
        "search_metadata" => [
            "search_strategy" => $searchStrategy,
            "parameters_used" => $searchParams,
            "confidence_threshold" => $searchParams['similarity_threshold'],
            "execution_time" => microtime(true) - $_SERVER["REQUEST_TIME_FLOAT"],
            "suggestions" => $suggestions
        ],
        "fallback_info" => [
            "no_results" => empty($finalResults),
            "suggestion_message" => empty($finalResults) ? 
                "Không tìm thấy sách phù hợp. Hãy thử kiểm tra lại tên sách hoặc cung cấp thêm thông tin về tác giả, thể loại." : null,
            "available_actions" => [
                "try_different_spelling",
                "search_by_author", 
                "browse_categories",
                "contact_support"
            ]
        ]
    ];
    
    // Enhanced audit logging
    $auditLog['results'] = [
        'found_count' => count($finalResults),
        'search_strategy' => $searchStrategy,
        'execution_time' => $response['search_metadata']['execution_time']
    ];
    
    // Log search for analytics (in production, save to database)
    if (defined('ENABLE_SEARCH_LOGGING') && ENABLE_SEARCH_LOGGING) {
        error_log("BOOK_SEARCH_LOG: " . json_encode($auditLog));
    }
    
    echo json_encode($response);
    
} catch (PDOException $e) {
    // Database connection error handling
    $errorResponse = [
        "success" => false,
        "error_type" => "database_error",
        "message" => "Hệ thống đang gặp sự cố khi truy xuất dữ liệu. Vui lòng thử lại sau.",
        "technical_info" => [
            "error_code" => $e->getCode(),
            "timestamp" => date('Y-m-d H:i:s'),
            "request_id" => uniqid()
        ],
        "fallback_actions" => [
            "retry_after_delay",
            "try_simpler_search",
            "contact_support"
        ]
    ];
    
    // Log technical error separately (never expose to user)
    error_log("DATABASE_ERROR: " . $e->getMessage() . " | File: " . __FILE__ . " | Line: " . __LINE__);
    
    http_response_code(500);
    echo json_encode($errorResponse);
    
} catch (Exception $e) {
    // General error handling
    $errorResponse = [
        "success" => false,
        "error_type" => "system_error", 
        "message" => "Hệ thống đang gặp sự cố khi xử lý yêu cầu. Vui lòng thử lại sau.",
        "technical_info" => [
            "timestamp" => date('Y-m-d H:i:s'),
            "request_id" => uniqid()
        ]
    ];
    
    // Log technical error
    error_log("SYSTEM_ERROR: " . $e->getMessage() . " | File: " . __FILE__ . " | Line: " . __LINE__);
    
    http_response_code(500);
    echo json_encode($errorResponse);
}
?>