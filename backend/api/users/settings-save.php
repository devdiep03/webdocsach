<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Ensure UTF-8 connection
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("SET CHARACTER SET utf8mb4");
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Chỉ chấp nhận POST request');
    }

    // Get input data
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }

    $user_id = isset($input['user_id']) ? (int)$input['user_id'] : null;
    $settings = isset($input['settings']) ? $input['settings'] : null;
    
    if (!$user_id) {
        echo json_encode(['success' => false, 'message' => 'User ID is required']);
        exit;
    }

    if (!$settings) {
        echo json_encode(['success' => false, 'message' => 'Settings data is required']);
        exit;
    }

    // Validate settings structure
    $required_sections = ['notifications', 'reading_interface', 'privacy'];
    foreach ($required_sections as $section) {
        if (!isset($settings[$section])) {
            throw new Exception("Missing required settings section: $section");
        }
    }

    // Validate notifications settings
    if (!isset($settings['notifications']['new_books']) || 
        !isset($settings['notifications']['daily_reminder']) || 
        !isset($settings['notifications']['weekly_email'])) {
        throw new Exception('Invalid notifications settings structure');
    }

    // Validate reading interface settings
    if (!isset($settings['reading_interface']['theme']) || 
        !isset($settings['reading_interface']['font_size'])) {
        throw new Exception('Invalid reading interface settings structure');
    }

    // Validate privacy settings
    if (!isset($settings['privacy']['show_activity']) || 
        !isset($settings['privacy']['allow_friend_suggestions'])) {
        throw new Exception('Invalid privacy settings structure');
    }

    // Validate enum values
    $valid_themes = ['light', 'dark', 'auto'];
    $valid_font_sizes = ['small', 'medium', 'large'];
    
    if (!in_array($settings['reading_interface']['theme'], $valid_themes)) {
        throw new Exception('Invalid theme value');
    }
    
    if (!in_array($settings['reading_interface']['font_size'], $valid_font_sizes)) {
        throw new Exception('Invalid font size value');
    }

    // Convert settings to JSON
    $settings_json = json_encode($settings, JSON_UNESCAPED_UNICODE);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Failed to encode settings as JSON');
    }

    // Update user settings in database
    $query = "UPDATE users SET reading_preferences = ?, updated_at = NOW() WHERE id = ?";
    $stmt = $pdo->prepare($query);
    $success = $stmt->execute([$settings_json, $user_id]);
    
    if (!$success) {
        throw new Exception('Failed to update settings in database');
    }

    // Check if any rows were affected
    if ($stmt->rowCount() === 0) {
        // Check if user exists
        $check_query = "SELECT id FROM users WHERE id = ?";
        $check_stmt = $pdo->prepare($check_query);
        $check_stmt->execute([$user_id]);
        
        if (!$check_stmt->fetch()) {
            throw new Exception('User not found');
        }
        
        // User exists but no rows were updated (settings might be the same)
        error_log("Settings update: No rows affected for user $user_id (settings might be unchanged)");
    }

    echo json_encode([
        'success' => true,
        'message' => 'Cài đặt đã được lưu thành công',
        'data' => $settings,
        'timestamp' => date('Y-m-d H:i:s')
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("Error in save-user-settings.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage(),
        'timestamp' => date('Y-m-d H:i:s')
    ], JSON_UNESCAPED_UNICODE);
}
?>