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
    if (!isset($input['highlight_id'])) {
        throw new Exception('highlight_id is required');
    }

    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    $highlight_id = $input['highlight_id'];
    $note_content = $input['note'] ?? '';

    // Check if highlight exists
    $stmt = $pdo->prepare("SELECT id FROM highlights WHERE id = ?");
    $stmt->execute([$highlight_id]);
    if (!$stmt->fetch()) {
        throw new Exception('Highlight not found');
    }

    // Update note directly in highlights table
    $stmt = $pdo->prepare("UPDATE highlights SET note = ? WHERE id = ?");
    $result = $stmt->execute([$note_content, $highlight_id]);

    if (!$result) {
        throw new Exception('Failed to update note');
    }

    echo json_encode([
        'success' => true,
        'message' => 'Note updated successfully'
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>