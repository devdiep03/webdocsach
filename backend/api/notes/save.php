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
    if (!isset($input['highlight_id']) || !isset($input['note_content'])) {
        throw new Exception('highlight_id and note_content are required');
    }

    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // Check if note already exists for this highlight
    $stmt = $pdo->prepare("SELECT id FROM user_notes WHERE highlight_id = ?");
    $stmt->execute([$input['highlight_id']]);
    $existing_note = $stmt->fetch();

    if ($existing_note) {
        // Update existing note
        $stmt = $pdo->prepare("
            UPDATE user_notes 
            SET note_content = ?, is_private = ?, updated_at = CURRENT_TIMESTAMP 
            WHERE highlight_id = ?
        ");
        
        $result = $stmt->execute([
            $input['note_content'],
            $input['is_private'] ?? 1,
            $input['highlight_id']
        ]);
        
        $note_id = $existing_note['id'];
        $action = 'updated';
    } else {
        // Create new note
        $stmt = $pdo->prepare("
            INSERT INTO user_notes (highlight_id, note_content, is_private) 
            VALUES (?, ?, ?)
        ");
        
        $result = $stmt->execute([
            $input['highlight_id'],
            $input['note_content'],
            $input['is_private'] ?? 1
        ]);
        
        $note_id = $pdo->lastInsertId();
        $action = 'created';
    }

    if (!$result) {
        throw new Exception('Failed to save note');
    }

    echo json_encode([
        'success' => true,
        'note_id' => $note_id,
        'action' => $action,
        'message' => "Note $action successfully"
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>