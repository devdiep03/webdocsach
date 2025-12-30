<?php
require_once __DIR__ . '/../config/database.php';

$pdo = (new Database())->getConnection();

echo "=== ĐỒNG BỘ READING SESSIONS CHO CÁC SÁCH ĐANG ĐỌC ===\n\n";

try {
    // Step 1: Kiểm tra trước khi sync
    echo "1️⃣ KIỂM TRA TRƯỚC KHI SYNC:\n";
    
    $checkStmt = $pdo->query("
        SELECT 
            pl.id as library_id,
            pl.user_id,
            pl.book_id,
            b.title,
            pl.status,
            rs.id as session_id,
            rs.current_page
        FROM personal_library pl
        LEFT JOIN books b ON pl.book_id = b.id
        LEFT JOIN reading_sessions rs ON pl.user_id = rs.user_id AND pl.book_id = rs.book_id
        WHERE pl.status = 'reading'
        ORDER BY pl.user_id, pl.book_id
    ");
    
    $results = $checkStmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "   📚 Tổng số sách có status 'reading': " . count($results) . "\n\n";
    
    $needSync = [];
    $hasSession = [];
    
    foreach ($results as $row) {
        if ($row['session_id']) {
            $hasSession[] = $row;
            echo "   ✅ User {$row['user_id']} - Book {$row['book_id']} ({$row['title']}): Đã có session (trang {$row['current_page']})\n";
        } else {
            $needSync[] = $row;
            echo "   ❌ User {$row['user_id']} - Book {$row['book_id']} ({$row['title']}): CHƯA có session\n";
        }
    }
    
    echo "\n   📊 Thống kê:\n";
    echo "      • Đã có session: " . count($hasSession) . "\n";
    echo "      • Cần tạo session: " . count($needSync) . "\n\n";
    
    if (empty($needSync)) {
        echo "✅ HOÀN THÀNH - Tất cả sách đang đọc đều đã có reading session!\n";
        exit(0);
    }
    
    // Step 2: Thực hiện sync
    echo "2️⃣ TẠO READING SESSIONS:\n";
    
    $insertStmt = $pdo->prepare("
        INSERT INTO reading_sessions 
            (user_id, book_id, current_page, progress_percentage, reading_time_minutes, created_at, updated_at)
        VALUES 
            (:user_id, :book_id, :current_page, :progress_percentage, :reading_time_minutes, NOW(), NOW())
    ");
    
    $created = 0;
    $errors = 0;
    
    foreach ($needSync as $row) {
        try {
            // Lấy total_pages của book
            $bookStmt = $pdo->prepare("SELECT total_pages FROM books WHERE id = ?");
            $bookStmt->execute([$row['book_id']]);
            $bookData = $bookStmt->fetch(PDO::FETCH_ASSOC);
            $totalPages = $bookData['total_pages'] ?? 100;
            
            // Tính progress_percentage (bắt đầu từ trang 1)
            $currentPage = 1;
            $progressPercentage = round(($currentPage / $totalPages) * 100, 2);
            
            $insertStmt->execute([
                ':user_id' => $row['user_id'],
                ':book_id' => $row['book_id'],
                ':current_page' => $currentPage,
                ':progress_percentage' => $progressPercentage,
                ':reading_time_minutes' => 0
            ]);
            
            echo "   ✅ Created session: User {$row['user_id']} - Book {$row['book_id']} ({$row['title']}) - Page {$currentPage}/{$totalPages} ({$progressPercentage}%)\n";
            $created++;
            
        } catch (PDOException $e) {
            echo "   ❌ Error creating session for User {$row['user_id']} - Book {$row['book_id']}: {$e->getMessage()}\n";
            $errors++;
        }
    }
    
    echo "\n3️⃣ KẾT QUẢ:\n";
    echo "   • Sessions đã tạo: {$created}\n";
    echo "   • Lỗi: {$errors}\n\n";
    
    // Step 3: Verify after sync
    echo "4️⃣ XÁC MINH SAU KHI SYNC:\n";
    
    $verifyStmt = $pdo->query("
        SELECT 
            pl.user_id,
            COUNT(*) as total,
            COUNT(rs.id) as with_session
        FROM personal_library pl
        LEFT JOIN reading_sessions rs ON pl.user_id = rs.user_id AND pl.book_id = rs.book_id
        WHERE pl.status = 'reading'
        GROUP BY pl.user_id
    ");
    
    $verifyResults = $verifyStmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($verifyResults as $user) {
        $allHaveSession = $user['total'] == $user['with_session'];
        $icon = $allHaveSession ? '✅' : '⚠️';
        echo "   {$icon} User {$user['user_id']}: {$user['with_session']}/{$user['total']} sách có session\n";
    }
    
    echo "\n✅ HOÀN THÀNH ĐỒNG BỘ!\n";
    
} catch (PDOException $e) {
    echo "\n❌ LỖI: " . $e->getMessage() . "\n";
    exit(1);
}
