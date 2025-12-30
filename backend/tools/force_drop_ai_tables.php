<?php
/**
 * XÓA VĨNH VIỄN 8 BẢNG AI KHÔNG CẦN THIẾT
 */

require_once __DIR__ . '/../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $tablesToDrop = [
        'access_logs',
        'ai_audit_logs', 
        'ai_explanations',
        'ai_user_sessions',
        'document_embeddings',
        'search_index',
        'permission_rules',
        'query_performance_logs'
    ];
    
    echo "🗑️ Chuẩn bị xóa 8 bảng AI không cần thiết...\n\n";
    
    foreach ($tablesToDrop as $table) {
        try {
            $pdo->exec("DROP TABLE IF EXISTS `$table`");
            echo "✅ Đã xóa: $table\n";
        } catch (PDOException $e) {
            echo "❌ Lỗi xóa $table: " . $e->getMessage() . "\n";
        }
    }
    
    // Count remaining tables
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = 'webdocsach'");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo "\n📊 Tổng số bảng còn lại: " . $result['count'] . "\n";
    
    if ($result['count'] == 16) {
        echo "✅ HOÀN TẤT: Database đã về đúng 16 bảng!\n";
    } else {
        echo "⚠️ Cảnh báo: Số bảng không đúng (mong đợi 16, hiện tại " . $result['count'] . ")\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>