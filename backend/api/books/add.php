<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Xử lý preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

try {
    // Database connection
    $host = 'localhost';
    $dbname = 'webdocsach';
    $username = 'root';
    $password = '';
    
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Lấy dữ liệu từ request
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid JSON data');
    }
    
    // Validate dữ liệu
    if (empty($input['title']) || empty($input['description'])) {
        throw new Exception('Title và description là bắt buộc');
    }
    
    // Chuẩn bị dữ liệu
    $title = trim($input['title']);
    $description = trim($input['description']);
    $content = trim($input['content'] ?? '');
    $content_type = $input['content_type'] ?? 'text';
    $category = trim($input['category'] ?? 'Chưa phân loại');
    $author = trim($input['author'] ?? 'Tác giả không xác định');
    
    // Insert vào database
    $sql = "INSERT INTO books (title, author, description, content, category_name, content_type, created_at, updated_at, status) 
            VALUES (:title, :author, :description, :content, :category, :content_type, NOW(), NOW(), 'active')";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':title' => $title,
        ':author' => $author,
        ':description' => $description,
        ':content' => $content,
        ':category' => $category,
        ':content_type' => $content_type
    ]);
    
    $bookId = $pdo->lastInsertId();
    
    // Trả về kết quả thành công
    echo json_encode([
        'success' => true,
        'message' => 'Thêm sách thành công',
        'data' => [
            'book_id' => $bookId,
            'title' => $title,
            'author' => $author,
            'description' => $description,
            'category' => $category
        ]
    ]);
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>