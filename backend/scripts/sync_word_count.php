<?php
require_once 'config/Database.php';

$database = new Database();
$conn = $database->getConnection();

echo "=== SYNC WORD_COUNT IN DATABASE ===\n\n";

// Lấy tất cả chapters
$stmt = $conn->prepare("SELECT id, chapter_number, title, content, word_count FROM book_chapters ORDER BY id");
$stmt->execute();
$chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);

$updateStmt = $conn->prepare("UPDATE book_chapters SET word_count = ? WHERE id = ?");

$totalUpdated = 0;

foreach ($chapters as $chapter) {
    // Tính word count mới (giống như frontend JavaScript)
    $words = preg_split('/\s+/', trim($chapter['content']), -1, PREG_SPLIT_NO_EMPTY);
    $newWordCount = count($words);
    $oldWordCount = intval($chapter['word_count']);
    
    if ($newWordCount != $oldWordCount) {
        // Update database
        $updateStmt->execute([$newWordCount, $chapter['id']]);
        
        echo "Chapter {$chapter['chapter_number']}: \"{$chapter['title']}\"\n";
        echo "  Old: {$oldWordCount} words → New: {$newWordCount} words\n";
        echo "  Pages: " . max(1, ceil($newWordCount / 400)) . " trang\n\n";
        
        $totalUpdated++;
    }
}

echo "=== SUMMARY ===\n";
echo "Total chapters updated: {$totalUpdated}\n";
echo "✅ Database word_count field synchronized with frontend logic!\n";

$conn = null;
?>