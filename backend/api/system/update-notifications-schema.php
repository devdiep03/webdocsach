<?php
/**
 * Database schema update cho notifications table
 * Thêm các cột cần thiết cho automation system
 */

require_once '../../config/database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    echo "Checking notifications table schema...\n";
    
    // Kiểm tra structure hiện tại
    $result = $pdo->query("DESCRIBE notifications");
    $columns = $result->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Current columns:\n";
    foreach ($columns as $column) {
        echo "- {$column['Field']} ({$column['Type']})\n";
    }
    
    $existing_columns = array_column($columns, 'Field');
    
    // Thêm cột status nếu chưa có
    if (!in_array('status', $existing_columns)) {
        echo "\nAdding 'status' column...\n";
        $pdo->exec("ALTER TABLE notifications ADD COLUMN status ENUM('unread', 'read', 'completed') DEFAULT 'unread' AFTER is_read");
        echo "✅ Added 'status' column\n";
    } else {
        echo "\n✅ 'status' column already exists\n";
    }
    
    // Thêm cột related_type và related_id nếu chưa có
    if (!in_array('related_type', $existing_columns)) {
        echo "Adding 'related_type' column...\n";
        $pdo->exec("ALTER TABLE notifications ADD COLUMN related_type VARCHAR(50) NULL AFTER message");
        echo "✅ Added 'related_type' column\n";
    } else {
        echo "✅ 'related_type' column already exists\n";
    }
    
    if (!in_array('related_id', $existing_columns)) {
        echo "Adding 'related_id' column...\n";
        $pdo->exec("ALTER TABLE notifications ADD COLUMN related_id INT NULL AFTER related_type");
        echo "✅ Added 'related_id' column\n";
    } else {
        echo "✅ 'related_id' column already exists\n";
    }
    
    // Update existing records to have status
    echo "\nUpdating existing records...\n";
    $pdo->exec("UPDATE notifications SET status = CASE WHEN is_read = 1 THEN 'completed' ELSE 'unread' END WHERE status IS NULL OR status = ''");
    echo "✅ Updated existing records\n";
    
    // Tạo index để tối ưu performance
    echo "\nCreating indexes...\n";
    try {
        $pdo->exec("CREATE INDEX idx_notifications_user_status ON notifications (user_id, status, created_at)");
        echo "✅ Created performance index\n";
    } catch (PDOException $e) {
        if (strpos($e->getMessage(), 'Duplicate key name') !== false) {
            echo "✅ Performance index already exists\n";
        } else {
            throw $e;
        }
    }
    
    echo "\n🎉 Database schema update completed successfully!\n";
    
} catch (Exception $e) {
    echo "\n❌ Error: " . $e->getMessage() . "\n";
    exit(1);
}
?>