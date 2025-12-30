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
    
    if (!$input || !isset($input['email'])) {
        throw new Exception('Email là bắt buộc');
    }

    $email = filter_var($input['email'], FILTER_VALIDATE_EMAIL);
    if (!$email) {
        throw new Exception('Email không hợp lệ');
    }

    // Kiểm tra email có tồn tại trong hệ thống không
    $userStmt = $pdo->prepare("SELECT id, full_name FROM users WHERE email = ? AND is_active = 1");
    $userStmt->execute([$email]);
    $user = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        // Không tiết lộ email có tồn tại hay không vì lý do bảo mật
        echo json_encode([
            'success' => true,
            'message' => 'Nếu email này tồn tại trong hệ thống, bạn sẽ nhận được email hướng dẫn reset mật khẩu trong vài phút.'
        ]);
        exit();
    }

    // Tạo reset token
    $token = bin2hex(random_bytes(32)); // 64 characters
    $expiresAt = date('Y-m-d H:i:s', strtotime('+1 hour')); // Token hết hạn sau 1 giờ

    // Xóa các token cũ của email này
    $deleteOldStmt = $pdo->prepare("DELETE FROM password_reset_tokens WHERE email = ?");
    $deleteOldStmt->execute([$email]);

    // Lưu token mới
    $insertStmt = $pdo->prepare("
        INSERT INTO password_reset_tokens (email, token, expires_at) 
        VALUES (?, ?, ?)
    ");
    $insertStmt->execute([$email, $token, $expiresAt]);

    // Tạo link reset
    $resetLink = "http://localhost:5177/reset-password?token=" . $token;
    
    // Gửi email (tạm thời log thay vì gửi thật)
    $emailSubject = "Reset mật khẩu - WebDocSach";
    $emailBody = "
    <html>
    <body>
        <h2>Yêu cầu reset mật khẩu</h2>
        <p>Xin chào {$user['full_name']},</p>
        <p>Bạn đã yêu cầu reset mật khẩu cho tài khoản WebDocSach của mình.</p>
        <p>Vui lòng click vào link bên dưới để tạo mật khẩu mới:</p>
        <p><a href='$resetLink' style='background: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Reset Mật Khẩu</a></p>
        <p>Link này sẽ hết hạn sau 1 giờ.</p>
        <p>Nếu bạn không yêu cầu reset mật khẩu, vui lòng bỏ qua email này.</p>
        <p>Trân trọng,<br>WebDocSach Team</p>
    </body>
    </html>
    ";
    
    // Log email thay vì gửi thật (để test)
    error_log("FORGOT PASSWORD EMAIL:");
    error_log("To: $email");
    error_log("Subject: $emailSubject");
    error_log("Reset Link: $resetLink");
    error_log("Token: $token");
    
    echo json_encode([
        'success' => true,
        'message' => 'Link reset mật khẩu đã được tạo. Vui lòng click vào link bên dưới để đổi mật khẩu.',
        'reset_link' => $resetLink,
        'token' => $token,
        'expires_at' => $expiresAt,
        'note' => 'Link này sẽ hết hạn sau 1 giờ. (Trong môi trường production, link sẽ được gửi qua email)'
    ]);
    
} catch(Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>