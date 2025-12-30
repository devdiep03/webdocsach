<?php
// Simple book deletion API - Hard delete only
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle DELETE
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Only DELETE method allowed']);
    exit;
}

try {
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['id'])) {
        throw new Exception('Missing book ID');
    }
    
    $bookId = (int)$input['id'];
    
    if ($bookId <= 0) {
        throw new Exception('Invalid book ID');
    }
    
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Check if book exists
    $checkStmt = $pdo->prepare("SELECT title FROM books WHERE id = ?");
    $checkStmt->execute([$bookId]);
    $book = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$book) {
        throw new Exception("Book with ID $bookId not found");
    }
    
    // DELETE the book - hard delete
    $deleteStmt = $pdo->prepare("DELETE FROM books WHERE id = ?");
    $deleteStmt->execute([$bookId]);
    
    $rowsDeleted = $deleteStmt->rowCount();
    
    if ($rowsDeleted === 0) {
        throw new Exception("Failed to delete book");
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'message' => 'Book deleted successfully',
        'deleted_book' => $book['title'],
        'rows_deleted' => $rowsDeleted
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>