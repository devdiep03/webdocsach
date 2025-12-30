<?php
/**
 * User Profile API
 * GET/PUT /api/auth/profile.php
 */

header('Content-Type: application/json');

// Include required files
require_once '../../config/database.php';
require_once '../../classes/User.php';
require_once '../../classes/Helpers.php';

// Validate JWT token
$user_data = JWT::validateToken();
if (!$user_data) {
    Response::unauthorized('Invalid or expired token');
}

// Initialize database and user
$database = new Database();
$db = $database->getConnection();
$user = new User($db);

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get user profile
        if ($user->findById($user_data['user_id'])) {
            $reading_activity = $user->getReadingActivity($user->id);
            
            Response::success([
                'user' => [
                    'id' => $user->id,
                    'username' => $user->username,
                    'email' => $user->email,
                    'full_name' => $user->full_name,
                    'role' => $user->role,
                    'avatar_url' => $user->avatar_url,
                    'reading_preferences' => json_decode($user->reading_preferences, true),
                    'created_at' => $user->created_at
                ],
                'reading_activity' => $reading_activity
            ]);
        } else {
            Response::notFound('User not found');
        }
    } elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        // Update user profile
        $json = json_decode(file_get_contents('php://input'), true);
        
        if (!$json) {
            Response::error('Invalid JSON data');
        }

        if ($user->findById($user_data['user_id'])) {
            // Update user properties
            if (isset($json['full_name'])) {
                $user->full_name = $json['full_name'];
            }
            if (isset($json['phone'])) {
                $user->phone = $json['phone'];
            }
            if (isset($json['date_of_birth'])) {
                $user->date_of_birth = $json['date_of_birth'];
            }
            if (isset($json['avatar_url'])) {
                $user->avatar_url = $json['avatar_url'];
            }
            if (isset($json['reading_preferences'])) {
                $user->reading_preferences = json_encode($json['reading_preferences']);
            }

            if ($user->update()) {
                Response::success([
                    'user' => [
                        'id' => $user->id,
                        'username' => $user->username,
                        'email' => $user->email,
                        'full_name' => $user->full_name,
                        'role' => $user->role,
                        'avatar_url' => $user->avatar_url,
                        'phone' => $user->phone,
                        'date_of_birth' => $user->date_of_birth,
                        'reading_preferences' => json_decode($user->reading_preferences, true)
                    ]
                ], 'Profile updated successfully');
            } else {
                Response::error('Failed to update profile', 500);
            }
        } else {
            Response::notFound('User not found');
        }
    } else {
        Response::error('Method not allowed', 405);
    }

} catch (Exception $e) {
    Response::error('Server error: ' . $e->getMessage(), 500);
}

?>