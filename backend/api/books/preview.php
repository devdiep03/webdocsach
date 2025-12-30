<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") exit(0);
require_once "../../config/database.php";
try {
    $book_id = $_GET["book_id"] ?? null;
    if (!$book_id) { 
        echo json_encode(["success" => false, "error" => "Book ID required"]); 
        exit; 
    }
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Get book details
    $stmt = $pdo->prepare("SELECT * FROM books WHERE id = ? AND is_active = 1");
    $stmt->execute([$book_id]);
    $book = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$book) { 
        echo json_encode(["success" => false, "error" => "Book not found"]); 
        exit; 
    }
    
    // Get chapters for preview
    $stmt = $pdo->prepare("SELECT chapter_number, title, content FROM book_chapters WHERE book_id = ? ORDER BY chapter_number ASC LIMIT 3");
    $stmt->execute([$book_id]);
    $chapters = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Create preview pages
    $preview_pages = [];
    
    // Page 1: Book introduction
    $description = $book["description"] ?: "Cuốn sách tuyệt vời đang chờ bạn khám phá.";
    
    // Safely truncate UTF-8 description
    $description_max = 400;
    if (mb_strlen($description) > $description_max) {
        $description_preview = mb_substr($description, 0, $description_max);
        // Find the last complete word
        $last_space = mb_strrpos($description_preview, ' ');
        if ($last_space !== false && $last_space > ($description_max - 50)) {
            $description_preview = mb_substr($description_preview, 0, $last_space);
        }
        $description_preview .= "...";
    } else {
        $description_preview = $description;
    }
    
    $preview_pages[] = [
        "page" => 1,
        "content" => "<div class='preview-page'>
                        <h1 style='color: #1f2937; font-size: 2rem; font-weight: bold; margin-bottom: 1rem;'>" . htmlspecialchars($book["title"]) . "</h1>
                        <p style='color: #6b7280; font-size: 1.1rem; margin-bottom: 1.5rem;'><strong>Tác giả:</strong> " . htmlspecialchars($book["author"]) . "</p>
                        <hr style='margin: 1.5rem 0; border: 1px solid #e5e7eb;'>
                        <h2 style='color: #374151; font-size: 1.5rem; font-weight: 600; margin-bottom: 1rem;'>Giới thiệu</h2>
                        <p style='color: #4b5563; line-height: 1.6; font-size: 1rem;'>" . htmlspecialchars($description_preview) . "</p>
                      </div>"
    ];
    
    // Add chapter previews
    $page_num = 2;
    foreach ($chapters as $chapter) {
        if ($page_num > 4) break; // Limit to 4 pages total
        
        $content = strip_tags($chapter["content"]);
        
        // Safely truncate UTF-8 text without breaking multibyte characters
        $max_length = 600;
        if (mb_strlen($content) > $max_length) {
            $preview_content = mb_substr($content, 0, $max_length);
            // Find the last complete word
            $last_space = mb_strrpos($preview_content, ' ');
            if ($last_space !== false && $last_space > ($max_length - 50)) {
                $preview_content = mb_substr($preview_content, 0, $last_space);
            }
            $preview_content .= "...";
        } else {
            $preview_content = $content;
        }
        
        $preview_pages[] = [
            "page" => $page_num,
            "content" => "<div class='preview-page'>
                            <h2 style='color: #1f2937; font-size: 1.5rem; font-weight: 600; margin-bottom: 1rem;'>" . htmlspecialchars($chapter["title"]) . "</h2>
                            <p style='color: #4b5563; line-height: 1.7; font-size: 1rem; margin-bottom: 1.5rem;'>" . htmlspecialchars($preview_content) . "</p>
                            <p style='color: #9ca3af; font-style: italic; font-size: 0.9rem;'>Để đọc tiếp nội dung đầy đủ của chương này, hãy bắt đầu đọc sách!</p>
                          </div>"
        ];
        $page_num++;
    }
    
    // Final page
    if (!empty($chapters)) {
        $preview_pages[] = [
            "page" => $page_num,
            "content" => "<div class='preview-page text-center'>
                            <h2 style='color: #1f2937; font-size: 1.8rem; font-weight: bold; margin-bottom: 1rem;'>🎉 Kết thúc Preview</h2>
                            <p style='color: #4b5563; font-size: 1.1rem; margin-bottom: 1rem;'>Bạn đã xem qua phần preview của cuốn sách <strong>\"" . htmlspecialchars($book["title"]) . "\"</strong>.</p>
                            <p style='color: #6b7280; font-style: italic; margin-bottom: 2rem;'>Đây chỉ là một phần nhỏ của cuốn sách. Để khám phá toàn bộ nội dung và những chương thú vị khác, hãy bắt đầu đọc ngay!</p>
                            <div style='background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; margin-top: 20px;'>
                                <h3 style='margin-bottom: 10px; font-size: 1.2rem;'>📚 Sẵn sàng đọc toàn bộ?</h3>
                                <p style='margin: 0; font-size: 1rem;'>Bấm 'Bắt đầu đọc' để tiếp tục hành trình khám phá!</p>
                            </div>
                          </div>"
        ];
    }
    
    // Calculate actual pages from chapters content
    $calculated_pages = 0;
    $WORDS_PER_PAGE = 400;
    
    if (!empty($chapters)) {
        foreach ($chapters as $chapter) {
            if (!empty($chapter["content"])) {
                $words = str_word_count(strip_tags($chapter["content"]));
                $pages_in_chapter = max(1, ceil($words / $WORDS_PER_PAGE));
                $calculated_pages += $pages_in_chapter;
            } else {
                $calculated_pages += 1; // Empty chapter = 1 page
            }
        }
    }
    
    // Sử dụng total_pages từ database (đã được cập nhật đúng)
    $actual_total_pages = (int)$book["total_pages"] > 0 ? (int)$book["total_pages"] : $calculated_pages;
    
    echo json_encode([
        "success" => true, 
        "book" => [
            "id" => $book["id"], 
            "title" => $book["title"], 
            "author" => $book["author"],
            "cover_image_url" => $book["cover_image_url"]
        ], 
        "preview_pages" => $preview_pages, 
        "total_pages" => count($preview_pages), // Use actual preview pages count
        "preview_pages_count" => count($preview_pages),
        "has_real_content" => !empty($chapters),
        "calculated_from_chapters" => $calculated_pages > 0
    ]);
    
} catch (Exception $e) {
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>