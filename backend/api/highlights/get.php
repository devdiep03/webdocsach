<?php
// Force UTF-8 encoding for Vietnamese text
ini_set('default_charset', 'utf-8');
mb_internal_encoding('UTF-8');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    // Debug logging
    error_log("=== GET HIGHLIGHTS API CALLED ===");
    error_log("Get highlights - GET params: " . json_encode($_GET));
    error_log("Get highlights - Request method: " . $_SERVER['REQUEST_METHOD']);
    error_log("Get highlights - Request URI: " . $_SERVER['REQUEST_URI']);
    
    if (!isset($_GET['user_id']) || !isset($_GET['book_id'])) {
        error_log("Get highlights - Missing required params");
        throw new Exception('user_id and book_id are required');
    }

    $user_id = intval($_GET['user_id']);
    $book_id = intval($_GET['book_id']);
    $chapter_id = isset($_GET['chapter_id']) ? intval($_GET['chapter_id']) : null;

    error_log("Get highlights - Parsed params: user_id=$user_id, book_id=$book_id, chapter_id=$chapter_id");

    $database = new Database();
    $db = $database->getConnection();

    // Build query based on filters - simplified without chapter_id
    $where_clause = "WHERE h.user_id = ? AND h.book_id = ?";
    $params = [$user_id, $book_id];

    // Get highlights (note is part of highlights table)
    $stmt = $db->prepare("
        SELECT 
            h.id,
            h.user_id,
            h.book_id,
            h.highlighted_text as selected_text,
            h.color_code as highlight_color,
            h.position_start,
            h.page_number,
            h.note,
            h.created_at
        FROM highlights h
        $where_clause
        ORDER BY h.position_start ASC, h.created_at ASC
    ");
    
    $stmt->execute($params);
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

    error_log("Get highlights - Query executed, found " . count($results) . " rows");
    error_log("Get highlights - First few results: " . json_encode(array_slice($results, 0, 2)));

    // Process results (note is part of highlights table)
    $highlights = [];
    foreach ($results as $row) {
        $highlights[] = [
            'id' => $row['id'],
            'user_id' => $row['user_id'],
            'book_id' => $row['book_id'],
            'selected_text' => $row['selected_text'],
            'highlight_color' => $row['highlight_color'],
            'position_start' => $row['position_start'],
            'page_number' => $row['page_number'],
            'note' => $row['note'],
            'created_at' => $row['created_at']
        ];
    }

    echo json_encode([
        'success' => true,
        'highlights' => $highlights,
        'total' => count($highlights)
    ], JSON_UNESCAPED_UNICODE);
    
    error_log("Get highlights - Returning " . count($highlights) . " highlights");

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>