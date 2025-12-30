<?php
// Set UTF-8 encoding immediately
header('Content-Type: application/json; charset=utf-8');
mb_internal_encoding('UTF-8');

// Simple highlight save API
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: *');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        echo json_encode(['status' => 'API is working', 'time' => date('Y-m-d H:i:s')]);
        exit;
    }
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        echo json_encode(['success' => false, 'error' => 'Only POST allowed']);
        exit;
    }
    
    // Get input
    $json = file_get_contents('php://input');
    $data = json_decode($json, true);
    
    // Ensure UTF-8 encoding for all text fields
    if (isset($data['selected_text'])) {
        $data['selected_text'] = mb_convert_encoding($data['selected_text'], 'UTF-8', 'UTF-8');
    }
    if (isset($data['note_content'])) {
        $data['note_content'] = mb_convert_encoding($data['note_content'], 'UTF-8', 'UTF-8');
    }
    
    // Log for debugging  
    file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Input: " . $json . "\n", FILE_APPEND);
    
    if (!$data) {
        echo json_encode(['success' => false, 'error' => 'Invalid JSON', 'received' => $json]);
        exit;
    }
    
    // Validate required fields
    if (empty($data['user_id']) || empty($data['book_id'])) {
        echo json_encode(['success' => false, 'error' => 'Missing user_id or book_id']);
        exit;
    }
    
    // Connect to database
    $host = 'localhost';
    $dbname = 'webdocsach';
    $username = 'root';
    $password = '';
    
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Prepare data
    $user_id = intval($data['user_id']);
    $book_id = intval($data['book_id']);
    $selected_text = $data['selected_text'] ?? 'Default text';
    // Allow null for note-only highlights (no color)
    // Check if highlight_color exists and is not null
    if (isset($data['highlight_color']) && $data['highlight_color'] !== null) {
        $highlight_color = $data['highlight_color'];
    } else {
        $highlight_color = null; // Note-only, no highlight
    }
    $position_start = intval($data['position_start'] ?? 0);
    $position_end = intval($data['position_end'] ?? 0);
    $note_content = $data['note_content'] ?? '';
    $page_number = intval($data['page_number'] ?? 1);
    
    // Validate chapter_id - only set if provided and valid
    $chapter_id = null;
    if (!empty($data['chapter_id'])) {
        $chapter_id = intval($data['chapter_id']);
        // Verify chapter exists in book_chapters
        $check_stmt = $pdo->prepare("SELECT id FROM book_chapters WHERE id = ? AND book_id = ?");
        $check_stmt->execute([$chapter_id, $book_id]);
        if (!$check_stmt->fetch()) {
            $chapter_id = null; // Chapter doesn't exist, set to NULL
        }
    }
    
    // Validate
    if (empty($selected_text) || $selected_text === 'Default text') {
        file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Warning: Empty selected_text\n", FILE_APPEND);
    }
    if ($position_end <= $position_start) {
        file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Warning: Invalid positions\n", FILE_APPEND);
    }
    
    file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Prepared: user=$user_id, book=$book_id, chapter=$chapter_id, page=$page_number, text_len=" . strlen($selected_text) . ", color=$highlight_color, pos=$position_start-$position_end\n", FILE_APPEND);
    
    // Insert highlight (without chapter_id)
    $sql = "INSERT INTO highlights (user_id, book_id, highlighted_text, color_code, position_start, position_end, note, page_number) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = $pdo->prepare($sql);
    $result = $stmt->execute([
        $user_id,
        $book_id,
        $selected_text,
        $highlight_color,
        $position_start,
        $position_end,
        $note_content,
        $page_number
    ]);
    
    if ($result) {
        $id = $pdo->lastInsertId();
        file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Success: highlight_id=$id\n", FILE_APPEND);
        echo json_encode([
            'success' => true,
            'message' => 'Highlight saved successfully!',
            'highlight_id' => $id
        ]);
    } else {
        file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Execute failed\n", FILE_APPEND);
        echo json_encode(['success' => false, 'error' => 'Failed to execute query']);
    }
    
} catch (Exception $e) {
    file_put_contents('highlight_debug.log', date('Y-m-d H:i:s') . " - Error: " . $e->getMessage() . "\n", FILE_APPEND);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>