<?php
// ✅ Email Verification Confirm API
// Verify email with token

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once __DIR__ . '/../../config/database_manager.php';

try {
    // Accept both GET and POST
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $token = $_GET['token'] ?? null;
    } else {
        $input = json_decode(file_get_contents('php://input'), true);
        $token = $input['token'] ?? null;
    }
    
    if (!$token) {
        throw new Exception('Verification token is required');
    }

    if (strlen($token) !== 64) {
        throw new Exception('Invalid token format');
    }

    $dbManager = getDB();
    $pdo = $dbManager->getConnection();
    
    if (!$pdo) {
        throw new Exception('Database connection failed');
    }

    // Find user with this verification token
    $stmt = $pdo->prepare("
        SELECT id, username, email, full_name, email_verified, verification_token_expires 
        FROM users 
        WHERE verification_token = ?
    ");
    $stmt->execute([$token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        // Check if this email exists but token was already used/cleared
        $stmt = $pdo->prepare("
            SELECT id, username, email, email_verified 
            FROM users 
            WHERE email IN (
                SELECT email FROM users WHERE created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)
            ) 
            AND email_verified = 1
            ORDER BY created_at DESC 
            LIMIT 1
        ");
        $stmt->execute();
        $recentVerifiedUser = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($recentVerifiedUser) {
            // Token was likely already used successfully
            echo json_encode([
                'success' => false,
                'message' => 'This verification link has already been used or expired. Your email may already be verified. Please try logging in.',
                'suggest_login' => true,
                'user_hint' => $recentVerifiedUser['username']
            ]);
        } else {
            // Token is completely invalid
            echo json_encode([
                'success' => false,
                'message' => 'Invalid or expired verification token. Please request a new verification email.',
                'suggest_resend' => true
            ]);
        }
        exit;
    }

    // Check if already verified
    if ($user['email_verified'] == 1) {
        echo json_encode([
            'success' => true,
            'message' => 'Email already verified',
            'user' => [
                'id' => $user['id'],
                'username' => $user['username'],
                'email' => $user['email'],
                'full_name' => $user['full_name']
            ]
        ]);
        exit;
    }

    // Check if token expired
    $now = date('Y-m-d H:i:s');
    if ($user['verification_token_expires'] && $now > $user['verification_token_expires']) {
        throw new Exception('Verification token has expired. Please request a new one.');
    }

    // Mark email as verified and clear token
    $stmt = $pdo->prepare("
        UPDATE users 
        SET email_verified = 1, 
            verification_token = NULL, 
            verification_token_expires = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ");
    $stmt->execute([$user['id']]);

    echo json_encode([
        'success' => true,
        'message' => 'Email verified successfully! You can now login.',
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'full_name' => $user['full_name']
        ]
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}