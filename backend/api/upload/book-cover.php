<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Only POST method allowed']);
    exit();
}

try {
    // Kiểm tra file upload
    if (!isset($_FILES['coverImage'])) {
        throw new Exception('No cover image uploaded');
    }

    $file = $_FILES['coverImage'];
    
    // Validate file
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('File upload error: ' . $file['error']);
    }

    // Get file info
    $originalName = $file['name'];
    $tmpName = $file['tmp_name'];
    $fileSize = $file['size'];
    $fileExtension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

    // Validate file type
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
    if (!in_array($fileExtension, $allowedExtensions)) {
        throw new Exception('Invalid file type. Allowed: jpg, jpeg, png, webp');
    }

    // Validate file size (max 5MB)
    $maxSize = 5 * 1024 * 1024; // 5MB
    if ($fileSize > $maxSize) {
        throw new Exception('File too large. Maximum size: 5MB');
    }

    // Create covers directory
    $uploadsDir = '../../uploads/covers/';
    if (!file_exists($uploadsDir)) {
        mkdir($uploadsDir, 0755, true);
    }

    // Generate unique filename
    $newFileName = 'book_' . uniqid() . '_' . time() . '.' . $fileExtension;
    $uploadPath = $uploadsDir . $newFileName;
    
    // Move uploaded file
    if (!move_uploaded_file($tmpName, $uploadPath)) {
        throw new Exception('Failed to move uploaded file');
    }

    // Return success with full URL
    $baseUrl = "http://localhost/webdocsach/backend/uploads/covers/";
    $fullUrl = $baseUrl . $newFileName;

    echo json_encode([
        'success' => true,
        'message' => 'Cover image uploaded successfully',
        'data' => [
            'filename' => $newFileName,
            'url' => $fullUrl,
            'size' => $fileSize
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>