<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, OPTIONS");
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
    
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        throw new Exception('Chỉ chấp nhận GET request');
    }

    $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    
    if (!$user_id) {
        echo json_encode(['success' => false, 'message' => 'User ID is required']);
        exit;
    }

    // Get user settings from database
    $query = "SELECT reading_preferences FROM users WHERE id = ?";
    $stmt = $pdo->prepare($query);
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        echo json_encode(['success' => false, 'message' => 'User not found']);
        exit;
    }

    // Default settings
    $default_settings = [
        'notifications' => [
            'new_books' => true,
            'daily_reminder' => true,
            'weekly_email' => false
        ],
        'reading_interface' => [
            'theme' => 'light',
            'font_size' => 'medium'
        ],
        'privacy' => [
            'show_activity' => true,
            'allow_friend_suggestions' => false
        ]
    ];

    // Parse existing settings or use defaults
    $settings = $user['reading_preferences'] ? json_decode($user['reading_preferences'], true) : [];
    
    // Merge with defaults to ensure all keys exist (but don't duplicate)
    $merged_settings = $default_settings;
    
    // Override defaults with saved settings
    if (is_array($settings)) {
        foreach ($settings as $section => $section_data) {
            if (isset($merged_settings[$section]) && is_array($section_data)) {
                foreach ($section_data as $key => $value) {
                    $merged_settings[$section][$key] = $value;
                }
            }
        }
    }

    echo json_encode([
        'success' => true,
        'data' => $merged_settings,
        'message' => 'Settings retrieved successfully'
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    error_log("Error in get-user-settings.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>