<?php
/**
 * Sync total_pages từ tổng pages của tất cả chapters
 * Formula: Sum all chapter pages = total book pages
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
    
    echo "=== SYNC TOTAL PAGES FROM CHAPTERS ===\n\n";
    
    // Get all books with their chapters
    $stmt = $pdo->query("
        SELECT DISTINCT b.id, b.title, b.total_pages as current_total_pages
        FROM books b
        LEFT JOIN book_chapters bc ON b.id = bc.book_id
        ORDER BY b.id
    ");
    
    $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($books as $book) {
        echo "Processing: {$book['title']} (ID: {$book['id']})\n";
        echo "Current total_pages: {$book['current_total_pages']}\n";
        
        // Get all chapters for this book
        $chapterStmt = $pdo->prepare("
            SELECT id, title, content 
            FROM book_chapters 
            WHERE book_id = ? 
            ORDER BY id
        ");
        $chapterStmt->execute([$book['id']]);
        $chapters = $chapterStmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($chapters)) {
            echo "  → No chapters found, keeping current total_pages\n\n";
            continue;
        }
        
        $totalCalculatedPages = 0;
        echo "  Chapters analysis:\n";
        
        foreach ($chapters as $index => $chapter) {
            $chapterPages = calculateChapterPages($chapter['content']);
            $totalCalculatedPages += $chapterPages;
            
            echo "    Chapter " . ($index + 1) . ": {$chapter['title']}\n";
            echo "      Content length: " . strlen($chapter['content']) . " chars\n";
            echo "      Calculated pages: $chapterPages\n";
        }
        
        echo "  → Calculated total pages: $totalCalculatedPages\n";
        
        if ($totalCalculatedPages != $book['current_total_pages']) {
            // Update database
            $updateStmt = $pdo->prepare("UPDATE books SET total_pages = ? WHERE id = ?");
            $updateStmt->execute([$totalCalculatedPages, $book['id']]);
            
            echo "  ✅ Updated: {$book['current_total_pages']} → $totalCalculatedPages pages\n";
        } else {
            echo "  ✓ Already correct\n";
        }
        
        echo "\n";
    }
    
    echo "🎉 Sync completed!\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>