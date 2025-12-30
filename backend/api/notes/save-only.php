<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only POST method allowed');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }

    // Validate required fields
    $required = ['user_id', 'book_id', 'selected_text', 'note_content'];
    foreach ($required as $field) {
        if (!isset($input[$field]) || empty($input[$field])) {
            throw new Exception("Field '$field' is required");
        }
    }

    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // First create a "note-only" highlight (invisible, just for storing note)
    $stmt = $pdo->prepare("
        INSERT INTO user_highlights 
        (user_id, book_id, chapter_id, selected_text, highlight_color, position_start, position_end, page_number) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $result = $stmt->execute([
        $input['user_id'],
        $input['book_id'],
        $input['chapter_id'] ?? null,
        $input['selected_text'],
        'transparent', // Special color for note-only highlights
        $input['position_start'] ?? 0,
        $input['position_end'] ?? strlen($input['selected_text']),
        $input['page_number'] ?? (isset($input['chapter_id']) ? $input['chapter_id'] : 1)
    ]);

    if (!$result) {
        throw new Exception('Failed to create note container');
    }

    $highlight_id = $pdo->lastInsertId();

    // Then create the note
    $stmt = $pdo->prepare("
        INSERT INTO user_notes (highlight_id, note_content, is_private) 
        VALUES (?, ?, ?)
    ");
    
    $result = $stmt->execute([
        $highlight_id,
        $input['note_content'],
        $input['is_private'] ?? 1
    ]);

    if (!$result) {
        throw new Exception('Failed to save note');
    }

    $note_id = $pdo->lastInsertId();

    echo json_encode([
        'success' => true,
        'message' => 'Note saved successfully',
        'note_id' => $note_id,
        'highlight_id' => $highlight_id
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>