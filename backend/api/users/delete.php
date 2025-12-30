<?php
// Delete user API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle DELETE
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['user_id'])) {
        throw new Exception('Missing user ID');
    }
    
    $userId = (int)$input['user_id'];
    
    if ($userId <= 0) {
        throw new Exception('Invalid user ID');
    }
    
    // Don't allow deleting admin user (ID = 1)
    if ($userId === 1) {
        throw new Exception('Cannot delete main admin user');
    }
    
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get user info before deletion
    $checkStmt = $pdo->prepare("SELECT username, email FROM users WHERE id = ?");
    $checkStmt->execute([$userId]);
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        throw new Exception("User with ID $userId not found");
    }
    
    // Delete the user
    $deleteStmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
    $deleteStmt->execute([$userId]);
    
    $rowsDeleted = $deleteStmt->rowCount();
    
    if ($rowsDeleted === 0) {
        throw new Exception("Failed to delete user");
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => 'User deleted successfully',
        'deleted_user' => $user['username'],
        'deleted_email' => $user['email'],
        'rows_deleted' => $rowsDeleted
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>