<?php
/**
 * Email Helper using PHPMailer with Gmail SMTP
 */

require_once __DIR__ . '/../phpmailer/src/Exception.php';
require_once __DIR__ . '/../phpmailer/src/PHPMailer.php';
require_once __DIR__ . '/../phpmailer/src/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

class EmailService {
    private $mail;
    
    public function __construct() {
        $this->mail = new PHPMailer(true);
        $this->setupSMTP();
    }
    
    private function setupSMTP() {
        try {
            // Server settings
            $this->mail->isSMTP();
            $this->mail->Host       = 'smtp.gmail.com';
            $this->mail->SMTPAuth   = true;
            // SMTP Configuration - Tài khoản Gmail để GỬI email (của hệ thống)
            $this->mail->Username   = 'hongdiepbb123@gmail.com'; // Gmail của HỆ THỐNG (để gửi)
            $this->mail->Password   = 'xuxe jyja psnj buss';    // App Password của Gmail HỆ THỐNG
            $this->mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $this->mail->Port       = 587;
            $this->mail->CharSet    = 'UTF-8';
            
            // Default sender - Email hiển thị là người gửi (của hệ thống)
            $this->mail->setFrom('hongdiepbb123@gmail.com', 'BookMind AI');
        } catch (Exception $e) {
            error_log("SMTP setup error: " . $e->getMessage());
        }
    }
    
    public function sendVerificationEmail($to, $subject, $htmlMessage, $recipientName = '') {
        try {
            // Recipients
            $this->mail->clearAddresses();
            $this->mail->addAddress($to, $recipientName);
            
            // Content
            $this->mail->isHTML(true);
            $this->mail->Subject = $subject;
            $this->mail->Body    = $htmlMessage;
            
            // Alternative plain text
            $this->mail->AltBody = strip_tags($htmlMessage);
            
            $this->mail->send();
            return true;
        } catch (Exception $e) {
            error_log("Email send error: " . $this->mail->ErrorInfo);
            return false;
        }
    }
    
    public function sendSimpleEmail($to, $subject, $message, $recipientName = '') {
        try {
            $this->mail->clearAddresses();
            $this->mail->addAddress($to, $recipientName);
            
            $this->mail->isHTML(false);
            $this->mail->Subject = $subject;
            $this->mail->Body    = $message;
            
            $this->mail->send();
            return true;
        } catch (Exception $e) {
            error_log("Email send error: " . $this->mail->ErrorInfo);
            return false;
        }
    }
}

// Helper function for easy usage
function sendEmail($to, $subject, $htmlMessage, $recipientName = '') {
    $emailService = new EmailService();
    return $emailService->sendVerificationEmail($to, $subject, $htmlMessage, $recipientName);
}
?>