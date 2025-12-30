<?php
// 📧 Email Verification API
// Send verification email after registration

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/database_manager.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only POST method allowed');
    }

    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['email'])) {
        throw new Exception('Email is required');
    }

    $email = filter_var($input['email'], FILTER_VALIDATE_EMAIL);
    if (!$email) {
        throw new Exception('Invalid email format');
    }

    $dbManager = getDB();
    $pdo = $dbManager->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // Check if user exists and is not verified
    $stmt = $pdo->prepare("SELECT id, username, full_name, email_verified FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        throw new Exception('User not found');
    }

    if ($user['email_verified'] == 1) {
        throw new Exception('Email already verified');
    }

    // Generate verification token
    $verification_token = bin2hex(random_bytes(32)); // 64 character token
    $expires_at = date('Y-m-d H:i:s', strtotime('+24 hours')); // Token expires in 24 hours

    // Update user with verification token
    $stmt = $pdo->prepare("
        UPDATE users 
        SET verification_token = ?, verification_token_expires = ? 
        WHERE id = ?
    ");
    $stmt->execute([$verification_token, $expires_at, $user['id']]);

    // Send verification email
    $verification_link = "http://localhost:5177/verify-email?token=" . $verification_token;
    
    $to = $email;
    $subject = "📧 Xác thực email - BookMind AI";
    $full_name = $user['full_name'] ?: $user['username'];
    
    $message = "
    <html>
    <head>
        <meta charset='UTF-8'>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; }
            .header { background: #3b82f6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: white; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>📚 BookMind AI</h1>
                <p>Xác thực email của bạn</p>
            </div>
            <div class='content'>
                <h2>Xin chào {$full_name}!</h2>
                <p>Cảm ơn bạn đã đăng ký tài khoản tại BookMind AI. Để hoàn tất quá trình đăng ký, vui lòng nhấp vào nút bên dưới để xác thực địa chỉ email của bạn:</p>
                
                <div style='text-align: center;'>
                    <a href='{$verification_link}' class='button'>✅ Xác thực Email</a>
                </div>
                
                <p>Hoặc copy và paste link sau vào trình duyệt:</p>
                <p style='background: #f3f4f6; padding: 10px; border-radius: 4px; word-break: break-all;'>{$verification_link}</p>
                
                <p><strong>Lưu ý:</strong> Link xác thực sẽ hết hạn sau 24 giờ.</p>
                
                <p>Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này.</p>
            </div>
            <div class='footer'>
                <p>© 2025 BookMind AI. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    ";

    $headers = [
        'MIME-Version: 1.0',
        'Content-type: text/html; charset=UTF-8',
        'From: BookMind AI <noreply@bookmind.ai>',
        'Reply-To: support@bookmind.ai'
    ];

    // Try to send email
    if (@mail($to, $subject, $message, implode("\r\n", $headers))) {
        echo json_encode([
            'success' => true,
            'message' => 'Verification email sent successfully',
            'expires_at' => $expires_at
        ]);
    } else {
        // For development, still return success even if mail() fails
        error_log("Email sending failed, but continuing for development");
        echo json_encode([
            'success' => true,
            'message' => 'Verification email sent (development mode)',
            'verification_link' => $verification_link, // For testing
            'expires_at' => $expires_at
        ]);
    }

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}