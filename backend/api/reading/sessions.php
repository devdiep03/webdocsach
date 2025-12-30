<?php
/**
 * Reading Progress API
 * Handles reading progress tracking
 */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    // Get user ID from query parameter or authorization
    $user_id = null;
    
    // Try to get from query parameter first
    if (isset($_GET['user_id'])) {
        $user_id = (int)$_GET['user_id'];
    }
    
    // Try to get from request body (for PUT/POST)
    if (!$user_id && ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'PUT')) {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        if (isset($data['user_id'])) {
            $user_id = (int)$data['user_id'];
        }
    }
    
    // Development mode fallback - use default user on localhost
    if (!$user_id) {
        $is_localhost = (
            $_SERVER['SERVER_NAME'] === 'localhost' || 
            $_SERVER['SERVER_NAME'] === '127.0.0.1' ||
            strpos($_SERVER['HTTP_HOST'], 'localhost') !== false
        );
        
        if ($is_localhost) {
            $user_id = 1; // Default to user_id = 1 in development
            error_log("Reading Sessions API: Using development default user_id = 1");
        } else {
            echo json_encode(['success' => false, 'message' => 'User ID is required'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['book_id'])) {
            // Get progress for specific book
            $book_id = (int)$_GET['book_id'];
            
            $sql = "SELECT rs.*, b.title, b.total_pages 
                    FROM reading_sessions rs
                    JOIN books b ON rs.book_id = b.id
                    WHERE rs.user_id = ? AND rs.book_id = ?
                    ORDER BY rs.last_read_at DESC
                    LIMIT 1";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$user_id, $book_id]);
            $progress = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $progress
            ], JSON_UNESCAPED_UNICODE);
            
        } else {
            // Get all reading progress for user (latest session per book)
            $sql = "SELECT rs.*, b.title, b.author, b.cover_image_url, b.total_pages,
                           CASE 
                               WHEN rs.progress_percentage >= 100 THEN 'completed'
                               WHEN rs.progress_percentage > 0 THEN 'reading'
                               ELSE 'not_started'
                           END as status
                    FROM reading_sessions rs
                    JOIN books b ON rs.book_id = b.id
                    WHERE rs.user_id = ? 
                    AND rs.id IN (
                        SELECT MAX(id) FROM reading_sessions 
                        WHERE user_id = ? 
                        GROUP BY book_id
                    )
                    ORDER BY rs.last_read_at DESC";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$user_id, $user_id]);
            $progress_list = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $progress_list
            ], JSON_UNESCAPED_UNICODE);
        }
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Update reading progress
        // Reuse data if already parsed for user_id, otherwise parse it
        if (!isset($data)) {
            $input = file_get_contents('php://input');
            $data = json_decode($input, true);
        }
        
        $book_id = (int)$data['book_id'];
        
        // Handle both chapter and page data for backward compatibility
        $current_page = isset($data['current_chapter']) ? (int)$data['current_chapter'] : (int)$data['current_page'];
        $total_pages = isset($data['total_chapters']) ? (int)$data['total_chapters'] : (int)$data['total_pages'];
        $reading_time_minutes = (int)($data['reading_time_minutes'] ?? 0);
        
        // Calculate progress percentage
        $progress_percentage = ($current_page / $total_pages) * 100;
        
        // Log for debugging
        error_log("Reading Progress Update: Book ID: $book_id, Current: $current_page, Total: $total_pages, Progress: $progress_percentage%");
        
        // Check if session exists
        $sql = "SELECT id FROM reading_sessions WHERE user_id = ? AND book_id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$user_id, $book_id]);
        $existing = $stmt->fetch();
        
        if ($existing) {
            // Update existing session
            $sql = "UPDATE reading_sessions 
                    SET current_page = ?, progress_percentage = ?, 
                        reading_time_minutes = reading_time_minutes + ?,
                        last_read_at = CURRENT_TIMESTAMP
                    WHERE user_id = ? AND book_id = ?";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$current_page, $progress_percentage, $reading_time_minutes, $user_id, $book_id]);
            
        } else {
            // Create new session
            $sql = "INSERT INTO reading_sessions 
                    (user_id, book_id, current_page, progress_percentage, reading_time_minutes)
                    VALUES (?, ?, ?, ?, ?)";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$user_id, $book_id, $current_page, $progress_percentage, $reading_time_minutes]);
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Progress updated successfully',
            'data' => [
                'current_page' => $current_page,
                'current_chapter' => $current_page, // For compatibility
                'progress_percentage' => round($progress_percentage, 2),
                'total_reading_time' => $reading_time_minutes
            ]
        ], JSON_UNESCAPED_UNICODE);
        
    } else {
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>