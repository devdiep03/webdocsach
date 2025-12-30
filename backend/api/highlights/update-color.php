<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

try {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Debug logging
    error_log("Update highlight color - Input: " . json_encode($input));
    
    if (!$input) {
        throw new Exception('Invalid JSON input');
    }

    $highlight_id = $input['highlight_id'] ?? null;
    $highlight_color = $input['highlight_color'] ?? 'yellow';

    if (!$highlight_id) {
        throw new Exception('Missing highlight_id');
    }

    // Database connection
    $mysqli = new mysqli('localhost', 'root', '', 'webdocsach');
    
    if ($mysqli->connect_error) {
        throw new Exception('Database connection failed: ' . $mysqli->connect_error);
    }

    // First check if highlight exists
    $check_stmt = $mysqli->prepare("SELECT id, user_id, color_code FROM highlights WHERE id = ?");
    $check_stmt->bind_param("i", $highlight_id);
    $check_stmt->execute();
    $result = $check_stmt->get_result();
    
    if ($result->num_rows === 0) {
        error_log("Highlight not found - ID: $highlight_id");
        throw new Exception("No highlight found with ID: $highlight_id");
    }
    
    $existing = $result->fetch_assoc();
    error_log("Found highlight - ID: $highlight_id, User: {$existing['user_id']}, Current color: {$existing['color_code']}");

    // Update highlight color
    $stmt = $mysqli->prepare("UPDATE highlights SET color_code = ? WHERE id = ?");
    $stmt->bind_param("si", $highlight_color, $highlight_id);
    
    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            error_log("Successfully updated highlight $highlight_id to color $highlight_color");
            echo json_encode([
                'success' => true,
                'message' => 'Highlight color updated successfully',
                'highlight_id' => $highlight_id,
                'old_color' => $existing['color_code'],
                'new_color' => $highlight_color
            ]);
        } else {
            // No rows affected - color might be same as before
            error_log("No rows affected when updating highlight $highlight_id - color may be unchanged");
            echo json_encode([
                'success' => true,
                'message' => 'Color is already set',
                'highlight_id' => $highlight_id
            ]);
        }
    } else {
        throw new Exception('Failed to update highlight color: ' . $stmt->error);
    }

    $stmt->close();
    $mysqli->close();

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>