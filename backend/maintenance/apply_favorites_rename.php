<?php
/**
 * Apply database table rename from bookmarks to favorites
 * Date: 2025-11-14
 */

require_once __DIR__ . '/config/Database.php';

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    echo "Starting database table rename process...\n\n";
    
    // 1. Check current tables
    echo "Current tables containing 'bookmark' or 'favorite':\n";
    $stmt = $pdo->query("SHOW TABLES LIKE '%bookmark%'");
    $bookmarkTables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    foreach ($bookmarkTables as $table) {
        echo "- $table\n";
    }
    
    $stmt = $pdo->query("SHOW TABLES LIKE '%favorite%'");
    $favoriteTables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    foreach ($favoriteTables as $table) {
        echo "- $table\n";
    }
    echo "\n";
    
    // 2. Rename bookmarks to favorites
    if (in_array('bookmarks', $bookmarkTables)) {
        echo "Renaming 'bookmarks' table to 'favorites'...\n";
        $pdo->exec("RENAME TABLE `bookmarks` TO `favorites`");
        echo "✅ Successfully renamed 'bookmarks' to 'favorites'\n\n";
    } else {
        echo "❌ Table 'bookmarks' not found or already renamed\n\n";
    }
    
    // 3. Rename user_bookmarks to user_favorites
    if (in_array('user_bookmarks', $bookmarkTables)) {
        echo "Renaming 'user_bookmarks' table to 'user_favorites'...\n";
        $pdo->exec("RENAME TABLE `user_bookmarks` TO `user_favorites`");
        echo "✅ Successfully renamed 'user_bookmarks' to 'user_favorites'\n\n";
    } else {
        echo "❌ Table 'user_bookmarks' not found or already renamed\n\n";
    }
    
    // 4. Verify the results
    echo "Final verification - Tables after rename:\n";
    $stmt = $pdo->query("SHOW TABLES LIKE '%favorite%'");
    $finalTables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    foreach ($finalTables as $table) {
        echo "✅ $table\n";
    }
    
    echo "\n🎉 Database rename completed successfully!\n";
    
} catch (Exception $e) {
    echo "❌ Error during database rename: " . $e->getMessage() . "\n";
    exit(1);
}
?>