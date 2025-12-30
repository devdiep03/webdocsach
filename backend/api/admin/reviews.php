<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';

// Initialize database connection
$database = new Database();
$pdo = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            handleGetReviews();
            break;
        case 'PUT':
            handleUpdateReview();
            break;
        case 'DELETE':
            handleDeleteReview();
            break;
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}

function handleGetReviews() {
    global $pdo;
    
    // Get all reviews with user and book information
    $sql = "SELECT r.id,
                   r.rating,
                   r.review_text,
                   r.created_at,
                   r.updated_at,
                   u.username,
                   u.full_name,
                   u.email,
                   b.title as book_title,
                   b.id as book_id,
                   b.cover_image_url
            FROM reviews r 
            LEFT JOIN users u ON r.user_id = u.id 
            LEFT JOIN books b ON r.book_id = b.id 
            ORDER BY r.created_at DESC";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Process reviews
    foreach ($reviews as &$review) {
        $review['id'] = (int)$review['id'];
        $review['book_id'] = (int)$review['book_id'];
        $review['rating'] = (int)$review['rating'];
        $review['status'] = 'approved'; // Default status since no status column exists
        
        // Handle potential null values
        $review['username'] = $review['username'] ?? 'Unknown User';
        $review['full_name'] = $review['full_name'] ?? $review['username'];
        $review['email'] = $review['email'] ?? '';
        $review['book_title'] = $review['book_title'] ?? 'Unknown Book';
        $review['cover_image_url'] = $review['cover_image_url'] ?? '';
        $review['review_text'] = $review['review_text'] ?? '';
    }
    
    // Calculate statistics
    $totalReviews = count($reviews);
    $averageRating = $totalReviews > 0 ? array_sum(array_column($reviews, 'rating')) / $totalReviews : 0;
    
    // Count by rating
    $ratingCounts = array_count_values(array_column($reviews, 'rating'));
    $ratingDistribution = [];
    for ($i = 1; $i <= 5; $i++) {
        $ratingDistribution[$i] = isset($ratingCounts[$i]) ? $ratingCounts[$i] : 0;
    }
    
    echo json_encode([
        'success' => true,
        'data' => [
            'reviews' => $reviews,
            'stats' => [
                'total_reviews' => $totalReviews,
                2),
                'rating_distribution' => $ratingDistribution
            ]
        ]
    ]);
}

function handleUpdateReview() {
    global $pdo;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Missing required fields']);
        return;
    }
    
    $reviewId = intval($input['id']);
    
    // Check if review exists
    $checkSql = "SELECT id FROM reviews WHERE id = :id";
    $checkStmt = $pdo->prepare($checkSql);
    $checkStmt->bindParam(':id', $reviewId, PDO::PARAM_INT);
    $checkStmt->execute();
    
    if (!$checkStmt->fetch()) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Review not found']);
        return;
    }
    
    // Since there's no status column, we'll just update the timestamp
    $sql = "UPDATE reviews SET updated_at = NOW() WHERE id = :id";
    $stmt = $pdo->prepare($sql);
    $stmt->bindParam(':id', $reviewId, PDO::PARAM_INT);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Review updated successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to update review']);
    }
}

function handleDeleteReview() {
    global $pdo;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['review_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Missing review ID']);
        return;
    }
    
    $reviewId = intval($input['review_id']);
    
    if ($reviewId <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid review ID']);
        return;
    }
    
    // Check if review exists
    $checkSql = "SELECT id FROM reviews WHERE id = :id";
    $checkStmt = $pdo->prepare($checkSql);
    $checkStmt->bindParam(':id', $reviewId, PDO::PARAM_INT);
    $checkStmt->execute();
    
    $existingReview = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$existingReview) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Review not found']);
        return;
    }
    
    try {
        // Hard delete since there's no status column
        $sql = "DELETE FROM reviews WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->bindParam(':id', $reviewId, PDO::PARAM_INT);
        
        if ($stmt->execute()) {
            // Check if any rows were affected
            if ($stmt->rowCount() > 0) {
                echo json_encode(['success' => true, 'message' => 'Đánh giá đã được xóa thành công']);
            } else {
                echo json_encode(['success' => false, 'message' => 'No rows affected - review may not exist']);
            }
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to execute delete query']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    }
}
?>