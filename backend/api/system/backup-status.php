<?php
// Backup status API
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Database connection
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Get backup directory info
    $backupDir = dirname(__DIR__, 2) . '/backups';
    $sqlBackupDir = dirname(__DIR__, 2) . '/sql/backups';
    
    // Initialize backup status
    $backupStatus = [
        'database' => [
            'enabled' => true,
            'last_backup' => null,
            'last_backup_size' => 0,
            'backup_count' => 0,
            'status' => 'unknown'
        ],
        'files' => [
            'enabled' => false,
            'last_backup' => null,
            'last_backup_size' => 0,
            'backup_count' => 0,
            'status' => 'disabled'
        ],
        'storage' => [
            'backup_dir' => $backupDir,
            'sql_backup_dir' => $sqlBackupDir,
            'total_size' => 0,
            'available_space' => disk_free_space(dirname(__DIR__))
        ],
        'schedule' => [
            'auto_backup' => false,
            'frequency' => 'weekly',
            'next_scheduled' => null
        ]
    ];
    
    // Check SQL backup directory
    if (is_dir($sqlBackupDir)) {
        $sqlFiles = glob($sqlBackupDir . '/*.sql');
        if ($sqlFiles) {
            $backupStatus['database']['backup_count'] = count($sqlFiles);
            
            // Get latest backup info
            $latestFile = '';
            $latestTime = 0;
            foreach ($sqlFiles as $file) {
                $fileTime = filemtime($file);
                if ($fileTime > $latestTime) {
                    $latestTime = $fileTime;
                    $latestFile = $file;
                }
            }
            
            if ($latestFile) {
                $backupStatus['database']['last_backup'] = date('Y-m-d H:i:s', $latestTime);
                $backupStatus['database']['last_backup_size'] = filesize($latestFile);
                
                // Determine backup status based on age
                $daysSinceBackup = (time() - $latestTime) / 86400;
                if ($daysSinceBackup < 1) {
                    $backupStatus['database']['status'] = 'recent';
                } elseif ($daysSinceBackup < 7) {
                    $backupStatus['database']['status'] = 'good';
                } elseif ($daysSinceBackup < 30) {
                    $backupStatus['database']['status'] = 'warning';
                } else {
                    $backupStatus['database']['status'] = 'outdated';
                }
            }
            
            // Calculate total backup size
            $totalSize = 0;
            foreach ($sqlFiles as $file) {
                $totalSize += filesize($file);
            }
            $backupStatus['storage']['total_size'] = $totalSize;
        }
    } else {
        $backupStatus['database']['status'] = 'no_backups';
    }
    
    // Check general backup directory
    if (is_dir($backupDir)) {
        $allBackupFiles = glob($backupDir . '/*');
        if ($allBackupFiles) {
            $backupStatus['files']['backup_count'] = count($allBackupFiles);
            $backupStatus['files']['enabled'] = true;
        }
    }
    
    // Get database size for reference
    $dbSizeQuery = "
        SELECT 
            ROUND(SUM(data_length + index_length) / 1024 / 1024, 1) AS db_size_mb
        FROM information_schema.tables 
        WHERE table_schema = 'webdocsach'
    ";
    $sizeResult = $pdo->query($dbSizeQuery)->fetch(PDO::FETCH_ASSOC);
    $backupStatus['storage']['database_size'] = ($sizeResult['db_size_mb'] ?: 0) * 1024 * 1024; // Convert to bytes
    
    // Get recent backup history
    $backupHistory = [];
    if (is_dir($sqlBackupDir)) {
        $sqlFiles = glob($sqlBackupDir . '/*.sql');
        foreach ($sqlFiles as $file) {
            $backupHistory[] = [
                'filename' => basename($file),
                'created_at' => date('Y-m-d H:i:s', filemtime($file)),
                'size' => filesize($file),
                'type' => 'database'
            ];
        }
        
        // Sort by creation time (newest first)
        usort($backupHistory, function($a, $b) {
            return strtotime($b['created_at']) - strtotime($a['created_at']);
        });
        
        // Keep only last 10 backups
        $backupHistory = array_slice($backupHistory, 0, 10);
    }
    
    // Success response
    echo json_encode([
        'success' => true,
        'data' => [
            'status' => $backupStatus,
            'history' => $backupHistory,
            'recommendations' => [
                'backup_frequency' => $backupStatus['database']['status'] === 'outdated' ? 'Create a backup soon' : 'Backup schedule is adequate',
                'storage_cleanup' => count($backupHistory) > 5 ? 'Consider cleaning up old backups' : 'Storage usage is reasonable'
            ]
        ],
        'generated_at' => date('Y-m-d H:i:s')
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'debug_info' => [
            'file' => __FILE__,
            'line' => $e->getLine()
        ]
    ], JSON_UNESCAPED_UNICODE);
}
?>