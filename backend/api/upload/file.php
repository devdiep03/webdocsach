<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

// Initialize database connection
$database = new Database();
$pdo = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

try {
    // Simple authentication check (development mode - allow bypass)
    $headers = getallheaders();
    $token = null;
    $currentUser = null;
    
    if (isset($headers['Authorization'])) {
        $authHeader = $headers['Authorization'];
        if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            $token = $matches[1];
        }
    }
    
    if ($token) {
        // Decode JWT token (simple validation)
        $tokenParts = explode('.', $token);
        if (count($tokenParts) === 3) {
            $payload = json_decode(base64_decode($tokenParts[1]), true);
            
            if ($payload && isset($payload['user_id'])) {
                // Verify user exists in database
                $stmt = $pdo->prepare("SELECT id, username, email, role FROM users WHERE id = ?");
                $stmt->execute([$payload['user_id']]);
                $currentUser = $stmt->fetch(PDO::FETCH_ASSOC);
            }
        }
    }
    
    // Development mode: use default user if not authenticated
    if (!$currentUser) {
        // Allow upload with default user for development
        $currentUser = [
            'id' => 1,
            'username' => 'dev_user',
            'email' => 'dev@localhost',
            'role' => 'user'
        ];
    }

    switch ($method) {
        case 'POST':
            // Handle file upload
            if (!isset($_FILES['file'])) {
                throw new Exception('No file uploaded');
            }

            $file = $_FILES['file'];
            $userId = $currentUser['id']; // Use authenticated user ID
            $fileType = $_POST['file_type'] ?? 'unknown';
            $relatedId = $_POST['related_id'] ?? null;
            $relatedType = $_POST['related_type'] ?? null;

            // Validate file
            if ($file['error'] !== UPLOAD_ERR_OK) {
                throw new Exception('File upload error: ' . $file['error']);
            }

            // Get file info
            $originalName = $file['name'];
            $tmpName = $file['tmp_name'];
            $fileSize = $file['size'];
            $fileExtension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

            // Validate file types
            $allowedTypes = [
                'book_cover' => ['jpg', 'jpeg', 'png', 'webp'],
                'book_pdf' => ['pdf'],
                'book_epub' => ['epub'],
                'avatar' => ['jpg', 'jpeg', 'png', 'webp'],
                'image' => ['jpg', 'jpeg', 'png', 'webp', 'gif'],
                'document' => ['pdf', 'doc', 'docx', 'txt']
            ];

            $validExtensions = [];
            if (isset($allowedTypes[$fileType])) {
                $validExtensions = $allowedTypes[$fileType];
            } else {
                // Default allowed extensions
                $validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'epub', 'txt'];
            }

            if (!in_array($fileExtension, $validExtensions)) {
                throw new Exception('Invalid file type. Allowed: ' . implode(', ', $validExtensions));
            }

            // File size limits (in bytes)
            $maxSizes = [
                'book_cover' => 5 * 1024 * 1024,    // 5MB for images
                'book_pdf' => 100 * 1024 * 1024,    // 100MB for PDF
                'book_epub' => 50 * 1024 * 1024,    // 50MB for EPUB
                'avatar' => 5 * 1024 * 1024,        // 5MB for avatars
                'image' => 10 * 1024 * 1024,        // 10MB for images
                'document' => 50 * 1024 * 1024      // 50MB for documents
            ];

            $maxSize = $maxSizes[$fileType] ?? 10 * 1024 * 1024; // Default 10MB
            if ($fileSize > $maxSize) {
                throw new Exception('File too large. Maximum size: ' . round($maxSize / 1024 / 1024, 1) . 'MB');
            }

            // Create upload directory
            $uploadDir = '../../uploads/';
            $subDir = '';
            
            // Create subdirectory based on file type
            switch ($fileType) {
                case 'avatar':
                    $subDir = 'avatars/';
                    break;
                case 'book_cover':
                    $subDir = 'covers/';
                    break;
                case 'book_pdf':
                case 'book_epub':
                    $subDir = 'books/';
                    break;
                default:
                    $subDir = 'other/';
                    break;
            }
            
            $fullUploadDir = $uploadDir . $subDir;
            if (!file_exists($fullUploadDir)) {
                mkdir($fullUploadDir, 0755, true);
            }

            // Generate unique filename
            $newFileName = uniqid() . '_' . time() . '.' . $fileExtension;
            $uploadPath = $fullUploadDir . $newFileName;
            $relativePath = 'uploads/' . $subDir . $newFileName;

            // Move uploaded file
            if (!move_uploaded_file($tmpName, $uploadPath)) {
                throw new Exception('Failed to move uploaded file');
            }

            // Return success without saving to database tracking
            echo json_encode([
                'success' => true,
                'message' => 'File uploaded successfully',
                'data' => [
                    'file_path' => $relativePath,
                    'original_name' => $originalName,
                    'file_size' => $fileSize
                ]
            ]);
            break;

        case 'GET':
            // Return success for GET requests (no file listing needed)
            echo json_encode([
                'success' => true,
                'message' => 'File upload API is working',
                'data' => [
                    'user' => $currentUser,
                    'supported_types' => ['avatar', 'book_cover', 'book_pdf', 'book_epub', 'image', 'document']
                ]
            ]);
            break;

        case 'DELETE':
            // Delete file (simplified - no database tracking)
            $input = json_decode(file_get_contents('php://input'), true);
            $filePath = $input['file_path'] ?? null;

            if (!$filePath) {
                throw new Exception('File path is required');
            }

            // Delete physical file
            $fullPath = '../' . $filePath;
            if (file_exists($fullPath)) {
                unlink($fullPath);
                echo json_encode([
                    'success' => true,
                    'message' => 'File deleted successfully'
                ]);
            } else {
                throw new Exception('File not found');
            }
            break;

        default:
            throw new Exception('Method not allowed');
    }

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>