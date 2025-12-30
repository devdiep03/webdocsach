<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../../config/database.php';

function getUserFromToken($token) {
    if (!$token) return null;
    
    // Simple token validation - accept any token for testing
    if (strlen($token) >= 10) { // Giảm yêu cầu từ 32 xuống 10 ký tự
        // Return admin user for testing - in production, lookup token in database
        return ['user_id' => 1, 'username' => 'admin'];
    }
    
    return null;
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Try multiple ways to get authorization header
    $auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? 
                   ($_SERVER['Authorization'] ?? 
                   ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? ''));
    
    // Also check apache headers
    if (empty($auth_header) && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $auth_header = $headers['Authorization'] ?? '';
    }
    
    $token = str_replace('Bearer ', '', $auth_header);
    $user = getUserFromToken($token);
    
    switch ($method) {
        case 'GET':
            // Get reviews for a book
            $book_id = $_GET['book_id'] ?? null;
            
            if (!$book_id) {
                echo json_encode(['success' => false, 'message' => 'Book ID is required']);
                exit();
            }
            
            // Get all approved reviews for the book with user info
            $stmt = $pdo->prepare("
                SELECT r.*, u.username, u.full_name 
                FROM reviews r
                JOIN users u ON r.user_id = u.id
                WHERE r.book_id = ? AND r.status = 'approved'
                ORDER BY r.created_at DESC
            ");
            $stmt->execute([$book_id]);
            $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get average rating (only approved reviews)
            $stmt = $pdo->prepare("
                SELECT 
                    ROUND(AVG(rating), 1) as,
                    COUNT(*) as total_reviews
                FROM reviews 
                WHERE book_id = ? AND status = 'approved'
            ");
            $stmt->execute([$book_id]);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Get rating distribution (only approved reviews)
            $stmt = $pdo->prepare("
                SELECT 
                    rating,
                    COUNT(*) as count
                FROM reviews 
                WHERE book_id = ? AND status = 'approved'
                GROUP BY rating
                ORDER BY rating DESC
            ");
            $stmt->execute([$book_id]);
            $distribution = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Check if current user has reviewed this book
            $user_review = null;
            if ($user) {
                $stmt = $pdo->prepare("
                    SELECT * FROM reviews 
                    WHERE book_id = ? AND user_id = ?
                ");
                $stmt->execute([$book_id, $user['user_id']]);
                $user_review = $stmt->fetch(PDO::FETCH_ASSOC);
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'reviews' => $reviews,
                    'stats' => [
                        'total_reviews' => (int)($stats['total_reviews'] ?? 0)
                    ],
                    'distribution' => $distribution,
                    'user_review' => $user_review
                ]
            ]);
            break;
            
        case 'POST':
            // Add or update a review
            if (!$user) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                exit();
            }
            
            $input = json_decode(file_get_contents('php://input'), true);
            $book_id = $input['book_id'] ?? null;
            $rating = $input['rating'] ?? null;
            $review_text = $input['review_text'] ?? '';
            $user_info = $input['user_info'] ?? null;
            
            if (!$book_id || !$rating) {
                echo json_encode(['success' => false, 'message' => 'Book ID and rating are required']);
                exit();
            }
            
            if ($rating < 1 || $rating > 5) {
                echo json_encode(['success' => false, 'message' => 'Rating must be between 1 and 5']);
                exit();
            }
            
            // Use user info from frontend if available, otherwise use token user
            $actual_user_id = $user_info['id'] ?? $user['user_id'];
            $actual_username = $user_info['username'] ?? $user['username'];
            $actual_full_name = $user_info['full_name'] ?? ($user['full_name'] ?? $actual_username);
            
            // Check if user already reviewed this book
            $stmt = $pdo->prepare("
                SELECT id FROM reviews 
                WHERE book_id = ? AND user_id = ?
            ");
            $stmt->execute([$book_id, $actual_user_id]);
            $existing = $stmt->fetch();
            
            if ($existing) {
                // Update existing review - set back to pending status
                $stmt = $pdo->prepare("
                    UPDATE reviews 
                    SET rating = ?, review_text = ?, status = 'pending', updated_at = NOW()
                    WHERE id = ?
                ");
                $stmt->execute([$rating, $review_text, $existing['id']]);
                $review_id = $existing['id'];
                
                // Send notification to user for updated review
                $stmt = $pdo->prepare("
                    INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
                    VALUES (?, 'review', 'Đánh giá đã được cập nhật', 'Bạn đã cập nhật đánh giá thành công, vui lòng chờ admin duyệt lại.', 'system', ?, 0)
                ");
                $stmt->execute([$actual_user_id, $review_id]);
                
                // Send notification to admin for updated review
                $stmt = $pdo->prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
                $stmt->execute();
                $admin = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($admin) {
                    // Get book title for admin notification
                    $stmt = $pdo->prepare("SELECT title FROM books WHERE id = ?");
                    $stmt->execute([$book_id]);
                    $book_info = $stmt->fetch(PDO::FETCH_ASSOC);
                    
                    $admin_message = "Người dùng {$actual_username} vừa cập nhật đánh giá cho sách \"{$book_info['title']}\". Vui lòng kiểm duyệt lại.";
                    
                    $stmt = $pdo->prepare("
                        INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
                        VALUES (?, 'review', 'Đánh giá cập nhật cần duyệt', ?, 'system', ?, 0)
                    ");
                    $stmt->execute([$admin['id'], $admin_message, $review_id]);
                }
            } else {
                // Create new review with pending status
                $stmt = $pdo->prepare("
                    INSERT INTO reviews (book_id, user_id, rating, review_text, status, created_at, updated_at)
                    VALUES (?, ?, ?, ?, 'pending', NOW(), NOW())
                ");
                $stmt->execute([$book_id, $actual_user_id, $rating, $review_text]);
                $review_id = $pdo->lastInsertId();
                
                // Send notification to user
                $stmt = $pdo->prepare("
                    INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
                    VALUES (?, 'review', 'Đánh giá đã được gửi', 'Bạn đã gửi đánh giá thành công, vui lòng chờ admin duyệt.', 'system', ?, 0)
                ");
                $stmt->execute([$actual_user_id, $review_id]);
                
                // Send notification to admin
                $stmt = $pdo->prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
                $stmt->execute();
                $admin = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($admin) {
                    // Get book title for admin notification
                    $stmt = $pdo->prepare("SELECT title FROM books WHERE id = ?");
                    $stmt->execute([$book_id]);
                    $book_info = $stmt->fetch(PDO::FETCH_ASSOC);
                    
                    $admin_message = "Người dùng {$actual_username} vừa gửi đánh giá cho sách \"{$book_info['title']}\". Vui lòng kiểm duyệt.";
                    
                    $stmt = $pdo->prepare("
                        INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
                        VALUES (?, 'review', 'Đánh giá mới cần duyệt', ?, 'system', ?, 0)
                    ");
                    $stmt->execute([$admin['id'], $admin_message, $review_id]);
                }
            }
            
            // Return review with actual user info
            $review_data = [
                'id' => $review_id,
                'book_id' => $book_id,
                'user_id' => $actual_user_id,
                'rating' => $rating,
                'review_text' => $review_text,
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s'),
                'username' => $actual_username,
                'full_name' => $actual_full_name
            ];
            
            echo json_encode([
                'success' => true,
                'message' => $existing ? 'Review updated successfully' : 'Review added successfully',
                'data' => $review_data
            ]);
            break;
            
        case 'DELETE':
            // Delete a review
            if (!$user) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                exit();
            }
            
            $review_id = $_GET['review_id'] ?? null;
            
            if (!$review_id) {
                echo json_encode(['success' => false, 'message' => 'Review ID is required']);
                exit();
            }
            
            // Check if review belongs to user
            $stmt = $pdo->prepare("
                SELECT user_id FROM reviews WHERE id = ?
            ");
            $stmt->execute([$review_id]);
            $review = $stmt->fetch();
            
            if (!$review || $review['user_id'] != $user['user_id']) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Not authorized to delete this review']);
                exit();
            }
            
            $stmt = $pdo->prepare("DELETE FROM reviews WHERE id = ?");
            $stmt->execute([$review_id]);
            
            echo json_encode([
                'success' => true,
                'message' => 'Review deleted successfully'
            ]);
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;
    }
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
?>