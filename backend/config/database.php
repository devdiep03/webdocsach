<?php
/**
 * Database Configuration
 * Web Đọc Sách AI - Backend
 */

class Database {
    private $host = 'localhost';
    private $db_name = 'webdocsach';
    private $username = 'root';
    private $password = '';
    private $charset = 'utf8mb4';
    public $conn;

    public function getConnection() {
        $this->conn = null;
        
        try {
            $dsn = "mysql:host=" . $this->host . ";dbname=" . $this->db_name . ";charset=" . $this->charset;
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci"
            ];
            
            $this->conn = new PDO($dsn, $this->username, $this->password, $options);
            
            // Set charset explicitly
            $this->conn->exec("SET CHARACTER SET utf8mb4");
            $this->conn->exec("SET NAMES utf8mb4");
            
        } catch(PDOException $exception) {
            echo "Connection error: " . $exception->getMessage();
        }
        
        return $this->conn;
    }
    
    public function testConnection() {
        try {
            $connection = $this->getConnection();
            if ($connection) {
                return [
                    'status' => 'success',
                    'message' => 'Database connected successfully',
                    'database' => $this->db_name,
                    'host' => $this->host
                ];
            }
        } catch (Exception $e) {
            return [
                'status' => 'error',
                'message' => 'Database connection failed: ' . $e->getMessage()
            ];
        }
    }
}

// Environment configuration
define('JWT_SECRET_KEY', 'webdocsach_ai_secret_key_2025');
define('JWT_ALGORITHM', 'HS256');
define('TOKEN_EXPIRATION', 3600 * 24 * 7); // 7 days

// File upload configuration
define('MAX_FILE_SIZE', 50 * 1024 * 1024); // 50MB
define('ALLOWED_BOOK_FORMATS', ['pdf', 'epub', 'txt']);
define('ALLOWED_IMAGE_FORMATS', ['jpg', 'jpeg', 'png', 'webp']);

// Upload directories
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('BOOKS_DIR', UPLOAD_DIR . 'books/');
define('COVERS_DIR', UPLOAD_DIR . 'covers/');

// AI Configuration - Groq API
define('OPENAI_API_KEY', getenv('GROQ_API_KEY'));
define('OPENAI_MODEL', 'llama3-8b-8192'); // Groq model
define('OPENAI_API_URL', 'https://api.groq.com/openai/v1/chat/completions'); // Groq endpoint
define('OPENAI_EMBEDDING_MODEL', 'text-embedding-ada-002'); // For embeddings (OpenAI compatible)

// AI System Configuration
define('AI_RATE_LIMIT_PER_MINUTE', 60);
define('AI_CACHE_TTL', 3600);
define('AI_MAX_QUERY_LENGTH', 1000);

// CORS settings
function setupCORS() {
    // Only setup CORS if this is a direct request, not included file
    if (isset($_SERVER['REQUEST_METHOD']) && !headers_sent()) {
        // Allow from any origin
        if (isset($_SERVER['HTTP_ORIGIN'])) {
            header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Max-Age: 86400');    // cache for 1 day
        }

        // Access-Control headers are received during OPTIONS requests
        if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
            if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD']))
                header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE");

            if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']))
                header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");

            exit(0);
        }
    }
}

// Only setup CORS and headers when this file is accessed directly as an API endpoint
// Not when included by other files
if (basename($_SERVER['SCRIPT_NAME']) === 'database.php') {
    setupCORS();
    header('Content-Type: application/json; charset=utf-8');
}

?>