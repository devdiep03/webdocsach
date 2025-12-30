<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';

// Initialize database connection
$database = new Database();
$pdo = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            // Get users with pagination and search
            $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
            $search = isset($_GET['search']) ? $_GET['search'] : '';
            $status = isset($_GET['status']) ? $_GET['status'] : 'all';
            $offset = ($page - 1) * $limit;
            
            $whereClause = "WHERE 1=1";
            $params = [];
            
            if (!empty($search)) {
                $whereClause .= " AND (username LIKE ? OR email LIKE ?)";
                $searchParam = "%$search%";
                $params[] = $searchParam;
                $params[] = $searchParam;
            }
            
            if ($status !== 'all') {
                $statusValue = ($status === 'active') ? 1 : 0;
                $whereClause .= " AND is_active = ?";
                $params[] = $statusValue;
            }
            
            // Get total count
            $countStmt = $pdo->prepare("SELECT COUNT(*) FROM users $whereClause");
            $countStmt->execute($params);
            $totalUsers = $countStmt->fetchColumn();
            
            // Get users
            $stmt = $pdo->prepare("
                SELECT 
                    id, username, email, role, full_name, phone, is_active, 
                    email_verified, last_login, created_at, updated_at,
                    (SELECT COUNT(*) FROM comments WHERE user_id = users.id) as total_comments
                FROM users 
                $whereClause 
                ORDER BY created_at DESC 
                LIMIT ? OFFSET ?
            ");
            $params[] = $limit;
            $params[] = $offset;
            $stmt->execute($params);
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'users' => $users,
                    'pagination' => [
                        'current_page' => $page,
                        'total_pages' => ceil($totalUsers / $limit),
                        'total_users' => $totalUsers,
                        'limit' => $limit
                    ]
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'POST':
            // Add new user
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['username']) || !isset($input['email']) || !isset($input['password'])) {
                throw new Exception('Thiếu thông tin bắt buộc: username, email, password');
            }
            
            // Validate input
            if (strlen($input['username']) < 3) {
                throw new Exception('Tên đăng nhập phải có ít nhất 3 ký tự');
            }
            if (!filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
                throw new Exception('Email không hợp lệ');
            }
            if (strlen($input['password']) < 6) {
                throw new Exception('Mật khẩu phải có ít nhất 6 ký tự');
            }
            
            // Check if username or email already exists
            $checkStmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = ? OR email = ?");
            $checkStmt->execute([$input['username'], $input['email']]);
            if ($checkStmt->fetchColumn() > 0) {
                throw new Exception('Tên đăng nhập hoặc email đã tồn tại');
            }
            
            // Prepare user data
            $hashedPassword = password_hash($input['password'], PASSWORD_DEFAULT);
            $role = isset($input['role']) && in_array($input['role'], ['user', 'admin', 'moderator']) ? $input['role'] : 'user';
            $fullName = isset($input['full_name']) ? trim($input['full_name']) : '';
            $phone = isset($input['phone']) ? trim($input['phone']) : '';
            
            $stmt = $pdo->prepare("
                INSERT INTO users (username, email, password_hash, role, full_name, phone, is_active, email_verified) 
                VALUES (?, ?, ?, ?, ?, ?, 1, 0)
            ");
            
            $stmt->execute([
                $input['username'],
                $input['email'],
                $hashedPassword,
                $role,
                $fullName,
                $phone
            ]);
            
            $userId = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'message' => 'Thêm người dùng thành công',
                'data' => [
                    'user_id' => $userId,
                    'username' => $input['username'],
                    'email' => $input['email'],
                    'role' => $role
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'PUT':
            // Update user
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['id'])) {
                throw new Exception('Thiếu ID người dùng');
            }
            
            $updateFields = [];
            $params = [];
            
            if (isset($input['username'])) {
                $updateFields[] = "username = ?";
                $params[] = $input['username'];
            }
            if (isset($input['email'])) {
                $updateFields[] = "email = ?";
                $params[] = $input['email'];
            }
            if (isset($input['status'])) {
                $updateFields[] = "status = ?";
                $params[] = $input['status'];
            }
            if (isset($input['password']) && !empty($input['password'])) {
                $updateFields[] = "password = ?";
                $params[] = password_hash($input['password'], PASSWORD_DEFAULT);
            }
            
            if (empty($updateFields)) {
                throw new Exception('Không có thông tin để cập nhật');
            }
            
            $updateFields[] = "updated_at = NOW()";
            $params[] = $input['id'];
            
            $stmt = $pdo->prepare("
                UPDATE users SET " . implode(', ', $updateFields) . " WHERE id = ?
            ");
            
            $stmt->execute($params);
            
            echo json_encode([
                'success' => true,
                'message' => 'Cập nhật người dùng thành công'
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Delete user (soft delete)
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['id'])) {
                throw new Exception('Thiếu ID người dùng');
            }
            
            // Check if user has any books or comments
            $checkStmt = $pdo->prepare("
                SELECT 
                    (SELECT COUNT(*) FROM comments WHERE user_id = ?) as comments_count
            ");
            $checkStmt->execute([$input['id']]);
            $counts = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($counts['comments_count'] > 0) {
                // Soft delete - change status to deleted
                $stmt = $pdo->prepare("UPDATE users SET status = 'deleted', updated_at = NOW() WHERE id = ?");
                $stmt->execute([$input['id']]);
                $message = 'Đã đánh dấu người dùng là đã xóa (do có dữ liệu liên quan)';
            } else {
                // Hard delete
                $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
                $stmt->execute([$input['id']]);
                $message = 'Xóa người dùng thành công';
            }
            
            echo json_encode([
                'success' => true,
                'message' => $message
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            throw new Exception('Phương thức không được hỗ trợ');
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>