<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin, X-Requested-With');
header('Access-Control-Allow-Credentials: true');

// FORCE CACHE BUSTING
header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Clear ALL sessions and cache
session_start();
session_destroy();

// Clear storage files
$storageDir = __DIR__ . '/storage/';
if (is_dir($storageDir)) {
    $files = glob($storageDir . 'context_*.json');
    $cleared = 0;
    foreach ($files as $file) {
        if (unlink($file)) {
            $cleared++;
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => "Cleared $cleared session files and reset PHP session",
        'timestamp' => time()
    ], JSON_UNESCAPED_UNICODE);
} else {
    echo json_encode([
        'success' => true,
        'message' => "PHP session destroyed (no storage directory found)",
        'timestamp' => time()
    ], JSON_UNESCAPED_UNICODE);
}
?>