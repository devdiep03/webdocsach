<?php
// Toggle user status API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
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
    
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get current user status
    $checkStmt = $pdo->prepare("SELECT username, is_active FROM users WHERE id = ?");
    $checkStmt->execute([$userId]);
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        throw new Exception("User with ID $userId not found");
    }
    
    // Toggle status
    $newStatus = !$user['is_active'];
    
    // Update user status
    $updateStmt = $pdo->prepare("UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?");
    $updateStmt->execute([$newStatus, $userId]);
    
    $rowsUpdated = $updateStmt->rowCount();
    
    if ($rowsUpdated === 0) {
        throw new Exception("Failed to update user status");
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => 'User status updated successfully',
        'user' => $user['username'],
        'old_status' => $user['is_active'] ? 'active' : 'inactive',
        'new_status' => $newStatus ? 'active' : 'inactive',
        'rows_updated' => $rowsUpdated
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
