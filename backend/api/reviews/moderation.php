<?php
/**
 * Review Moderation API
 * Web Đọc Sách - Backend
 */

require_once '../../config/database.php';

header('Content-Type: application/json; charset=utf-8');

// Setup CORS
if (isset($_SERVER['HTTP_ORIGIN'])) {
    header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
    header('Access-Control-Allow-Credentials: true');
}

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD']))
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']))
        header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");
    exit(0);
}

// Kết nối database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed']);
    exit;
}

$action = $_POST['action'] ?? $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'submit_review':
            submitReview($db);
            break;
            
        case 'get_pending_reviews':
            getPendingReviews($db);
            break;
            
        case 'moderate_review':
            moderateReview($db);
            break;
            
        case 'get_user_reviews':
            getUserReviews($db);
            break;
            
        case 'get_approved_reviews':
            getApprovedReviews($db);
            break;
            
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

/**
 * Submit new review (user)
 */
function submitReview($db) {
    $book_id = $_POST['book_id'] ?? null;
    $user_id = $_POST['user_id'] ?? null;
    $rating = $_POST['rating'] ?? null;
    $review_text = $_POST['review_text'] ?? '';
    
    // Validation
    if (empty($book_id) || empty($user_id) || empty($rating)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Missing required fields']);
        return;
    }
    
    if (!is_numeric($rating) || $rating < 1 || $rating > 5) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Rating must be between 1 and 5']);
        return;
    }
    
    // Check if user exists and is active
    $stmt = $db->prepare("SELECT id, username FROM users WHERE id = ? AND status = 'active'");
    $stmt->execute([$user_id]);
    if ($stmt->rowCount() === 0) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'User not found or inactive']);
        return;
    }
    
    // Check if book exists
    $stmt = $db->prepare("SELECT id, title FROM books WHERE id = ?");
    $stmt->execute([$book_id]);
    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Book not found']);
        return;
    }
    
    // Check if user already reviewed this book
    $stmt = $db->prepare("SELECT id FROM reviews WHERE book_id = ? AND user_id = ?");
    $stmt->execute([$book_id, $user_id]);
    $existing_review = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($existing_review) {
        // Update existing review and set back to pending
        $stmt = $db->prepare("
            UPDATE reviews 
            SET rating = ?, review_text = ?, status = 'pending', updated_at = NOW()
            WHERE id = ?
        ");
        
        if ($stmt->execute([$rating, $review_text, $existing_review['id']])) {
            echo json_encode([
                'success' => true,
                'message' => 'Bạn đã cập nhật đánh giá thành công, vui lòng chờ admin duyệt lại.',
                'review_id' => $existing_review['id'],
                'action' => 'updated'
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to update review']);
        }
    } else {
        // Insert new review with pending status
        $stmt = $db->prepare("
            INSERT INTO reviews (book_id, user_id, rating, review_text, status, created_at, updated_at) 
            VALUES (?, ?, ?, ?, 'pending', NOW(), NOW())
        ");
        
        if ($stmt->execute([$book_id, $user_id, $rating, $review_text])) {
            $review_id = $db->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'message' => 'Bạn đã gửi đánh giá thành công, vui lòng chờ admin duyệt.',
                'review_id' => $review_id,
                'action' => 'created'
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to submit review']);
        }
    }
}

/**
 * Get pending reviews for admin
 */
function getPendingReviews($db) {
    $user_id = $_GET['user_id'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    // Check if user is admin
    if (!isAdmin($db, $user_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    $stmt = $db->prepare("
        SELECT 
            r.id,
            r.book_id,
            r.user_id,
            r.rating,
            r.review_text,
            r.status,
            r.created_at,
            u.username,
            u.full_name,
            b.title as book_title
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        JOIN books b ON r.book_id = b.id
        WHERE r.status = 'pending'
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $stmt->execute([$limit, $offset]);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM reviews WHERE status = 'pending'");
    $stmt->execute();
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    echo json_encode([
        'success' => true,
        'data' => [
            'reviews' => $reviews,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Moderate review (approve/reject)
 */
function moderateReview($db) {
    $review_id = $_POST['review_id'] ?? null;
    $action = $_POST['moderate_action'] ?? ''; // 'approve' or 'reject'
    $moderator_id = $_POST['moderator_id'] ?? null;
    $reason = $_POST['reason'] ?? '';
    
    // Validation
    if (empty($review_id) || empty($action) || empty($moderator_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Missing required fields']);
        return;
    }
    
    if (!in_array($action, ['approve', 'reject'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
        return;
    }
    
    // Check if moderator is admin
    if (!isAdmin($db, $moderator_id)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized access']);
        return;
    }
    
    // Get review info
    $stmt = $db->prepare("
        SELECT r.*, u.username, b.title as book_title 
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        JOIN books b ON r.book_id = b.id
        WHERE r.id = ?
    ");
    $stmt->execute([$review_id]);
    $review = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$review) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Review not found']);
        return;
    }
    
    $db->beginTransaction();
    
    try {
        // Update review status
        $new_status = $action === 'approve' ? 'approved' : 'rejected';
        $stmt = $db->prepare("UPDATE reviews SET status = ? WHERE id = ?");
        $stmt->execute([$new_status, $review_id]);
        
        // Log moderation action
        $stmt = $db->prepare("
            INSERT INTO moderation_logs (content_type, content_id, moderator_id, action, reason, old_status, new_status)
            VALUES ('review', ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$review_id, $moderator_id, $action, $reason, $review['status'], $new_status]);
        
        // Send notification to user
        $message = $action === 'approve' 
            ? 'Đánh giá của bạn đã được duyệt và hiển thị công khai.'
            : 'Đánh giá của bạn không được duyệt. Vui lòng kiểm tra lại nội dung.';
        
        $stmt = $db->prepare("
            INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read)
            VALUES (?, 'review', ?, ?, 'system', ?, 0)
        ");
        $stmt->execute([
            $review['user_id'],
            $action === 'approve' ? 'Đánh giá đã được duyệt' : 'Đánh giá bị từ chối',
            $message,
            $review_id
        ]);
        
        $db->commit();
        
        echo json_encode([
            'success' => true,
            'message' => $action === 'approve' ? 'Review approved successfully' : 'Review rejected successfully',
            'data' => [
                'review_id' => $review_id,
                'new_status' => $new_status,
                'action' => $action
            ]
        ]);
        
    } catch (Exception $e) {
        $db->rollBack();
        throw $e;
    }
}

/**
 * Get user's own reviews with status
 */
function getUserReviews($db) {
    $user_id = $_GET['user_id'] ?? null;
    $status_filter = $_GET['status'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    if (empty($user_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'User ID required']);
        return;
    }
    
    $where_clause = "WHERE r.user_id = ?";
    $params = [$user_id];
    
    if ($status_filter && in_array($status_filter, ['pending', 'approved', 'rejected'])) {
        $where_clause .= " AND r.status = ?";
        $params[] = $status_filter;
    }
    
    $stmt = $db->prepare("
        SELECT 
            r.id,
            r.book_id,
            r.rating,
            r.review_text,
            r.status,
            r.created_at,
            r.updated_at,
            b.title as book_title
        FROM reviews r
        JOIN books b ON r.book_id = b.id
        $where_clause
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $params[] = $limit;
    $params[] = $offset;
    $stmt->execute($params);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get status counts
    $stmt = $db->prepare("
        SELECT 
            status,
            COUNT(*) as count
        FROM reviews 
        WHERE user_id = ?
        GROUP BY status
    ");
    $stmt->execute([$user_id]);
    $status_counts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => [
            'reviews' => $reviews,
            'status_counts' => $status_counts,
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Get approved reviews for public display
 */
function getApprovedReviews($db) {
    $book_id = $_GET['book_id'] ?? null;
    $limit = intval($_GET['limit'] ?? 20);
    $offset = intval($_GET['offset'] ?? 0);
    
    if (empty($book_id)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Book ID required']);
        return;
    }
    
    $stmt = $db->prepare("
        SELECT 
            r.id,
            r.rating,
            r.review_text,
            r.created_at,
            u.username,
            u.full_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.book_id = ? AND r.status = 'approved'
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
    ");
    
    $stmt->execute([$book_id, $limit, $offset]);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count and average rating
    $stmt = $db->prepare("
        SELECT 
            COUNT(*) as total,
            AVG(rating) as avg_rating
        FROM reviews 
        WHERE book_id = ? AND status = 'approved'
    ");
    $stmt->execute([$book_id]);
    $stats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'data' => [
            'reviews' => $reviews,
            'total' => $stats['total'],
            'avg_rating' => round($stats['avg_rating'], 1),
            'limit' => $limit,
            'offset' => $offset
        ]
    ]);
}

/**
 * Check if user is admin
 */
function isAdmin($db, $user_id) {
    if (empty($user_id)) return false;
    
    $stmt = $db->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    return $user && $user['role'] === 'admin';
}

?>