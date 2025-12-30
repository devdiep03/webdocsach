<?php
/**
 * Verify total_pages calculation for all books
 */

require_once __DIR__ . '/config/Database.php';

function calculateChapterPages($content) {
    if (empty($content)) return 1;
    
    // MATCH FRONTEND LOGIC EXACTLY (JavaScript split method)
    $WORDS_PER_PAGE = 400;
    
    // Use same logic as frontend: split by whitespace
    $words = preg_split('/\s+/', trim($content));
    $words = array_filter($words, function($word) { return strlen($word) > 0; });
    $wordCount = count($words);
    
    return max(1, ceil($wordCount / $WORDS_PER_PAGE));
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    echo "=== VERIFICATION: Total Pages = Sum of Chapter Pages ===\n\n";
    
    // Get all books
    $stmt = $pdo->query("SELECT id, title, total_pages FROM books ORDER BY id");
    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($books as $book) {
        echo "📚 {$book['title']} (ID: {$book['id']})\n";
        echo "Database total_pages: {$book['total_pages']}\n";
        
        // Get chapters
        $chapterStmt = $pdo->prepare("SELECT title, content FROM book_chapters WHERE book_id = ? ORDER BY id");
        $chapterStmt->execute([$book['id']]);
        $chapters = $chapterStmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($chapters)) {
            echo "  ❌ No chapters found\n\n";
            continue;
        }
        
        $calculatedTotal = 0;
        echo "  Chapters breakdown:\n";
        
        foreach ($chapters as $index => $chapter) {
            $chapterPages = calculateChapterPages($chapter['content']);
            $calculatedTotal += $chapterPages;
            
            echo "    Chapter " . ($index + 1) . ": {$chapter['title']}\n";
            echo "      Content: " . strlen($chapter['content']) . " chars → $chapterPages pages\n";
        }
        
        echo "  → Calculated total: $calculatedTotal pages\n";
        
        if ($calculatedTotal == $book['total_pages']) {
            echo "  ✅ CORRECT: Database matches calculation\n";
        } else {
            echo "  ❌ MISMATCH: Database ({$book['total_pages']}) ≠ Calculated ($calculatedTotal)\n";
        }
        
        echo "\n";
    }
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>