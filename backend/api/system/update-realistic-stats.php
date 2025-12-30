<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

try {
    $pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Dữ liệu thực tế cho các sách phổ biến
    $realistic_data = [
        1 => ['chapters' => 4, 'pages' => 320], // Đắc Nhân Tâm
        2 => ['chapters' => 5, 'pages' => 280], // Tôi Tài Giỏi, Bạn Cũng Thế  
        3 => ['chapters' => 7, 'pages' => 220], // Người Giàu Có Nhất Thành Babylon
        4 => ['chapters' => 4, 'pages' => 350], // Atomic Habits
        5 => ['chapters' => 13, 'pages' => 380], // Nghĩ Giàu Làm Giàu (13 nguyên tắc)
        6 => ['chapters' => 17, 'pages' => 464], // Clean Code
        7 => ['chapters' => 10, 'pages' => 176], // JavaScript: The Good Parts
        8 => ['chapters' => 27, 'pages' => 1152], // Artificial Intelligence: A Modern Approach
        9 => ['chapters' => 20, 'pages' => 560], // Python Crash Course
        10 => ['chapters' => 15, 'pages' => 240], // React Handbook
        11 => ['chapters' => 20, 'pages' => 512], // Sapiens: Lược Sử Loài Người
        12 => ['chapters' => 21, 'pages' => 450], // 21 Bài Học Cho Thế Kỷ 21
        13 => ['chapters' => 12, 'pages' => 160], // Dế Mèn Phiêu Lưu Ký
        14 => ['chapters' => 6, 'pages' => 120], // Truyện Kiều (Bản thiếu nhi)
        15 => ['chapters' => 8, 'pages' => 280], // Tắt Đèn
        16 => ['chapters' => 7, 'pages' => 308], // Tuần Làm Việc 4 Giờ
        17 => ['chapters' => 6, 'pages' => 320], // Số Đỏ
        18 => ['chapters' => 12, 'pages' => 420], // Node.js Design Patterns
        19 => ['chapters' => 22, 'pages' => 480], // Kinh Tế Học Vi Mô
        20 => ['chapters' => 15, 'pages' => 360], // Chiến Lược Đầu Tư Chứng Khoán
    ];
    
    $updated_count = 0;
    
    // Cập nhật từng sách
    foreach ($realistic_data as $book_id => $data) {
        $stmt = $pdo->prepare("
            UPDATE books 
            SET chapters = ?, total_pages = ?, updated_at = NOW()
            WHERE id = ? AND is_active = 1
        ");
        
        $result = $stmt->execute([$data['chapters'], $data['pages'], $book_id]);
        
        if ($result && $stmt->rowCount() > 0) {
            $updated_count++;
            echo "✅ Cập nhật sách ID {$book_id}: {$data['chapters']} chương, {$data['pages']} trang\n";
        }
    }
    
    // Kiểm tra kết quả
    $check_stmt = $pdo->query("
        SELECT 
            SUM(chapters) as total_chapters,
            SUM(total_pages) as total_pages,
            COUNT(*) as total_books
        FROM books 
        WHERE is_active = 1
    ");
    
    $totals = $check_stmt->fetch(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'message' => "Đã cập nhật {$updated_count} sách với dữ liệu thực tế",
        'updated_books' => $updated_count,
        'totals' => $totals,
        'details' => array_map(function($book_id, $data) {
            return [
                'book_id' => $book_id,
                'chapters' => $data['chapters'],
                'pages' => $data['pages']
            ];
        }, array_keys($realistic_data), array_values($realistic_data))
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>