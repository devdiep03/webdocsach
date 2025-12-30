<?php
header('Access-Control-Allow-Origin: http://localhost:5176');
header('Access-Control-Allow-Methods: POST, GET, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../../classes/Helpers.php';

try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Validate token
    $token_data = JWT::validateToken();
    if (!$token_data) {
        Response::error('Unauthorized', 401);
    }

    $user_id = $token_data->user_id;
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        // Get user's bookmarks
        $stmt = $pdo->prepare("
            SELECT b.*, bm.created_at as bookmarked_at 
            FROM favorites bm 
            JOIN books b ON bm.book_id = b.id 
            WHERE bm.user_id = ? 
            ORDER BY bm.created_at DESC
        ");
        $stmt->execute([$user_id]);
        $bookmarks = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Response::success($bookmarks);

    } elseif ($method === 'POST') {
        // Add bookmark
        $input = json_decode(file_get_contents('php://input'), true);
        $book_id = $input['book_id'] ?? null;

        if (!$book_id) {
            Response::error('Book ID is required', 400);
        }

        // Check if already bookmarked
        $stmt = $pdo->prepare("SELECT id FROM favorites WHERE user_id = ? AND book_id = ?");
        $stmt->execute([$user_id, $book_id]);
        if ($stmt->fetch()) {
            Response::error('Book already bookmarked', 400);
        }

        // Add bookmark
        $stmt = $pdo->prepare("INSERT INTO favorites (user_id, book_id, created_at) VALUES (?, ?, NOW())");
        $stmt->execute([$user_id, $book_id]);

        Response::success(['message' => 'Book bookmarked successfully']);

    } elseif ($method === 'DELETE') {
        // Remove bookmark
        $book_id = $_GET['book_id'] ?? null;

        if (!$book_id) {
            Response::error('Book ID is required', 400);
        }

        $stmt = $pdo->prepare("DELETE FROM favorites WHERE user_id = ? AND book_id = ?");
        $result = $stmt->execute([$user_id, $book_id]);

        if ($stmt->rowCount() > 0) {
            Response::success(['message' => 'Bookmark removed successfully']);
        } else {
            Response::error('Bookmark not found', 404);
        }
    }

} catch (Exception $e) {
    Response::error('Server error: ' . $e->getMessage(), 500);
}
?>