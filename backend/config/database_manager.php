<?php
/**
 * Optimized Database Connection Manager
 * Prevents connection leaks and manages connection pooling
 */

class DatabaseManager {
    private static $instance = null;
    private $connection = null;
    private $connectionCount = 0;
    private $maxConnections = 5;
    
    // Database configuration
    private $host = 'localhost';
    private $dbname = 'webdocsach';
    private $username = 'root';
    private $password = '';
    private $charset = 'utf8mb4';
    
    private function __construct() {
        // Private constructor prevents multiple instances
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new DatabaseManager();
        }
        return self::$instance;
    }
    
    public function getConnection() {
        if ($this->connection === null || !$this->isConnectionAlive()) {
            $this->createConnection();
        }
        return $this->connection;
    }
    
    private function createConnection() {
        try {
            $dsn = "mysql:host={$this->host};dbname={$this->dbname};charset={$this->charset}";
            
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_PERSISTENT => false, // Disable persistent connections to prevent leaks
                PDO::ATTR_TIMEOUT => 10,        // Connection timeout
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET sql_mode='STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'"
            ];
            
            $this->connection = new PDO($dsn, $this->username, $this->password, $options);
            $this->connectionCount++;
            
            // Force UTF-8 encoding for Vietnamese text
            $this->connection->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
            $this->connection->exec("SET CHARACTER SET utf8mb4");
            $this->connection->exec("SET character_set_connection=utf8mb4");
            
            // Set session timeout to prevent hanging connections
            $this->connection->exec("SET SESSION wait_timeout = 60");
            $this->connection->exec("SET SESSION interactive_timeout = 120");
            
        } catch (PDOException $e) {
            error_log("Database connection error: " . $e->getMessage());
            throw new Exception("Database connection failed: " . $e->getMessage());
        }
    }
    
    private function isConnectionAlive() {
        if ($this->connection === null) {
            return false;
        }
        
        try {
            $this->connection->query('SELECT 1');
            return true;
        } catch (PDOException $e) {
            return false;
        }
    }
    
    public function closeConnection() {
        if ($this->connection !== null) {
            $this->connection = null;
            $this->connectionCount--;
        }
    }
    
    public function getConnectionCount() {
        return $this->connectionCount;
    }
    
    // Execute query with automatic connection management
    public function query($sql, $params = []) {
        $connection = $this->getConnection();
        
        try {
            if (empty($params)) {
                $stmt = $connection->query($sql);
            } else {
                $stmt = $connection->prepare($sql);
                $stmt->execute($params);
            }
            return $stmt;
        } catch (PDOException $e) {
            error_log("Query error: " . $e->getMessage() . " SQL: " . $sql);
            throw $e;
        }
    }
    
    // Execute prepared statement
    public function prepare($sql) {
        $connection = $this->getConnection();
        return $connection->prepare($sql);
    }
    
    // Get last insert ID
    public function lastInsertId() {
        $connection = $this->getConnection();
        return $connection->lastInsertId();
    }
    
    // Start transaction
    public function beginTransaction() {
        $connection = $this->getConnection();
        return $connection->beginTransaction();
    }
    
    // Commit transaction
    public function commit() {
        $connection = $this->getConnection();
        return $connection->commit();
    }
    
    // Rollback transaction
    public function rollback() {
        $connection = $this->getConnection();
        return $connection->rollBack();
    }
    
    // Cleanup method to be called at script end
    public function cleanup() {
        $this->closeConnection();
    }
    
    public function __destruct() {
        $this->cleanup();
    }
}

// Global helper function
function getDB() {
    return DatabaseManager::getInstance();
}

// Register shutdown function to cleanup connections
register_shutdown_function(function() {
    if (DatabaseManager::getInstance()) {
        DatabaseManager::getInstance()->cleanup();
    }
});

// Exception handler for database errors
set_exception_handler(function($exception) {
    error_log("Uncaught exception: " . $exception->getMessage());
    if (DatabaseManager::getInstance()) {
        DatabaseManager::getInstance()->cleanup();
    }
    
    // Return JSON error for API calls
    if (strpos($_SERVER['REQUEST_URI'], '/api/') !== false) {
        header('Content-Type: application/json');
        http_response_code(500);
        echo json_encode(['error' => 'Database error occurred']);
    }
    exit(1);
});
?>