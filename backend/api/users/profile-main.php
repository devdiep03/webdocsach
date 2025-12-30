<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../../config/database.php';

function getUserFromToken($token) {
    if (!$token) return null;
    
    // For now, we'll use a simple approach - get user from session or database
    // Since we have user_id in the request body, we can use that
    // This is a temporary fix - in production you'd want proper JWT or session management
    try {
        $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        
        // For avatar update, we'll get user_id from request body
        $input = json_decode(file_get_contents('php://input'), true);
        $user_id = $input['user_id'] ?? null;
        
        if (!$user_id) {
            // Try to extract from a simple token format if available
            if (strlen($token) == 64) { // hex token from login
                // We need user_id from somewhere - let's try getting it from the token table if exists
                // For now, return null to trigger proper user_id requirement
                return null;
            }
            
            // Try old base64 format as fallback
            $decoded = base64_decode($token);
            $parts = explode(':', $decoded);
            
            if (count($parts) !== 2) return null;
            return ['user_id' => (int)$parts[0], 'username' => $parts[1]];
        }
        
        // Validate user exists
        $stmt = $pdo->prepare("SELECT id, username FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            return ['user_id' => (int)$user['id'], 'username' => $user['username']];
        }
        
        return null;
    } catch (Exception $e) {
        return null;
    }
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Get input data ONCE (php://input can only be read once!)
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Get user_id from input or token
    $user_id = $input['user_id'] ?? null;
    
    // Simple authentication: use user_id from request body
    if ($user_id) {
        // Validate user exists
        $stmt = $pdo->prepare("SELECT id, username FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $user_data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user_data) {
            $user = ['user_id' => (int)$user_data['id'], 'username' => $user_data['username']];
        } else {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Invalid user_id']);
            exit();
        }
    } else {
        // Fallback to token authentication
        $auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
        $token = str_replace('Bearer ', '', $auth_header);
        $user = getUserFromToken($token);
        
        if (!$user) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Authentication required']);
            exit();
        }
    }
    
    switch ($method) {
        case 'GET':
            // Get user profile
            $stmt = $pdo->prepare("
                SELECT id, username, email, full_name, avatar_url, phone, 
                       date_of_birth, reading_preferences, created_at 
                FROM users 
                WHERE id = ?
            ");
            $stmt->execute([$user['user_id']]);
            $profile = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$profile) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'User not found']);
                exit();
            }
            
            // Get reading statistics
            $stmt = $pdo->prepare("
                SELECT 
                    COUNT(*) as total_books_read,
                    SUM(reading_time_minutes) as total_reading_minutes,
                    AVG(progress_percentage) as avg_progress
                FROM reading_sessions 
                WHERE user_id = ?
            ");
            $stmt->execute([$user['user_id']]);
            $reading_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Get bookmarks count
            $stmt = $pdo->prepare("SELECT COUNT(*) as bookmark_count FROM favorites WHERE user_id = ?");
            $stmt->execute([$user['user_id']]);
            $bookmark_count = $stmt->fetch(PDO::FETCH_ASSOC)['bookmark_count'];
            
            // Get reviews count
            $stmt = $pdo->prepare("SELECT COUNT(*) as review_count FROM reviews WHERE user_id = ?");
            $stmt->execute([$user['user_id']]);
            $review_count = $stmt->fetch(PDO::FETCH_ASSOC)['review_count'];
            
            $profile['reading_preferences'] = $profile['reading_preferences'] ? 
                json_decode($profile['reading_preferences'], true) : [];
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'profile' => $profile,
                    'statistics' => [
                        'total_books_read' => (int)($reading_stats['total_books_read'] ?? 0),
                        'total_reading_hours' => round(($reading_stats['total_reading_minutes'] ?? 0) / 60, 1),
                        'average_progress' => round($reading_stats['avg_progress'] ?? 0, 1),
                        'bookmark_count' => (int)$bookmark_count,
                        'review_count' => (int)$review_count
                    ]
                ]
            ]);
            break;
            
        case 'PUT':
            // Update user profile (input already loaded above)
            $action = $input['action'] ?? 'update_profile';
            
            error_log('=== PROFILE UPDATE DEBUG ===');
            error_log('User ID: ' . $user['user_id']);
            error_log('Input data: ' . json_encode($input));
            error_log('Action: ' . $action);
            
            if ($action === 'change_password') {
                $current_password = $input['current_password'] ?? '';
                $new_password = $input['new_password'] ?? '';
                
                if (!$current_password || !$new_password) {
                    echo json_encode(['success' => false, 'message' => 'Current and new passwords are required']);
                    exit();
                }
                
                if (strlen($new_password) < 6) {
                    echo json_encode(['success' => false, 'message' => 'New password must be at least 6 characters']);
                    exit();
                }
                
                // Verify current password
                $stmt = $pdo->prepare("SELECT password_hash FROM users WHERE id = ?");
                $stmt->execute([$user['user_id']]);
                $user_data = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if (!password_verify($current_password, $user_data['password_hash'])) {
                    echo json_encode(['success' => false, 'message' => 'Current password is incorrect']);
                    exit();
                }
                
                // Update password
                $new_password_hash = password_hash($new_password, PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?");
                $stmt->execute([$new_password_hash, $user['user_id']]);
                
                echo json_encode(['success' => true, 'message' => 'Password changed successfully']);
                
            } else {
                // Update profile
                $full_name = trim($input['full_name'] ?? '');
                $email = trim($input['email'] ?? '');
                $phone = trim($input['phone'] ?? '');
                $date_of_birth = $input['date_of_birth'] ?? null;
                $reading_preferences = $input['reading_preferences'] ?? [];
                $avatar_url = $input['avatar_url'] ?? null;
                
                // If only avatar_url is provided, just update that field
                if ($avatar_url !== null && (empty($full_name) && empty($email))) {
                    $stmt = $pdo->prepare("
                        UPDATE users 
                        SET avatar_url = ?, updated_at = NOW()
                        WHERE id = ?
                    ");
                    $stmt->execute([$avatar_url, $user['user_id']]);
                } else {
                    // Full profile update
                    if (!$full_name || !$email) {
                        error_log('ERROR: Missing full_name or email');
                        echo json_encode(['success' => false, 'message' => 'Full name and email are required']);
                        exit();
                    }
                    
                    error_log('Updating profile: full_name=' . $full_name . ', email=' . $email);
                    
                    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        echo json_encode(['success' => false, 'message' => 'Invalid email format']);
                        exit();
                    }
                    
                    // Check if email is already taken by another user
                    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
                    $stmt->execute([$email, $user['user_id']]);
                    if ($stmt->fetch()) {
                        echo json_encode(['success' => false, 'message' => 'Email is already taken']);
                        exit();
                    }
                    
                    // Update profile including avatar if provided
                    if ($avatar_url !== null) {
                        $stmt = $pdo->prepare("
                            UPDATE users 
                            SET full_name = ?, email = ?, phone = ?, date_of_birth = ?, 
                                reading_preferences = ?, avatar_url = ?, updated_at = NOW()
                            WHERE id = ?
                        ");
                        $stmt->execute([
                            $full_name,
                            $email,
                            $phone ?: null,
                            $date_of_birth ?: null,
                            json_encode($reading_preferences),
                            $avatar_url,
                            $user['user_id']
                        ]);
                    } else {
                        $stmt = $pdo->prepare("
                            UPDATE users 
                            SET full_name = ?, email = ?, phone = ?, date_of_birth = ?, 
                                reading_preferences = ?, updated_at = NOW()
                            WHERE id = ?
                        ");
                        $stmt->execute([
                            $full_name,
                            $email,
                            $phone ?: null,
                            $date_of_birth ?: null,
                            json_encode($reading_preferences),
                            $user['user_id']
                        ]);
                    }
                    
                    error_log('Profile updated successfully in database');
                }
                
                // Get updated profile
                $stmt = $pdo->prepare("
                    SELECT id, username, email, full_name, avatar_url, phone, 
                           date_of_birth, reading_preferences, created_at, role, email_verified
                    FROM users 
                    WHERE id = ?
                ");
                $stmt->execute([$user['user_id']]);
                $updated_profile = $stmt->fetch(PDO::FETCH_ASSOC);
                $updated_profile['reading_preferences'] = json_decode($updated_profile['reading_preferences'], true) ?? [];
                
                error_log('Updated profile from DB: ' . json_encode($updated_profile));
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Profile updated successfully',
                    'data' => $updated_profile
                ]);
            }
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