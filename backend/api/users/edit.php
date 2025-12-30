<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

require_once '../../config/database.php';

try {
    // Get PUT data
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON data');
    }
    
    // Validate required fields
    if (empty($input['user_id'])) {
        throw new Exception('User ID là bắt buộc');
    }
    
    $user_id = (int)$input['user_id'];
    $username = isset($input['username']) ? trim($input['username']) : null;
    $email = isset($input['email']) ? trim($input['email']) : null;
    $full_name = isset($input['full_name']) ? trim($input['full_name']) : null;
    $role = isset($input['role']) ? $input['role'] : null;
    $phone = isset($input['phone']) ? trim($input['phone']) : null;
    $new_password = isset($input['new_password']) ? $input['new_password'] : null;
    
    // Create database connection
    $database = new Database();
    $db = $database->getConnection();
    
    // Check if user exists
    $check_user = $db->prepare("SELECT id, username, email FROM users WHERE id = ?");
    $check_user->execute([$user_id]);
    $existing_user = $check_user->fetch(PDO::FETCH_ASSOC);
    
    if (!$existing_user) {
        throw new Exception('Người dùng không tồn tại');
    }
    
    // Validate inputs if provided
    if ($username && strlen($username) < 3) {
        throw new Exception('Tên đăng nhập phải có ít nhất 3 ký tự');
    }
    
    if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Email không hợp lệ');
    }
    
    if ($role && !in_array($role, ['user', 'admin', 'moderator'])) {
        throw new Exception('Vai trò không hợp lệ');
    }
    
    if ($new_password && strlen($new_password) < 6) {
        throw new Exception('Mật khẩu mới phải có ít nhất 6 ký tự');
    }
    
    // Check for duplicate username (excluding current user)
    if ($username && $username !== $existing_user['username']) {
        $check_username = $db->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
        $check_username->execute([$username, $user_id]);
        if ($check_username->fetch()) {
            throw new Exception('Tên đăng nhập đã tồn tại');
        }
    }
    
    // Check for duplicate email (excluding current user)
    if ($email && $email !== $existing_user['email']) {
        $check_email = $db->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
        $check_email->execute([$email, $user_id]);
        if ($check_email->fetch()) {
            throw new Exception('Email đã được sử dụng');
        }
    }
    
    // Build update query dynamically
    $update_fields = [];
    $update_values = [];
    
    if ($username) {
        $update_fields[] = "username = ?";
        $update_values[] = $username;
    }
    
    if ($email) {
        $update_fields[] = "email = ?";
        $update_values[] = $email;
    }
    
    if ($full_name !== null) {
        $update_fields[] = "full_name = ?";
        $update_values[] = $full_name;
    }
    
    if ($role) {
        $update_fields[] = "role = ?";
        $update_values[] = $role;
    }
    
    if ($phone !== null) {
        $update_fields[] = "phone = ?";
        $update_values[] = $phone;
    }
    
    if ($new_password) {
        $update_fields[] = "password_hash = ?";
        $update_values[] = password_hash($new_password, PASSWORD_DEFAULT);
    }
    
    if (empty($update_fields)) {
        throw new Exception('Không có thông tin nào để cập nhật');
    }
    
    // Add updated_at field
    $update_fields[] = "updated_at = NOW()";
    $update_values[] = $user_id;
    
    // Execute update
    $query = "UPDATE users SET " . implode(', ', $update_fields) . " WHERE id = ?";
    $stmt = $db->prepare($query);
    $result = $stmt->execute($update_values);
    
    if (!$result) {
        throw new Exception('Không thể cập nhật thông tin người dùng');
    }
    
    // Get updated user info
    $get_user = $db->prepare("SELECT id, username, email, full_name, role, phone, is_active, created_at, updated_at FROM users WHERE id = ?");
    $get_user->execute([$user_id]);
    $updated_user = $get_user->fetch(PDO::FETCH_ASSOC);
    
    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Cập nhật thông tin người dùng thành công',
        'user' => $updated_user
    ]);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Lỗi cơ sở dữ liệu: ' . $e->getMessage()
    ]);
}
?>