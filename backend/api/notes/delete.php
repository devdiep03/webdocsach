<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        throw new Exception('Only DELETE method allowed');
    }

    $note_id = $_GET['note_id'] ?? null;
    
    if (!$note_id) {
        throw new Exception('Note ID is required');
    }

    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // Delete note
    $stmt = $pdo->prepare("DELETE FROM user_notes WHERE id = ?");
    $result = $stmt->execute([$note_id]);

    if (!$result) {
        throw new Exception('Failed to delete note');
    }

    $rowsAffected = $stmt->rowCount();
    
    if ($rowsAffected === 0) {
        throw new Exception('Note not found or already deleted');
    }

    echo json_encode([
        'success' => true,
        'message' => 'Note deleted successfully'
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>