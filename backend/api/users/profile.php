<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type, Origin');

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    if (isset($_GET['user_id'])) {
        $userId = $_GET['user_id'];
        
        $stmt = $pdo->prepare("SELECT id, username, email, full_name, role, avatar_url, phone, is_active, email_verified FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            echo json_encode([
                'success' => true,
                'data' => [
                    'user' => $user
                ]
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'User not found'
            ]);
        }
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'User ID required'
        ]);
    }
    
} catch(PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>