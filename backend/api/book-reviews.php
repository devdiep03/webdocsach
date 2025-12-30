<?php
/**
 * Redirect to books/reviews.php
 * This file exists for backward compatibility
 */

header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Origin");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Forward to correct endpoint
require_once __DIR__ . '/books/reviews.php';
?>
