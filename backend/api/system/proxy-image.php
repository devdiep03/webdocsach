<?php
/**
 * Proxy Image API
 * Tải và hiển thị ảnh từ URL bên ngoài để tránh CORS issues
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    // Lấy URL từ query parameter
    $imageUrl = $_GET['url'] ?? '';
    
    if (empty($imageUrl)) {
        throw new Exception('URL parameter is required');
    }
    
    // Validate URL
    if (!filter_var($imageUrl, FILTER_VALIDATE_URL)) {
        throw new Exception('Invalid URL provided');
    }
    
    // Khởi tạo cURL
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $imageUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_MAXREDIRS, 3);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);
    curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_HEADER, false);
    
    // Thực hiện request
    $imageData = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    $error = curl_error($ch);
    curl_close($ch);
    
    // Kiểm tra lỗi
    if ($error) {
        throw new Exception('cURL error: ' . $error);
    }
    
    if ($httpCode !== 200) {
        throw new Exception('HTTP error: ' . $httpCode);
    }
    
    if (empty($imageData)) {
        throw new Exception('Empty image data');
    }
    
    // Validate content type
    $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    $isValidImage = false;
    
    foreach ($allowedTypes as $type) {
        if (strpos($contentType, $type) !== false) {
            $isValidImage = true;
            break;
        }
    }
    
    if (!$isValidImage) {
        // Nếu không có content-type hợp lệ, thử detect từ dữ liệu
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $detectedType = $finfo->buffer($imageData);
        
        if (in_array($detectedType, $allowedTypes)) {
            $contentType = $detectedType;
            $isValidImage = true;
        }
    }
    
    if (!$isValidImage) {
        throw new Exception('Invalid image type: ' . $contentType);
    }
    
    // Set headers và output ảnh
    header('Content-Type: ' . $contentType);
    header('Content-Length: ' . strlen($imageData));
    header('Cache-Control: public, max-age=3600'); // Cache 1 hour
    header('Expires: ' . gmdate('D, d M Y H:i:s \G\M\T', time() + 3600));
    
    echo $imageData;
    
} catch (Exception $e) {
    // Log lỗi để debug
    error_log("Proxy Image Error: " . $e->getMessage() . " for URL: " . ($imageUrl ?? 'unknown'));
    
    // Trả về ảnh placeholder khi có lỗi
    header('Content-Type: image/svg+xml');
    header('X-Proxy-Error: ' . $e->getMessage()); // Header để debug
    echo '<?xml version="1.0" encoding="UTF-8"?>
<svg width="120" height="160" viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="120" height="160" fill="#F3F4F6"/>
<rect x="20" y="40" width="80" height="4" fill="#9CA4AF"/>
<rect x="20" y="52" width="60" height="4" fill="#9CA4AF"/>
<rect x="20" y="64" width="70" height="4" fill="#9CA4AF"/>
<rect x="20" y="76" width="50" height="4" fill="#9CA4AF"/>
<rect x="20" y="100" width="80" height="32" fill="#E5E7EB"/>
<text x="60" y="120" font-family="Arial" font-size="12" fill="#6B7280" text-anchor="middle">Sách</text>
</svg>';
}
?>