<?php
require_once 'config/database.php';
require_once 'api/helpers/book_helpers.php';

$database = new Database();
$conn = $database->getConnection();

if (!$conn) {
    die("Database connection failed");
}

echo "Updating ALL books with new 400 words/page logic...\n\n";

// Get all books that have chapters
$stmt = $conn->prepare("
    SELECT DISTINCT b.id, b.title, b.total_pages as old_pages
    FROM books b 
    INNER JOIN book_chapters bc ON b.id = bc.book_id
    ORDER BY b.id
");
$stmt->execute();
$books = $stmt->fetchAll(PDO::FETCH_ASSOC);

$updated_count = 0;
$total_count = count($books);

foreach ($books as $book) {
    echo "Processing Book ID {$book['id']}: '{$book['title']}'\n";
    echo "  Old pages: {$book['old_pages']}\n";
    
    // Update book stats
    $result = update_book_stats_after_chapter_change($book['id'], $conn);
    
    if ($result) {
        // Get new page count
        $check_stmt = $conn->prepare("SELECT total_pages FROM books WHERE id = ?");
        $check_stmt->execute([$book['id']]);
        $updated_book = $check_stmt->fetch(PDO::FETCH_ASSOC);
        
        echo "  New pages: {$updated_book['total_pages']}\n";
        echo "  Status: SUCCESS\n\n";
        $updated_count++;
    } else {
        echo "  Status: FAILED\n\n";
    }
}

echo "=== SUMMARY ===\n";
echo "Total books processed: {$total_count}\n";
echo "Successfully updated: {$updated_count}\n";
echo "Failed: " . ($total_count - $updated_count) . "\n";
echo "\nAll books now use 400 words = 1 page calculation!\n";
?>