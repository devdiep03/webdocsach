<?php
$pdo = new PDO('mysql:host=localhost;dbname=webdocsach;charset=utf8mb4', 'root', '');

echo "Updating user ID 9 name to 'Hằng'...\n\n";

$stmt = $pdo->prepare("UPDATE users SET full_name = 'Hằng' WHERE id = 9");
$stmt->execute();

echo "✅ Updated successfully!\n\n";

// Verify
$stmt = $pdo->prepare("SELECT id, username, full_name FROM users WHERE id = 9");
$stmt->execute();
$user = $stmt->fetch(PDO::FETCH_ASSOC);

echo "New info:\n";
echo "ID: " . $user['id'] . "\n";
echo "Username: " . $user['username'] . "\n";
echo "Full Name: " . $user['full_name'] . "\n";
?>
