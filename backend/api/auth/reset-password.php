<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Chỉ chấp nhận POST request');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['token']) || !isset($input['password'])) {
        throw new Exception('Token và mật khẩu mới là bắt buộc');
    }

    $token = $input['token'];
    $newPassword = $input['password'];
    $confirmPassword = $input['confirm_password'] ?? '';

    // Validate password
    if (strlen($newPassword) < 6) {
        throw new Exception('Mật khẩu phải có ít nhất 6 ký tự');
    }

    if ($newPassword !== $confirmPassword) {
        throw new Exception('Xác nhận mật khẩu không khớp');
    }

    // Kiểm tra token
    $tokenStmt = $pdo->prepare("
        SELECT email, expires_at, used 
        FROM password_reset_tokens 
        WHERE token = ? AND used = 0
    ");
    $tokenStmt->execute([$token]);
    $tokenData = $tokenStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$tokenData) {
        throw new Exception('Token không hợp lệ hoặc đã được sử dụng');
    }

    // Kiểm tra token đã hết hạn chưa
    if (strtotime($tokenData['expires_at']) < time()) {
        throw new Exception('Token đã hết hạn. Vui lòng yêu cầu reset mật khẩu mới.');
    }

    $email = $tokenData['email'];

    // Kiểm tra user có tồn tại không
    $userStmt = $pdo->prepare("SELECT id FROM users WHERE email = ? AND is_active = 1");
    $userStmt->execute([$email]);
    $user = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        throw new Exception('Tài khoản không tồn tại hoặc đã bị vô hiệu hóa');
    }

    // Bắt đầu transaction
    $pdo->beginTransaction();

    try {
        // Cập nhật mật khẩu
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        $updateStmt = $pdo->prepare("
            UPDATE users 
            SET password_hash = ?, updated_at = NOW() 
            WHERE email = ?
        ");
        $updateStmt->execute([$hashedPassword, $email]);

        // Đánh dấu token đã sử dụng
        $markUsedStmt = $pdo->prepare("
            UPDATE password_reset_tokens 
            SET used = 1, updated_at = NOW() 
            WHERE token = ?
        ");
        $markUsedStmt->execute([$token]);

        // Xóa tất cả token cũ của user này
        $deleteOldStmt = $pdo->prepare("
            DELETE FROM password_reset_tokens 
            WHERE email = ? AND token != ?
        ");
        $deleteOldStmt->execute([$email, $token]);

        $pdo->commit();

        echo json_encode([
            'success' => true,
            'message' => 'Mật khẩu đã được cập nhật thành công. Bạn có thể đăng nhập với mật khẩu mới.'
        ]);

    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
    
} catch(Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>