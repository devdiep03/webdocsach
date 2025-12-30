<?php
/**
 * Email Configuration for Development
 * Using PHPMailer with Gmail SMTP
 */

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

function sendVerificationEmail($to, $subject, $message, $full_name) {
    // For development - just return the verification link
    // In production, you would setup real SMTP here
    
    // Extract verification token from message
    preg_match('/token=([a-f0-9]{64})/', $message, $matches);
    $token = $matches[1] ?? '';
    
    return [
        'success' => true,
        'email_sent' => false, // Set to false for development
        'verification_link' => "http://localhost:5177/verify-email?token=" . $token,
        'message' => 'Email not sent in development mode. Use the verification link below.'
    ];
}

// Alternative function for production with real SMTP
function sendEmailWithSMTP($to, $subject, $htmlMessage, $fromName = 'BookMind AI') {
    $mail = new PHPMailer(true);

    try {
        // Server settings
        $mail->isSMTP();
        $mail->Host       = 'smtp.gmail.com';
        $mail->SMTPAuth   = true;
        $mail->Username   = 'your-email@gmail.com'; // Your Gmail
        $mail->Password   = 'your-app-password';    // Gmail App Password
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;

        // Recipients
        $mail->setFrom('your-email@gmail.com', $fromName);
        $mail->addAddress($to);

        // Content
        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body    = $htmlMessage;

        $mail->send();
        return true;
    } catch (Exception $e) {
        error_log("Email send error: {$mail->ErrorInfo}");
        return false;
    }
}
?>