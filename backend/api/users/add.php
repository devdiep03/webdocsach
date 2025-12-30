<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';
require_once '../../classes/User.php';

// Initialize database connection
$database = new Database();
$pdo = $database->getConnection();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Chỉ cho phép phương thức POST'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    // Kiểm tra xem có session admin không (trong thực tế nên dùng JWT hoặc session)
    session_start();
    
    // Tạm thời bỏ qua việc kiểm tra admin để test
    // TODO: Implement proper admin authentication
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    $required_fields = ['username', 'email', 'password'];
    foreach ($required_fields as $field) {
        if (!isset($input[$field]) || empty(trim($input[$field]))) {
            throw new Exception("Trường '{$field}' là bắt buộc");
        }
    }
    
    // Validate input data
    $username = trim($input['username']);
    $email = trim($input['email']);
    $password = $input['password'];
    $full_name = isset($input['full_name']) ? trim($input['full_name']) : '';
    $phone = isset($input['phone']) ? trim($input['phone']) : '';
    $role = isset($input['role']) && in_array($input['role'], ['user', 'admin', 'moderator']) ? $input['role'] : 'user';
    
    // Validate username
    if (strlen($username) < 3 || strlen($username) > 50) {
        throw new Exception('Tên đăng nhập phải có từ 3-50 ký tự');
    }
    if (!preg_match('/^[a-zA-Z0-9_]+$/', $username)) {
        throw new Exception('Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới');
    }
    
    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Email không hợp lệ');
    }
    if (strlen($email) > 100) {
        throw new Exception('Email không được vượt quá 100 ký tự');
    }
    
    // Validate password
    if (strlen($password) < 6) {
        throw new Exception('Mật khẩu phải có ít nhất 6 ký tự');
    }
    if (strlen($password) > 255) {
        throw new Exception('Mật khẩu không được vượt quá 255 ký tự');
    }
    
    // Validate full name
    if (!empty($full_name) && strlen($full_name) > 100) {
        throw new Exception('Họ tên không được vượt quá 100 ký tự');
    }
    
    // Validate phone
    if (!empty($phone) && !preg_match('/^[0-9+\-\s()]{10,20}$/', $phone)) {
        throw new Exception('Số điện thoại không hợp lệ');
    }
    
    // Check if username already exists
    $checkStmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = ?");
    $checkStmt->execute([$username]);
    if ($checkStmt->fetchColumn() > 0) {
        throw new Exception('Tên đăng nhập đã tồn tại');
    }
    
    // Check if email already exists
    $checkStmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE email = ?");
    $checkStmt->execute([$email]);
    if ($checkStmt->fetchColumn() > 0) {
        throw new Exception('Email đã tồn tại');
    }
    
    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Insert new user
    $stmt = $pdo->prepare("
        INSERT INTO users (
            username, email, password_hash, role, full_name, phone, 
            is_active, email_verified, reading_preferences
        ) VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)
    ");
    
    $defaultPreferences = json_encode([
        'categories' => ['all'],
        'difficulty' => ['beginner']
    ]);
    
    $result = $stmt->execute([
        $username,
        $email,
        $hashedPassword,
        $role,
        $full_name,
        $phone,
        $defaultPreferences
    ]);
    
    if (!$result) {
        throw new Exception('Không thể tạo tài khoản. Vui lòng thử lại.');
    }
    
    $userId = $pdo->lastInsertId();
    
    // Log admin action (optional)
    error_log("Admin created new user: ID={$userId}, username={$username}, role={$role}");
    
    echo json_encode([
        'success' => true,
        'message' => 'Tạo tài khoản thành công',
        'data' => [
            'user_id' => $userId,
            'username' => $username,
            'email' => $email,
            'role' => $role,
            'full_name' => $full_name,
            'phone' => $phone,
            'created_at' => date('Y-m-d H:i:s')
        ]
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    error_log("Error creating user: " . $e->getMessage());
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'error_code' => 'USER_CREATION_FAILED'
    ], JSON_UNESCAPED_UNICODE);
}
?>