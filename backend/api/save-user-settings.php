<?php
// CORS Headers
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../config/database.php';

// Get database connection
$database = new Database();
$pdo = $database->getConnection();

if (!$pdo) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed'
    ]);
    exit;
}

try {
    // Get JSON input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data) {
        throw new Exception('Invalid JSON input');
    }
    
    // Validate required fields
    if (!isset($data['user_id'])) {
        throw new Exception('User ID is required');
    }
    
    $userId = $data['user_id'];
    
    // Get settings object
    $settings = $data['settings'] ?? [];
    
    // Convert settings to JSON
    $settingsJson = json_encode($settings);
    
    // Update reading_preferences in users table
    $stmt = $pdo->prepare("
        UPDATE users 
        SET reading_preferences = ?,
            updated_at = NOW()
        WHERE id = ?
    ");
    
    $stmt->execute([$settingsJson, $userId]);
    
    if ($stmt->rowCount() > 0) {
        echo json_encode([
            'success' => true,
            'message' => 'Settings saved successfully',
            'data' => $settings
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'User not found or no changes made'
        ]);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error saving settings: ' . $e->getMessage()
    ]);
    error_log("Error in save-user-settings.php: " . $e->getMessage());
}
