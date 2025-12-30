<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Cache-Control, Pragma");
header("Access-Control-Allow-Credentials: true");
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
            $user_id = $_GET['user_id'] ?? null;
            
            if (!$book_id) {
                echo json_encode(['success' => false, 'message' => 'Book ID is required']);
                exit();
            }
            
            // Get all reviews for the book with user info
            $stmt = $pdo->prepare("
                SELECT r.*, u.username, u.full_name 
                FROM reviews r
                JOIN users u ON r.user_id = u.id
                WHERE r.book_id = ?
                ORDER BY r.updated_at DESC, r.created_at DESC
            ");
            $stmt->execute([$book_id]);
            $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get average rating
            $stmt = $pdo->prepare("
                SELECT 
                    ROUND(AVG(rating), 1) as average_rating,
                    COUNT(*) as total_reviews
                FROM reviews 
                WHERE book_id = ?
            ");
            $stmt->execute([$book_id]);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Get rating distribution
            $stmt = $pdo->prepare("
                SELECT 
                    rating,
                    COUNT(*) as count
                FROM reviews 
                WHERE book_id = ?
                GROUP BY rating
                ORDER BY rating DESC
            ");
            $stmt->execute([$book_id]);
            $distribution_raw = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calculate percentage for distribution
            $total_reviews = (int)($stats['total_reviews'] ?? 0);
            $distribution = array_map(function($item) use ($total_reviews) {
                $percentage = $total_reviews > 0 ? round(($item['count'] / $total_reviews) * 100, 1) : 0;
                return [
                    'rating' => (int)$item['rating'],
                    'count' => (int)$item['count'],
                    'percentage' => $percentage
                ];
            }, $distribution_raw);
            
            // Check if current user has reviewed this book
            $user_review = null;
            if ($user_id) {
                $stmt = $pdo->prepare("
                    SELECT * FROM reviews 
                    WHERE book_id = ? AND user_id = ?
                ");
                $stmt->execute([$book_id, $user_id]);
                $user_review = $stmt->fetch(PDO::FETCH_ASSOC);
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'reviews' => $reviews,
                    'stats' => [
                        'total_reviews' => (int)($stats['total_reviews'] ?? 0),
                        'average_rating' => (float)($stats['average_rating'] ?? 0)
                    ],
                    'distribution' => $distribution,
                    'user_review' => $user_review
                ]
            ]);
            break;
            
        case 'POST':
            // Add or update a review - simplified version (rating only)
            $input = json_decode(file_get_contents('php://input'), true);
            $book_id = $input['book_id'] ?? null;
            $user_id = $input['user_id'] ?? null;
            $rating = $input['rating'] ?? null;
            $review_text = ''; // Empty for simple reviews
            
            if (!$book_id || !$user_id || !$rating) {
                echo json_encode(['success' => false, 'message' => 'Book ID, User ID, and rating are required']);
                exit();
            }
            
            if ($rating < 1 || $rating > 5) {
                echo json_encode(['success' => false, 'message' => 'Rating must be between 1 and 5']);
                exit();
            }
            
            // Get user info
            $stmt = $pdo->prepare("SELECT username, full_name FROM users WHERE id = ?");
            $stmt->execute([$user_id]);
            $user_info = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$user_info) {
                echo json_encode(['success' => false, 'message' => 'User not found']);
                exit();
            }
            
            // Check if user already reviewed this book
            $stmt = $pdo->prepare("
                SELECT id FROM reviews 
                WHERE book_id = ? AND user_id = ?
            ");
            $stmt->execute([$book_id, $user_id]);
            $existing = $stmt->fetch();
            
            if ($existing) {
                // Update existing review
                $stmt = $pdo->prepare("
                    UPDATE reviews 
                    SET rating = ?, review_text = ?, updated_at = NOW()
                    WHERE id = ?
                ");
                $stmt->execute([$rating, $review_text, $existing['id']]);
                $review_id = $existing['id'];
                $message = 'Review updated successfully';
            } else {
                // Create new review
                $stmt = $pdo->prepare("
                    INSERT INTO reviews (book_id, user_id, rating, review_text, created_at, updated_at)
                    VALUES (?, ?, ?, ?, NOW(), NOW())
                ");
                $stmt->execute([$book_id, $user_id, $rating, $review_text]);
                $review_id = $pdo->lastInsertId();
                $message = 'Review added successfully';
            }
            
            // Return review with user info
            $review_data = [
                'id' => $review_id,
                'book_id' => $book_id,
                'user_id' => $user_id,
                'rating' => $rating,
                'review_text' => $review_text,
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s'),
                'username' => $user_info['username'],
                'full_name' => $user_info['full_name']
            ];
            
            echo json_encode([
                'success' => true,
                'message' => $message,
                'data' => $review_data
            ]);
            break;
            
        case 'DELETE':
            // Delete a review
            $review_id = $_GET['review_id'] ?? null;
            $user_id = $_GET['user_id'] ?? null;
            
            if (!$review_id || !$user_id) {
                echo json_encode(['success' => false, 'message' => 'Review ID and User ID are required']);
                exit();
            }
            
            // Check if review belongs to user
            $stmt = $pdo->prepare("
                SELECT user_id FROM reviews WHERE id = ?
            ");
            $stmt->execute([$review_id]);
            $review = $stmt->fetch();
            
            if (!$review || $review['user_id'] != $user_id) {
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