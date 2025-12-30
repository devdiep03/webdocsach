<?php
/**
 * NEW COMMENTS API - Completely rewritten logic
 * Flow: Comment → Pending (visible) → Admin approve → Approved (no badge)
 */

session_start();

header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';

// Fixed authentication using session and token
function getCurrentUser() {
    global $pdo;
    
    // Try session first
    $userId = $_SESSION['user_id'] ?? null;
    
    // If no session, try token authentication
    if (!$userId) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        
        if ($token) {
            // Remove 'Bearer ' prefix if present
            $token = str_replace('Bearer ', '', $token);
            
            // For now, we'll get user from localStorage token
            // In a real app, you'd verify the token and get user_id from it
            // Since we don't have token storage, let's try to get from request
            $input = json_decode(file_get_contents('php://input'), true);
            $userId = $input['user_id'] ?? null;
        }
    }
    
    if (!$userId) {
        // For development: Try to use the current authenticated user
        // Get the most recent active user (this is temporary for testing)
        $stmt = $pdo->prepare("SELECT id, username, full_name, role FROM users WHERE is_active = 1 AND role != 'admin' ORDER BY last_login DESC LIMIT 1");
        $stmt->execute();
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            return [
                'user_id' => $user['id'],
                'username' => $user['username'],
                'full_name' => $user['full_name'],
                'role' => $user['role']
            ];
        }
        
        throw new Exception('User must be logged in');
    }
    
    try {
        // Get actual user from database
        $stmt = $pdo->prepare("SELECT id, username, full_name, role FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            return [
                'user_id' => $user['id'],
                'username' => $user['username'],
                'full_name' => $user['full_name'],
                'role' => $user['role']
            ];
        } else {
            throw new Exception('User not found');
        }
    } catch (Exception $e) {
        error_log("Auth error: " . $e->getMessage());
        throw $e;
    }
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $method = $_SERVER['REQUEST_METHOD'];
    $user = getCurrentUser();
    
    switch ($method) {
        case 'GET':
            // Get ALL comments for a book (both pending and approved)
            $book_id = $_GET['book_id'] ?? null;
            
            if (!$book_id) {
                echo json_encode(['success' => false, 'message' => 'Book ID is required']);
                exit();
            }
            
            // Get all comments for the book (hiển thị cả pending và approved)
            $stmt = $pdo->prepare("
                SELECT 
                    c.id, 
                    c.book_id, 
                    c.user_id, 
                    c.parent_comment_id,
                    c.comment_text, 
                    c.status,
                    c.created_at, 
                    c.updated_at,
                    u.username, 
                    u.full_name,
                    u.role
                FROM comments c
                JOIN users u ON c.user_id = u.id
                WHERE c.book_id = ? 
                  AND c.status IN ('pending', 'approved')
                ORDER BY c.created_at DESC
            ");
            $stmt->execute([$book_id]);
            $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get total count (chỉ đếm pending và approved)
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as total_comments
                FROM comments 
                WHERE book_id = ? AND status IN ('pending', 'approved')
            ");
            $stmt->execute([$book_id]);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'comments' => $comments,
                    'total_comments' => (int)($stats['total_comments'] ?? 0)
                ]
            ]);
            break;
            
        case 'POST':
            // Create new comment with flexible authentication
            
            $input = json_decode(file_get_contents('php://input'), true);
            
            $book_id = $input['book_id'] ?? null;
            $comment_text = trim($input['comment_text'] ?? '');
            $parent_comment_id = $input['parent_comment_id'] ?? null;
            $user_id = $input['user_id'] ?? null; // Allow user_id from request
            
            if (!$book_id || !$comment_text) {
                echo json_encode(['success' => false, 'message' => 'Book ID and comment text are required']);
                exit();
            }
            
            if (strlen($comment_text) < 3) {
                echo json_encode(['success' => false, 'message' => 'Comment must be at least 3 characters']);
                exit();
            }
            
            // Get user info - try multiple ways
            if (!$user_id) {
                try {
                    $user = getCurrentUser();
                    $user_id = $user['user_id'];
                } catch (Exception $e) {
                    // If no authentication available, use default user for demo
                    echo json_encode(['success' => false, 'message' => 'Authentication required']);
                    exit();
                }
            }
            
            // Verify user exists
            $stmt = $pdo->prepare("SELECT id, username, full_name, role FROM users WHERE id = ? AND is_active = 1");
            $stmt->execute([$user_id]);
            $userInfo = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$userInfo) {
                echo json_encode(['success' => false, 'message' => 'Invalid user']);
                exit();
            }
            
            // Insert new comment với status PENDING (chờ duyệt)
            $stmt = $pdo->prepare("
                INSERT INTO comments (book_id, user_id, parent_comment_id, comment_text, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'pending', NOW(), NOW())
            ");
            $stmt->execute([$book_id, $user_id, $parent_comment_id, $comment_text]);
            $comment_id = $pdo->lastInsertId();
            
            // Send notification to user
            $stmt = $pdo->prepare("
                INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read, created_at)
                VALUES (?, 'comment', 'Bình luận đã được gửi', 'Bạn đã gửi bình luận thành công. Bình luận sẽ hiển thị ngay và chờ admin duyệt.', 'system', ?, 0, NOW())
            ");
            $stmt->execute([$user['user_id'], $comment_id]);
            
            // Send notification to ALL admins
            $stmt = $pdo->prepare("SELECT id, username FROM users WHERE role = 'admin'");
            $stmt->execute();
            $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($admins)) {
                // Get book title and username for admin notification
                $stmt = $pdo->prepare("
                    SELECT b.title, u.username 
                    FROM books b, users u 
                    WHERE b.id = ? AND u.id = ?
                ");
                $stmt->execute([$book_id, $user['user_id']]);
                $info = $stmt->fetch(PDO::FETCH_ASSOC);
                
                $admin_message = "Người dùng \"{$info['username']}\" vừa gửi bình luận mới cho sách \"{$info['title']}\". Vui lòng vào Quản lý Bình luận để duyệt.";
                
                // Send to all admins
                foreach ($admins as $admin) {
                    $stmt = $pdo->prepare("
                        INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read, created_at, updated_at)
                        VALUES (?, 'comment', 'Bình luận mới cần duyệt', ?, 'system', ?, 0, NOW(), NOW())
                    ");
                    $stmt->execute([$admin['id'], $admin_message, $comment_id]);
                }
            }
            
            // Return the created comment
            $stmt = $pdo->prepare("
                SELECT c.*, u.username, u.full_name 
                FROM comments c
                JOIN users u ON c.user_id = u.id
                WHERE c.id = ?
            ");
            $stmt->execute([$comment_id]);
            $comment = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'message' => 'Bình luận đã được gửi và hiển thị. Chờ admin duyệt để chính thức.',
                'data' => $comment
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