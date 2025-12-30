<?php
// remove-from-library.php - API xóa sách khỏi thư viện user
mb_internal_encoding('UTF-8');
mb_http_output('UTF-8');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

try {
    // Khởi tạo database connection
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!$pdo) {
        throw new Exception("Database connection failed");
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        echo json_encode([
            'success' => false,
            'message' => 'Only POST method allowed'
        ]);
        exit;
    }

    // Lấy dữ liệu từ request
    $input = json_decode(file_get_contents('php://input'), true);
    
    $user_id = $input['user_id'] ?? null;
    $book_id = $input['book_id'] ?? null;
    
    if (!$user_id || !$book_id) {
        echo json_encode([
            'success' => false,
            'message' => 'User ID và Book ID là bắt buộc'
        ]);
        exit;
    }

    // Xóa sách khỏi thư viện personal_library
    $deleteQuery = "DELETE FROM personal_library WHERE user_id = :user_id AND book_id = :book_id";
    $deleteStmt = $pdo->prepare($deleteQuery);
    $deleteStmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $deleteStmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
    $deleteStmt->execute();
    $personalLibraryDeleted = $deleteStmt->rowCount();

    // Xóa sách khỏi favorites (danh sách yêu thích)
    $deleteBookmarksQuery = "DELETE FROM favorites WHERE user_id = :user_id AND book_id = :book_id";
    $bookmarksStmt = $pdo->prepare($deleteBookmarksQuery);
    $bookmarksStmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
    $bookmarksStmt->bindParam(':book_id', $book_id, PDO::PARAM_INT);
    $bookmarksStmt->execute();
    $favoritesDeleted = $bookmarksStmt->rowCount();

    // Thành công nếu xóa được ít nhất 1 bản ghi từ bất kỳ bảng nào
    if ($personalLibraryDeleted > 0 || $favoritesDeleted > 0) {
        echo json_encode([
            'success' => true,
            'message' => 'Đã xóa sách khỏi thư viện thành công',
            'details' => [
                'personal_library_deleted' => $personalLibraryDeleted,
                'favorites_deleted' => $favoritesDeleted
            ]
        ]);
    } else {
        // Nếu không có gì bị xóa, có nghĩa là sách không tồn tại trong cả 2 bảng
        echo json_encode([
            'success' => false,
            'message' => 'Sách không có trong thư viện hoặc danh sách yêu thích của bạn'
        ]);
    }

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>