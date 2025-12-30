<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database_manager.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        throw new Exception('Only POST or DELETE method allowed');
    }

    // Handle both POST with JSON body and DELETE with URL parameters
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || !isset($input['highlight_id'])) {
            throw new Exception('highlight_id is required in JSON body');
        }
        $highlight_id = intval($input['highlight_id']);
        // Get user ID from request
        $user_id = isset($input['user_id']) ? (int)$input['user_id'] : null;
        
        if (!$user_id) {
            echo json_encode(['success' => false, 'message' => 'User ID is required']);
            exit;
        }
        error_log("🗑️ POST Delete highlight request: " . print_r($input, true));
    } else {
        // DELETE method with URL parameters
        error_log("🗑️ DELETE Delete highlight request: " . print_r($_GET, true));
        if (!isset($_GET['highlight_id']) || !isset($_GET['user_id'])) {
            throw new Exception('highlight_id and user_id are required');
        }
        $highlight_id = intval($_GET['highlight_id']);
        $user_id = intval($_GET['user_id']);
    }

    error_log("🗑️ Attempting to delete highlight ID: $highlight_id for user: $user_id");

    $dbManager = getDB();
    $pdo = $dbManager->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // First, check if highlight exists and log all highlights for this user
    $stmt = $pdo->prepare("SELECT id, highlighted_text FROM highlights WHERE user_id = ?");
    $stmt->execute([$user_id]);
    $allHighlights = $stmt->fetchAll();
    error_log("🗑️ All highlights for user $user_id: " . json_encode($allHighlights));

    // Verify ownership
    $stmt = $pdo->prepare("SELECT id, highlighted_text FROM highlights WHERE id = ? AND user_id = ?");
    $stmt->execute([$highlight_id, $user_id]);
    $highlight = $stmt->fetch();

    error_log("🗑️ Highlight found in database: " . ($highlight ? "YES (ID: " . $highlight['id'] . ", Text: " . $highlight['highlighted_text'] . ")" : "NO"));

    if (!$highlight) {
        // Provide helpful error message
        $availableIds = array_column($allHighlights, 'id');
        throw new Exception("No highlight found with ID $highlight_id. Available IDs: " . implode(', ', $availableIds));
    }

    // Delete highlight (notes will be deleted automatically due to CASCADE)
    $stmt = $pdo->prepare("DELETE FROM highlights WHERE id = ? AND user_id = ?");
    $result = $stmt->execute([$highlight_id, $user_id]);

    if (!$result) {
        throw new Exception('Failed to delete highlight');
    }

    echo json_encode([
        'success' => true,
        'message' => 'Highlight deleted successfully'
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>