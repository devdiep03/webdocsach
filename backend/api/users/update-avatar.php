<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    $userId = $input['user_id'] ?? null;
    $avatarUrl = $input['avatar_url'] ?? null;
    
    if (!$userId) {
        throw new Exception('User ID is required');
    }
    
    if (!$avatarUrl) {
        throw new Exception('Avatar URL is required');
    }
    
    // Update user avatar in database
    $stmt = $pdo->prepare("
        UPDATE users 
        SET avatar_url = ?, 
            updated_at = NOW() 
        WHERE id = ?
    ");
    $stmt->execute([$avatarUrl, $userId]);
    
    if ($stmt->rowCount() === 0) {
        throw new Exception('User not found or no changes made');
    }
    
    // Fetch updated user data
    $userStmt = $pdo->prepare("
        SELECT id, username, email, full_name, avatar_url, 
               phone, date_of_birth, reading_preferences,
               created_at, updated_at, role, is_active 
        FROM users 
        WHERE id = ?
    ");
    $userStmt->execute([$userId]);
    $user = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        throw new Exception('User not found after update');
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Avatar updated successfully',
        'data' => [
            'user' => $user
        ]
    ]);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
