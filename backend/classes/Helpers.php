<?php
/**
 * JWT Helper Class
 * Handles JWT token creation and validation
 */

class JWT {
    private static $secret_key = JWT_SECRET_KEY;
    private static $algorithm = JWT_ALGORITHM;
    private static $expiration = TOKEN_EXPIRATION;

    public static function encode($payload) {
        $header = json_encode(['typ' => 'JWT', 'alg' => self::$algorithm]);
        $payload['exp'] = time() + self::$expiration;
        $payload['iat'] = time();
        $payload = json_encode($payload);

        $header_encoded = self::base64url_encode($header);
        $payload_encoded = self::base64url_encode($payload);

        $signature = hash_hmac('sha256', $header_encoded . "." . $payload_encoded, self::$secret_key, true);
        $signature_encoded = self::base64url_encode($signature);

        return $header_encoded . "." . $payload_encoded . "." . $signature_encoded;
    }

    public static function decode($jwt) {
        $tokens = explode('.', $jwt);
        if (count($tokens) != 3) {
            return false;
        }

        list($header, $payload, $signature) = $tokens;

        $header_decoded = json_decode(self::base64url_decode($header), true);
        $payload_decoded = json_decode(self::base64url_decode($payload), true);

        if (!$header_decoded || !$payload_decoded) {
            return false;
        }

        // Verify signature
        $signature_check = hash_hmac('sha256', $header . "." . $payload, self::$secret_key, true);
        $signature_check_encoded = self::base64url_encode($signature_check);

        if ($signature !== $signature_check_encoded) {
            return false;
        }

        // Check expiration
        if (isset($payload_decoded['exp']) && $payload_decoded['exp'] < time()) {
            return false;
        }

        return $payload_decoded;
    }

    private static function base64url_encode($data) {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64url_decode($data) {
        return base64_decode(str_pad(strtr($data, '-_', '+/'), strlen($data) % 4, '=', STR_PAD_RIGHT));
    }

    public static function getBearerToken() {
        $headers = self::getAuthorizationHeader();
        if (!empty($headers)) {
            if (preg_match('/Bearer\s(\S+)/', $headers, $matches)) {
                return $matches[1];
            }
        }
        return null;
    }

    private static function getAuthorizationHeader() {
        $headers = null;
        if (isset($_SERVER['Authorization'])) {
            $headers = trim($_SERVER["Authorization"]);
        } else if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $headers = trim($_SERVER["HTTP_AUTHORIZATION"]);
        } elseif (function_exists('apache_request_headers')) {
            $requestHeaders = apache_request_headers();
            $requestHeaders = array_combine(array_map('ucwords', array_keys($requestHeaders)), array_values($requestHeaders));
            if (isset($requestHeaders['Authorization'])) {
                $headers = trim($requestHeaders['Authorization']);
            }
        }
        return $headers;
    }

    public static function validateToken() {
        $token = self::getBearerToken();
        if ($token) {
            $decoded = self::decode($token);
            if ($decoded) {
                return $decoded;
            }
        }
        return false;
    }
}

/**
 * Response Helper Class
 */
class Response {
    public static function json($data, $status_code = 200) {
        http_response_code($status_code);
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function success($data = null, $message = "Success") {
        self::json([
            'status' => 'success',
            'message' => $message,
            'data' => $data
        ]);
    }

    public static function error($message = "Error", $status_code = 400, $errors = null) {
        self::json([
            'status' => 'error',
            'message' => $message,
            'errors' => $errors
        ], $status_code);
    }

    public static function unauthorized($message = "Unauthorized") {
        self::json([
            'status' => 'error',
            'message' => $message
        ], 401);
    }

    public static function forbidden($message = "Forbidden") {
        self::json([
            'status' => 'error',
            'message' => $message
        ], 403);
    }

    public static function notFound($message = "Not found") {
        self::json([
            'status' => 'error',
            'message' => $message
        ], 404);
    }
}

/**
 * Validation Helper Class
 */
class Validator {
    public static function email($email) {
        return filter_var($email, FILTER_VALIDATE_EMAIL);
    }

    public static function required($value) {
        return !empty(trim($value));
    }

    public static function minLength($value, $min) {
        return strlen(trim($value)) >= $min;
    }

    public static function maxLength($value, $max) {
        return strlen(trim($value)) <= $max;
    }

    public static function username($username) {
        return preg_match('/^[a-zA-Z0-9_]{3,20}$/', $username);
    }

    public static function validateRegistration($data) {
        $errors = [];

        if (!self::required($data['username'] ?? '')) {
            $errors['username'] = 'Username is required';
        } elseif (!self::username($data['username'])) {
            $errors['username'] = 'Username must be 3-20 characters, alphanumeric and underscore only';
        }

        if (!self::required($data['email'] ?? '')) {
            $errors['email'] = 'Email is required';
        } elseif (!self::email($data['email'])) {
            $errors['email'] = 'Invalid email format';
        }

        if (!self::required($data['password'] ?? '')) {
            $errors['password'] = 'Password is required';
        } elseif (!self::minLength($data['password'], 6)) {
            $errors['password'] = 'Password must be at least 6 characters';
        }

        if (!self::required($data['full_name'] ?? '')) {
            $errors['full_name'] = 'Full name is required';
        }

        return $errors;
    }

    public static function validateLogin($data) {
        $errors = [];

        if (!self::required($data['email'] ?? '')) {
            $errors['email'] = 'Email is required';
        } elseif (!self::email($data['email'])) {
            $errors['email'] = 'Invalid email format';
        }

        if (!self::required($data['password'] ?? '')) {
            $errors['password'] = 'Password is required';
        }

        return $errors;
    }
}

/**
 * File Upload Helper Class
 */
class FileUpload {
    public static function handleBookUpload($file, $book_id = null) {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new RuntimeException('Invalid parameters.');
        }

        switch ($file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_NO_FILE:
                throw new RuntimeException('No file sent.');
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new RuntimeException('File size exceeded limit.');
            default:
                throw new RuntimeException('Unknown errors.');
        }

        if ($file['size'] > MAX_FILE_SIZE) {
            throw new RuntimeException('File size exceeded limit.');
        }

        $file_info = pathinfo($file['name']);
        $extension = strtolower($file_info['extension']);

        if (!in_array($extension, ALLOWED_BOOK_FORMATS)) {
            throw new RuntimeException('Invalid file format. Allowed: ' . implode(', ', ALLOWED_BOOK_FORMATS));
        }

        $filename = ($book_id ? $book_id . '_' : '') . uniqid() . '.' . $extension;
        $filepath = BOOKS_DIR . $filename;

        if (!move_uploaded_file($file['tmp_name'], $filepath)) {
            throw new RuntimeException('Failed to move uploaded file.');
        }

        return '/uploads/books/' . $filename;
    }

    public static function handleImageUpload($file, $type = 'cover') {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new RuntimeException('Invalid parameters.');
        }

        switch ($file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_NO_FILE:
                throw new RuntimeException('No file sent.');
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new RuntimeException('File size exceeded limit.');
            default:
                throw new RuntimeException('Unknown errors.');
        }

        $file_info = pathinfo($file['name']);
        $extension = strtolower($file_info['extension']);

        if (!in_array($extension, ALLOWED_IMAGE_FORMATS)) {
            throw new RuntimeException('Invalid image format. Allowed: ' . implode(', ', ALLOWED_IMAGE_FORMATS));
        }

        $filename = $type . '_' . uniqid() . '.' . $extension;
        $filepath = COVERS_DIR . $filename;

        if (!move_uploaded_file($file['tmp_name'], $filepath)) {
            throw new RuntimeException('Failed to move uploaded file.');
        }

        return '/uploads/covers/' . $filename;
    }
}

?>