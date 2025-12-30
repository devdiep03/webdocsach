<?php
// Clear any output buffering
if (ob_get_level()) {
    ob_end_clean();
}

// Suppress PHP errors/warnings for clean JSON output
error_reporting(0);
ini_set('display_errors', 0);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: false');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

try {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || empty($data['username']) || empty($data['email']) || empty($data['password'])) {
        echo json_encode(['success' => false, 'message' => 'Username, email và password là bắt buộc']);
        exit();
    }
    
    $username = trim($data['username']);
    $email = trim($data['email']);
    $password = $data['password'];
    $full_name = trim($data['full_name'] ?? '');
    
    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['success' => false, 'message' => 'Email không hợp lệ']);
        exit();
    }
    
    // Validate password length
    if (strlen($password) < 6) {
        echo json_encode(['success' => false, 'message' => 'Mật khẩu phải có ít nhất 6 ký tự']);
        exit();
    }
    
    // Database connection
    require_once __DIR__ . '/../../config/database_manager.php';
    
    $dbManager = getDB();
    $pdo = $dbManager->getConnection();
    
    if (!$pdo) {
        echo json_encode(['success' => false, 'message' => 'Database connection failed']);
        exit();
    }
    
    // Check if username exists
    $stmt = $pdo->prepare("SELECT id FROM users WHERE username = :username");
    $stmt->bindParam(':username', $username);
    $stmt->execute();
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Username đã tồn tại']);
        exit();
    }
    
    // Check if email exists
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = :email");
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Email đã được sử dụng']);
        exit();
    }
    
    // Hash password
    $password_hash = password_hash($password, PASSWORD_DEFAULT);
    
    // Create default reading preferences
    $reading_preferences = json_encode([
        'font_size' => 16,
        'theme' => 'light',
        'reading_speed' => 'normal'
    ]);
    
    // Generate email verification token
    $verification_token = bin2hex(random_bytes(32)); // 64 character token
    $expires_at = date('Y-m-d H:i:s', strtotime('+24 hours')); // Token expires in 24 hours
    
    // Insert new user (email_verified = 0, requires verification)
    $stmt = $pdo->prepare("
        INSERT INTO users (username, email, password_hash, full_name, reading_preferences, email_verified, is_active, verification_token, verification_token_expires) 
        VALUES (:username, :email, :password_hash, :full_name, :reading_preferences, 0, 1, :verification_token, :verification_token_expires)
    ");
    
    $stmt->bindParam(':username', $username);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':password_hash', $password_hash);
    $stmt->bindParam(':full_name', $full_name);
    $stmt->bindParam(':reading_preferences', $reading_preferences);
    $stmt->bindParam(':verification_token', $verification_token);
    $stmt->bindParam(':verification_token_expires', $expires_at);
    
    $stmt->execute();
    $user_id = $pdo->lastInsertId();
    
    // Send verification email
    $verification_link = "http://localhost:5177/verify-email?token=" . $verification_token;
    
    $to = $email;
    $subject = "📧 Xác thực email - BookMind AI";
    $display_name = $full_name ?: $username;
    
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
                <p>Chào mừng bạn đến với BookMind AI!</p>
            </div>
            <div class='content'>
                <h2>Xin chào {$display_name}!</h2>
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

    // Try to send email using PHPMailer
    require_once __DIR__ . '/../../config/email_service.php';
    
    try {
        $email_sent = sendEmail($to, $subject, $message, $display_name);
    } catch (Exception $e) {
        error_log("Email error: " . $e->getMessage());
        $email_sent = false;
    }
    
    // Fallback: if PHPMailer fails, try built-in mail() function
    if (!$email_sent) {
        $headers = [
            'MIME-Version: 1.0',
            'Content-type: text/html; charset=UTF-8',
            'From: BookMind AI <noreply@bookmind.ai>',
            'Reply-To: support@bookmind.ai'
        ];
        
        $email_sent = @mail($to, $subject, $message, implode("\r\n", $headers));
    }
    
    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.',
        'email_verification_required' => true,
        'data' => [
            'user' => [
                'id' => $user_id,
                'username' => $username,
                'email' => $email,
                'full_name' => $full_name,
                'role' => 'user',
                'email_verified' => false
            ]
        ],
        'email_sent' => $email_sent,
        'verification_link' => $email_sent ? null : $verification_link // Only show link if email failed (for development)
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Lỗi server: ' . $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
?>