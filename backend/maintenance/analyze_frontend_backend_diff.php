<?php
require_once 'config/Database.php';

$database = new Database();
$conn = $database->getConnection();

// Tìm sách "Tôi Thấy Hoa Vàng Trên Cỏ Xanh"
$stmt = $conn->prepare("SELECT id, title, total_pages FROM books WHERE title LIKE ?");
$title = '%Tôi Thấy Hoa Vàng%';
$stmt->execute([$title]);
$book = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$book) {
    echo "❌ Không tìm thấy sách\n";
    exit;
}

echo "📚 SÁCH: " . $book['title'] . "\n";
echo "🆔 ID: " . $book['id'] . "\n";
echo "📖 Total pages trong DB: " . $book['total_pages'] . "\n\n";

// Lấy chapters và tính chi tiết
$stmt = $conn->prepare("SELECT chapter_number, title, content FROM book_chapters WHERE book_id = ? ORDER BY chapter_number");
$stmt->execute([$book['id']]);
$chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "=== SO SÁNH FRONTEND VS BACKEND ===\n\n";

$totalCalculatedPages = 0;

foreach ($chapters as $chapter) {
    echo "CHAPTER {$chapter['chapter_number']}: {$chapter['title']}\n";
    echo str_repeat("-", 50) . "\n";
    
    // Backend calculation (PHP - như logic hiện tại)
    $wordsBackend = preg_split('/\s+/', trim($chapter['content']), -1, PREG_SPLIT_NO_EMPTY);
    $wordCountBackend = count($wordsBackend);
    $pagesBackend = max(1, ceil($wordCountBackend / 400));
    
    // Frontend simulation (JavaScript logic)
    // JavaScript: content.trim().split(/\s+/).filter(word => word.length > 0)
    $wordsFrontend = preg_split('/\s+/', trim($chapter['content']), -1, PREG_SPLIT_NO_EMPTY);
    $wordCountFrontend = count(array_filter($wordsFrontend, function($word) {
        return strlen(trim($word)) > 0;
    }));
    $pagesFrontend = max(1, ceil($wordCountFrontend / 400));
    
    // OLD PHP method (str_word_count) 
    $wordCountOld = str_word_count($chapter['content']);
    $pagesOld = max(1, ceil($wordCountOld / 400));
    
    echo "📝 Nội dung length: " . strlen($chapter['content']) . " ký tự\n";
    echo "🔤 Backend (preg_split): {$wordCountBackend} từ → {$pagesBackend} trang\n";
    echo "🌐 Frontend (JS simulation): {$wordCountFrontend} từ → {$pagesFrontend} trang\n";  
    echo "⚠️  Old PHP (str_word_count): {$wordCountOld} từ → {$pagesOld} trang\n";
    
    if ($pagesBackend == $pagesFrontend) {
        echo "✅ KHỚP - Backend và Frontend tính giống nhau\n";
    } else {
        echo "❌ KHÔNG KHỚP - Backend: {$pagesBackend}, Frontend: {$pagesFrontend}\n";
        echo "🔍 Chênh lệch từ: " . abs($wordCountBackend - $wordCountFrontend) . "\n";
    }
    
    $totalCalculatedPages += $pagesBackend;
    
    // Sample content để debug
    $preview = substr($chapter['content'], 0, 100);
    echo "📄 Sample: " . $preview . "...\n";
    echo "\n";
}

echo "=== TỔNG KẾT ===\n";
echo "📚 Tổng chapters: " . count($chapters) . "\n";
echo "📖 Tổng trang tính toán: {$totalCalculatedPages}\n";
echo "💾 Total pages trong DB: " . $book['total_pages'] . "\n";

if ($totalCalculatedPages == $book['total_pages']) {
    echo "✅ ĐÚNG - Tổng trang khớp với DB\n";
} else {
    echo "❌ SAI - Không khớp DB (Chênh lệch: " . abs($totalCalculatedPages - $book['total_pages']) . ")\n";
}

echo "\n=== PHÂN TÍCH VẤN ĐỀ ===\n";
if ($totalCalculatedPages == 9 && $book['total_pages'] == 9) {
    echo "🤔 Backend tính đúng 9 trang (3+3+3)\n";
    echo "❓ Nhưng frontend hiển thị 5 trang mỗi chapter?\n";
    echo "🔍 CẦN KIỂM TRA:\n";
    echo "   - API response từ /api/books/chapters.php\n";
    echo "   - Logic hiển thị ở frontend component\n";
    echo "   - Có thể frontend đang dùng giá trị cố định?\n";
} else {
    echo "🔧 Cần sync lại database với logic tính toán\n";
}

$conn = null;
?>