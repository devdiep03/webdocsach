<?php
/**
 * Featured Books API
 * GET /api/books/featured.php
 */

header('Content-Type: application/json');

// Include required files
require_once '../../config/database.php';
require_once '../../classes/Book.php';
require_once '../../classes/Helpers.php';

// Only allow GET method
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::error('Method not allowed', 405);
}

try {
    // Initialize database and book
    $database = new Database();
    $db = $database->getConnection();
    $book = new Book($db);

    // Get limit from query parameter
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 6;

    // Get featured books
    $featured_books = $book->getFeatured($limit);

    Response::success([
        'featured_books' => $featured_books,
        'count' => count($featured_books)
    ]);

} catch (Exception $e) {
    Response::error('Server error: ' . $e->getMessage(), 500);
}

?>