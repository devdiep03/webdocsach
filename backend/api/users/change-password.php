<?php
// backend/api/users/change-password.php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';
require_once '../../classes/User.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    $user = new User($db);

    $data = json_decode(file_get_contents("php://input"));

    if (empty($data->user_id) || empty($data->current_password) || empty($data->new_password)) {
        http_response_code(400);
        echo json_encode([
            "success" => false, 
            "message" => "Thiếu thông tin: user_id, current_password, new_password là bắt buộc."
        ]);
        exit;
    }

    // 1. Tìm user trong DB trước
    if (!$user->findById($data->user_id)) {
        http_response_code(404);
        echo json_encode([
            "success" => false, 
            "message" => "Không tìm thấy user."
        ]);
        exit;
    }

    // 2. Load password_hash từ database (cần query lại vì findById không load password_hash)
    $query = "SELECT password_hash FROM users WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(":id", $data->user_id);
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$row) {
        http_response_code(404);
        echo json_encode([
            "success" => false, 
            "message" => "Không tìm thấy thông tin mật khẩu."
        ]);
        exit;
    }

    // 3. Kiểm tra mật khẩu cũ có đúng không
    if (!password_verify($data->current_password, $row['password_hash'])) {
        http_response_code(400);
        echo json_encode([
            "success" => false, 
            "message" => "Mật khẩu hiện tại không đúng."
        ]);
        exit;
    }

    // 4. Validate mật khẩu mới
    if (strlen($data->new_password) < 6) {
        http_response_code(400);
        echo json_encode([
            "success" => false, 
            "message" => "Mật khẩu mới phải có ít nhất 6 ký tự."
        ]);
        exit;
    }

    // 5. Hash mật khẩu mới
    $new_password_hash = password_hash($data->new_password, PASSWORD_DEFAULT);

    // 6. Gọi hàm updatePassword
    if ($user->updatePassword($new_password_hash)) {
        http_response_code(200);
        echo json_encode([
            "success" => true, 
            "message" => "Đổi mật khẩu thành công."
        ]);
    } else {
        http_response_code(503);
        echo json_encode([
            "success" => false, 
            "message" => "Không thể cập nhật mật khẩu. Vui lòng thử lại."
        ]);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false, 
        "message" => "Lỗi server: " . $e->getMessage()
    ]);
}
?>
