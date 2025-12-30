<?php
// sync-book-status.php - Sync trạng thái của một cuốn sách cụ thể
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../../config/database.php';

// Get parameters
$user_id = intval($_GET['user_id'] ?? 0);
$book_id = intval($_GET['book_id'] ?? 0);

if (!$user_id || !$book_id) {
    echo json_encode([
        'success' => false,
        'error' => 'Missing user_id or book_id parameter'
    ]);
    exit;
}

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Get current reading progress for this book
    $progress_query = "
        SELECT 
            rs.current_page,
            rs.progress_percentage as rs_progress,
            rs.reading_time_minutes,
            rs.last_read_at,
            b.id as book_id,
            b.title,
            b.total_pages,
            -- Calculate correct progress from current page
            CASE 
                WHEN b.total_pages > 0 THEN 
                    ROUND((rs.current_page * 100.0) / b.total_pages, 2)
                ELSE 0
            END as calculated_progress
        FROM reading_sessions rs
        JOIN books b ON rs.book_id = b.id
        WHERE rs.user_id = :user_id AND rs.book_id = :book_id
        ORDER BY rs.last_read_at DESC
        LIMIT 1
    ";
    
    $progress_stmt = $conn->prepare($progress_query);
    $progress_stmt->bindParam(':user_id', $user_id);
    $progress_stmt->bindParam(':book_id', $book_id);
    $progress_stmt->execute();
    $progress = $progress_stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$progress) {
        echo json_encode([
            'success' => false,
            'error' => 'No reading progress found for this book'
        ]);
        exit;
    }
    
    // Use calculated progress (correct) instead of stored progress
    $current_page = intval($progress['current_page']);
    $total_pages = intval($progress['total_pages']);
    $progress_percentage = floatval($progress['calculated_progress']);
    
    // Initialize chapter variables (not used for status but for response)
    $current_chapter = 0; // Default value
    $total_chapters = 0; // Default value
    
    // ✅ FIX: Determine status based on actual PAGE completion, not chapter
    $status = 'want_to_read'; // Default
    
    // Only mark as completed if user has read at least 95% of pages
    if ($progress_percentage >= 95 && $current_page >= ($total_pages * 0.95)) {
        $status = 'completed';
    } elseif ($current_page > 0) {
        $status = 'currently_reading';
    }
    
    error_log("Sync Book Status - Book: {$progress['title']}, Page: $current_page/$total_pages, Progress: $progress_percentage%, Status: $status");
    
    // Check if book already exists in personal library
    $check_query = "
        SELECT id, status 
        FROM personal_library 
        WHERE user_id = :user_id AND book_id = :book_id
    ";
    
    $check_stmt = $conn->prepare($check_query);
    $check_stmt->bindParam(':user_id', $user_id);
    $check_stmt->bindParam(':book_id', $book_id);
    $check_stmt->execute();
    $existing = $check_stmt->fetch(PDO::FETCH_ASSOC);
    
    $updated = false;
    
    if ($existing) {
        // Update existing record if status changed
        if ($existing['status'] !== $status) {
            $started_condition = ($status === 'reading') ? 'CASE WHEN started_at IS NULL THEN NOW() ELSE started_at END' : 'started_at';
            $completed_condition = ($status === 'completed') ? 'NOW()' : 'NULL';
            
            $update_query = "
                UPDATE personal_library 
                SET 
                    status = :status,
                    started_at = $started_condition,
                    updated_at = NOW()
                WHERE user_id = :user_id AND book_id = :book_id
            ";
            
            $update_stmt = $conn->prepare($update_query);
            $update_stmt->bindParam(':status', $status);
            $update_stmt->bindParam(':user_id', $user_id);
            $update_stmt->bindParam(':book_id', $book_id);
            
            if ($update_stmt->execute()) {
                $updated = true;
            }
        }
    } else {
        // Insert new record  
        $started_at = ($status === 'reading' || $status === 'currently_reading') ? 'NOW()' : 'NULL';
        
        $insert_query = "
            INSERT INTO personal_library (
                user_id, book_id, status, 
                added_at, updated_at,
                started_at
            ) VALUES (
                :user_id, :book_id, :status,
                NOW(), NOW(),
                $started_at
            )
        ";
        
        $insert_stmt = $conn->prepare($insert_query);
        $insert_stmt->bindParam(':user_id', $user_id);
        $insert_stmt->bindParam(':book_id', $book_id);
        $insert_stmt->bindParam(':status', $status);
        
        if ($insert_stmt->execute()) {
            $updated = true;
        }
    }
    
    echo json_encode([
        'success' => true,
        'data' => [
            'book_id' => $book_id,
            'book_title' => $progress['title'],
            'old_status' => $existing['status'] ?? 'none',
            'new_status' => $status,
            'progress_percentage' => $progress_percentage,
            'current_chapter' => $current_chapter,
            'total_chapters' => $total_chapters,
            'reading_time_minutes' => $progress['reading_time_minutes'],
            'updated' => $updated,
            'sync_time' => date('Y-m-d H:i:s')
        ]
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $e->getMessage()
    ]);
}
?>