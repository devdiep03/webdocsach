<?php
/**
 * Reading Progress API
 * GET/PUT /api/reading/progress.php
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include required files
require_once '../../config/database.php';
require_once '../../classes/Helpers.php';

// Validate JWT token or use development fallbacks
$user_data = JWT::validateToken();
if (!$user_data) {
    // Fallback 1: check for user_id in query params (development mode)
    if (isset($_GET['user_id']) && is_numeric($_GET['user_id'])) {
        $user_data = ['user_id' => (int)$_GET['user_id']];
        error_log("Reading Progress API: Using fallback user_id from query params: " . $user_data['user_id']);
    }
    // Fallback 2: check for user_id in PUT request body (development mode)
    else if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $json = json_decode(file_get_contents('php://input'), true);
        if (isset($json['user_id']) && is_numeric($json['user_id'])) {
            $user_data = ['user_id' => (int)$json['user_id']];
            error_log("Reading Progress API: Using fallback user_id from request body: " . $user_data['user_id']);
        }
    }
    
    // Fallback 3: Development mode - use default user (user_id = 1)
    if (!$user_data) {
        // Check if we're in development environment (localhost)
        $is_localhost = (
            $_SERVER['SERVER_NAME'] === 'localhost' || 
            $_SERVER['SERVER_NAME'] === '127.0.0.1' ||
            strpos($_SERVER['HTTP_HOST'], 'localhost') !== false
        );
        
        if ($is_localhost) {
            $user_data = ['user_id' => 1]; // Default to user_id = 1 in development
            error_log("Reading Progress API: Using development default user_id = 1");
        } else {
            Response::error('No user authenticated. For development, add user_id parameter: ?user_id=1 or include user_id in request body', 401);
        }
    }
}

// Initialize database
$database = new Database();
$db = $database->getConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get reading progress for a specific book or all books
        if (isset($_GET['book_id'])) {
            // Get progress for specific book
            $query = "SELECT rp.*, b.title, b.author, b.cover_image_url, b.total_pages as book_total_pages
                     FROM reading_progress rp
                     JOIN books b ON rp.book_id = b.id
                     WHERE rp.user_id = :user_id AND rp.book_id = :book_id";
            
            $stmt = $db->prepare($query);
            $stmt->bindParam(':user_id', $user_data['user_id']);
            $stmt->bindParam(':book_id', $_GET['book_id']);
            $stmt->execute();
            
            $progress = $stmt->fetch(PDO::FETCH_ASSOC);
            
            Response::success(['progress' => $progress]);
        } else {
            // Get all reading progress for user
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
            
            $query = "SELECT rp.*, b.title, b.author, b.cover_image_url, b.total_pages as book_total_pages
                     FROM reading_progress rp
                     JOIN books b ON rp.book_id = b.id
                     WHERE rp.user_id = :user_id
                     ORDER BY rp.last_read_at DESC LIMIT :limit";
            
            $stmt = $db->prepare($query);
            $stmt->bindParam(':user_id', $user_data['user_id']);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->execute();
            
            $progress_list = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            Response::success(['progress_list' => $progress_list]);
        }
        
    } elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Update reading progress
        // Reuse JSON if already parsed for authentication, otherwise parse it
        if (!isset($json)) {
            $json = json_decode(file_get_contents('php://input'), true);
        }
        
        if (!$json || !isset($json['book_id'])) {
            Response::error('Book ID is required');
        }
        
        $book_id = $json['book_id'];
        $current_page = $json['current_page'] ?? 1;
        $total_pages = $json['total_pages'] ?? null;
        
        // Calculate progress percentage
        $progress_percentage = 0;
        if ($total_pages && $total_pages > 0) {
            $progress_percentage = round(($current_page / $total_pages) * 100, 2);
        }
        
        // 🔧 FIX: Determine status based on progress percentage
        $status = 'reading'; // Default to reading
        
        // Only mark as completed if >= 95% (to account for rounding errors)
        if ($progress_percentage >= 95) {
            $status = 'completed';
        }
        
        // Check if progress record exists
        $check_query = "SELECT id FROM reading_progress WHERE user_id = :user_id AND book_id = :book_id";
        $check_stmt = $db->prepare($check_query);
        $check_stmt->bindParam(':user_id', $user_data['user_id']);
        $check_stmt->bindParam(':book_id', $book_id);
        $check_stmt->execute();
        
        if ($check_stmt->rowCount() > 0) {
            // Update existing progress
            $update_query = "UPDATE reading_progress 
                           SET current_page = :current_page, 
                               total_pages = COALESCE(:total_pages, total_pages),
                               progress_percentage = :progress_percentage,
                               last_read_at = NOW()
                           WHERE user_id = :user_id AND book_id = :book_id";
            
            $stmt = $db->prepare($update_query);
        } else {
            // Create new progress record
            $insert_query = "INSERT INTO reading_progress 
                           (user_id, book_id, current_page, total_pages, progress_percentage, last_read_at)
                           VALUES (:user_id, :book_id, :current_page, :total_pages, :progress_percentage, NOW())";
            
            $stmt = $db->prepare($insert_query);
        }
        
        $stmt->bindParam(':user_id', $user_data['user_id']);
        $stmt->bindParam(':book_id', $book_id);
        $stmt->bindParam(':current_page', $current_page);
        $stmt->bindParam(':total_pages', $total_pages);
        $stmt->bindParam(':progress_percentage', $progress_percentage);
        
        if ($stmt->execute()) {
            // 🔧 FIX: Sync status to personal_library table
            $sync_lib_query = "UPDATE personal_library 
                              SET status = :status, updated_at = NOW() 
                              WHERE user_id = :user_id AND book_id = :book_id";
            $stmt_lib = $db->prepare($sync_lib_query);
            $stmt_lib->bindParam(':status', $status);
            $stmt_lib->bindParam(':user_id', $user_data['user_id']);
            $stmt_lib->bindParam(':book_id', $book_id);
            $stmt_lib->execute();
            
            Response::success([
                'progress' => [
                    'book_id' => $book_id,
                    'current_page' => $current_page,
                    'total_pages' => $total_pages,
                    'progress_percentage' => $progress_percentage,
                    'status' => $status // Return status for frontend to update UI
                ]
            ], 'Reading progress updated successfully');
        } else {
            Response::error('Failed to update reading progress', 500);
        }
        
    } else {
        Response::error('Method not allowed', 405);
    }

} catch (Exception $e) {
    Response::error('Server error: ' . $e->getMessage(), 500);
}

?>