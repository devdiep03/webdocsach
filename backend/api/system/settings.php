<?php
// System settings API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    // Database connection
    $host = 'localhost';
    $dbname = 'webdocsach';
    $username = 'root';
    $password = '';

    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Create settings table if not exists
    $createTableQuery = "
        CREATE TABLE IF NOT EXISTS system_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            setting_key VARCHAR(255) UNIQUE NOT NULL,
            setting_value TEXT,
            setting_type ENUM('string', 'number', 'boolean', 'object') DEFAULT 'string',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    ";
    $pdo->exec($createTableQuery);

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get all settings
        $stmt = $pdo->prepare("SELECT setting_key, setting_value, setting_type FROM system_settings");
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $settings = [];
        foreach ($results as $row) {
            $value = $row['setting_value'];
            
            // Convert value based on type
            switch ($row['setting_type']) {
                case 'boolean':
                    $value = $value === '1' || $value === 'true';
                    break;
                case 'number':
                    $value = is_numeric($value) ? (float)$value : 0;
                    break;
                case 'object':
                    $value = json_decode($value, true);
                    break;
                default:
                    // string - keep as is
                    break;
            }
            
            $settings[$row['setting_key']] = $value;
        }
        
        echo json_encode([
            'success' => true,
            'settings' => $settings
        ], JSON_UNESCAPED_UNICODE);
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Update settings
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['settings']) || !is_array($input['settings'])) {
            throw new Exception('Invalid settings data format');
        }
        
        $pdo->beginTransaction();
        
        try {
            foreach ($input['settings'] as $setting) {
                if (!isset($setting['key']) || !isset($setting['value'])) {
                    continue;
                }
                
                $key = $setting['key'];
                $value = $setting['value'];
                $type = $setting['type'] ?? 'string';
                
                // Convert value to string for storage
                if ($type === 'boolean') {
                    $value = $value ? '1' : '0';
                } elseif ($type === 'object') {
                    $value = json_encode($value);
                } else {
                    $value = (string)$value;
                }
                
                // Insert or update setting
                $stmt = $pdo->prepare("
                    INSERT INTO system_settings (setting_key, setting_value, setting_type) 
                    VALUES (?, ?, ?) 
                    ON DUPLICATE KEY UPDATE 
                    setting_value = VALUES(setting_value),
                    setting_type = VALUES(setting_type),
                    updated_at = CURRENT_TIMESTAMP
                ");
                $stmt->execute([$key, $value, $type]);
            }
            
            $pdo->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Cài đặt đã được cập nhật thành công'
            ], JSON_UNESCAPED_UNICODE);
            
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    } else {
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi hệ thống: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
