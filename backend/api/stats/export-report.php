<?php
// Export report API
// Do not set default content type here - will be set based on format

// Handle CORS for multiple ports
$allowedOrigins = [
    'http://localhost:5177',
    'http://localhost:5178', 
    'http://localhost:3000',
    'http://localhost:4173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5177');
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Origin');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Only handle POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

try {
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        throw new Exception('Invalid input data');
    }
    
    $format = $input['format'] ?? 'json';
    $dateRange = $input['date_range'] ?? 30;
    $reportType = $input['report_type'] ?? 'overview';
    
    // Database connection
    require_once '../../config/database.php';
    $database = new Database();
    $pdo = $database->getConnection();
    
    // Calculate date range
    $endDate = date('Y-m-d');
    $startDate = date('Y-m-d', strtotime("-{$dateRange} days"));
    
    // Get comprehensive report data
    $reportData = [];
    
    // Basic statistics
    $statsQuery = "
        SELECT 
            (SELECT COUNT(*) FROM books) as total_books,
            (SELECT COUNT(*) FROM users) as total_users,
            (SELECT COUNT(*) FROM comments) as total_comments,
            (SELECT COUNT(*) FROM books WHERE created_at >= ? AND created_at <= ?) as period_books,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at <= ?) as period_users,
            (SELECT COUNT(*) FROM comments WHERE created_at >= ? AND created_at <= ?) as period_comments
    ";
    
    $statsStmt = $pdo->prepare($statsQuery);
    $statsStmt->execute([
        $startDate, $endDate, // period_books
        $startDate, $endDate, // period_users
        $startDate, $endDate  // period_comments
    ]);
    $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
    
    // Most popular books
    $booksQuery = "
        SELECT 
            b.id,
            b.title,
            b.author,
            b.categories,
            COUNT(c.id) as comment_count,
            SUM(CASE WHEN c.status = 'approved' THEN 1 ELSE 0 END) as approved_comments,
            DATE_FORMAT(b.created_at, '%d/%m/%Y') as created_date
        FROM books b
        LEFT JOIN comments c ON b.id = c.book_id
        WHERE b.created_at >= ? AND b.created_at <= ?
        GROUP BY b.id, b.title, b.author, b.categories, b.created_at
        ORDER BY comment_count DESC, b.created_at DESC
        LIMIT 20
    ";
    
    $booksStmt = $pdo->prepare($booksQuery);
    $booksStmt->execute([$startDate, $endDate]);
    $popularBooks = $booksStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // User activity
    $usersQuery = "
        SELECT 
            u.id,
            u.username,
            u.full_name,
            u.role,
            COUNT(c.id) as comment_count,
            DATE_FORMAT(u.created_at, '%d/%m/%Y') as join_date,
            CASE 
                WHEN u.created_at >= ? THEN 'Mới'
                ELSE 'Cũ'
            END as user_type
        FROM users u
        LEFT JOIN comments c ON u.id = c.user_id
        GROUP BY u.id, u.username, u.full_name, u.role, u.created_at
        ORDER BY comment_count DESC, u.created_at DESC
        LIMIT 50
    ";
    
    $usersStmt = $pdo->prepare($usersQuery);
    $usersStmt->execute([
        $startDate           // user_type threshold only
    ]);
    $userActivity = $usersStmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Category distribution - split comma-separated categories
    $booksForCategories = $pdo->prepare("
        SELECT categories FROM books 
        WHERE created_at >= ? AND created_at <= ? 
        AND categories IS NOT NULL AND categories != ''
    ");
    $booksForCategories->execute([$startDate, $endDate]);
    $bookCategories = $booksForCategories->fetchAll(PDO::FETCH_ASSOC);
    
    // Process categories and count
    $categoryCount = [];
    foreach ($bookCategories as $book) {
        $cats = array_map('trim', explode(',', $book['categories']));
        foreach ($cats as $cat) {
            if (!empty($cat)) {
                if (!isset($categoryCount[$cat])) {
                    $categoryCount[$cat] = ['book_count' => 0, 'total_comments' => 0];
                }
                $categoryCount[$cat]['book_count']++;
            }
        }
    }
    
    // Get comment counts for each category
    foreach ($categoryCount as $category => &$data) {
        $commentQuery = "
            SELECT COUNT(c.id) as comment_count
            FROM books b
            LEFT JOIN comments c ON b.id = c.book_id
            WHERE b.categories LIKE ? AND b.created_at >= ? AND b.created_at <= ?
        ";
        $commentStmt = $pdo->prepare($commentQuery);
        $commentStmt->execute(['%' . $category . '%', $startDate, $endDate]);
        $result = $commentStmt->fetch(PDO::FETCH_ASSOC);
        $data['total_comments'] = $result['comment_count'] ?? 0;
    }
    
    // Convert to format expected by rest of code
    $categories = [];
    foreach ($categoryCount as $category => $data) {
        $categories[] = [
            'categories' => $category,
            'book_count' => $data['book_count'],
            'total_comments' => $data['total_comments']
        ];
    }
    
    // Sort by book count descending
    usort($categories, function($a, $b) {
        return $b['book_count'] - $a['book_count'];
    });
    
    // Prepare report data
    $reportData = [
        'report_info' => [
            'title' => 'Báo cáo WebDocSach',
            'type' => $reportType,
            'period' => "{$startDate} đến {$endDate}",
            'generated_at' => date('d/m/Y H:i:s'),
            'generated_by' => 'Hệ thống Admin'
        ],
        'summary' => [
            'total_books' => $stats['total_books'],
            'total_users' => $stats['total_users'], 
            'total_comments' => $stats['total_comments'],
            'period_books' => $stats['period_books'],
            'period_users' => $stats['period_users'],
            'period_comments' => $stats['period_comments']
        ],
        'popular_books' => $popularBooks,
        'user_activity' => $userActivity,
        'categories' => $categories
    ];
    
    // Handle different export formats
    if ($format === 'pdf') {
        // Use TCPDF library for real PDF generation
        require_once '../../libraries/tcpdf/tcpdf.php';
        
        // Create new PDF document
        $pdf = new TCPDF(PDF_PAGE_ORIENTATION, PDF_UNIT, PDF_PAGE_FORMAT, true, 'UTF-8', false);
        
        // Set document information
        $pdf->SetCreator('WebDocSach System');
        $pdf->SetAuthor('WebDocSach Admin');
        $pdf->SetTitle('Báo cáo WebDocSach - ' . ucfirst($reportType));
        $pdf->SetSubject('Báo cáo thống kê hệ thống');
        
        // Set default header data (avoid special characters)
        $headerText = 'Loai: ' . ucfirst($reportType) . ' | Ngay: ' . date('d/m/Y');
        $pdf->SetHeaderData('', 0, 'BAO CAO WEBDOCSACH', $headerText);
        
        // Set header and footer fonts
        $pdf->setHeaderFont(Array(PDF_FONT_NAME_MAIN, '', PDF_FONT_SIZE_MAIN));
        $pdf->setFooterFont(Array(PDF_FONT_NAME_DATA, '', PDF_FONT_SIZE_DATA));
        
        // Set default monospaced font
        $pdf->SetDefaultMonospacedFont(PDF_FONT_MONOSPACED);
        
        // Set margins
        $pdf->SetMargins(PDF_MARGIN_LEFT, PDF_MARGIN_TOP, PDF_MARGIN_RIGHT);
        $pdf->SetHeaderMargin(PDF_MARGIN_HEADER);
        $pdf->SetFooterMargin(PDF_MARGIN_FOOTER);
        
        // Set auto page breaks
        $pdf->SetAutoPageBreak(TRUE, PDF_MARGIN_BOTTOM);
        
        // Add a page
        $pdf->AddPage();
        
        // Set font for content
        $pdf->SetFont('dejavusans', '', 12);
        
        // Build PDF content with better formatting
        $html = '<style>
            body { font-family: dejavusans, sans-serif; font-size: 10px; }
            h1 { color: #333; text-align: center; margin-bottom: 15px; font-size: 16px; }
            h2 { color: #666; border-bottom: 1px solid #ccc; padding-bottom: 3px; margin-top: 15px; margin-bottom: 10px; font-size: 12px; }
            table { border-collapse: collapse; width: 100%; margin-bottom: 15px; table-layout: fixed; }
            th { background-color: #f2f2f2; font-weight: bold; padding: 6px; border: 1px solid #ddd; text-align: center; font-size: 9px; }
            td { padding: 5px; border: 1px solid #ddd; vertical-align: top; font-size: 8px; word-wrap: break-word; }
            .summary-table { margin-bottom: 20px; table-layout: auto; }
            .summary-table td { padding: 8px; font-size: 10px; }
            .center { text-align: center; }
            .books-table th:nth-child(1) { width: 6%; }
            .books-table th:nth-child(2) { width: 35%; }
            .books-table th:nth-child(3) { width: 25%; }
            .books-table th:nth-child(4) { width: 20%; }
            .books-table th:nth-child(5) { width: 14%; }
            .categories-table th:nth-child(1) { width: 60%; }
            .categories-table th:nth-child(2) { width: 20%; }
            .categories-table th:nth-child(3) { width: 20%; }
        </style>
        
        <h1>BÁO CÁO WEBDOCSACH</h1>
        
        <h2>TỔNG QUAN HỆ THỐNG</h2>
        <table class="summary-table">
            <tr>
                <td width="50%"><strong>Tổng số sách:</strong></td>
                <td width="50%" class="center">' . $stats['total_books'] . '</td>
            </tr>
            <tr>
                <td><strong>Tổng số người dùng:</strong></td>
                <td class="center">' . $stats['total_users'] . '</td>
            </tr>
            <tr>
                <td><strong>Tổng số bình luận:</strong></td>
                <td class="center">' . $stats['total_comments'] . '</td>
            </tr>
            <tr>
                <td><strong>Sách mới (trong kỳ):</strong></td>
                <td class="center">' . $stats['period_books'] . '</td>
            </tr>
            <tr>
                <td><strong>Người dùng mới (trong kỳ):</strong></td>
                <td class="center">' . $stats['period_users'] . '</td>
            </tr>
            <tr>
                <td><strong>Bình luận mới (trong kỳ):</strong></td>
                <td class="center">' . $stats['period_comments'] . '</td>
            </tr>
        </table>
        
        <h2>SÁCH PHỔ BIẾN</h2>
        <table class="books-table">
            <thead>
                <tr>
                    <th>STT</th>
                    <th>Tên sách</th>
                    <th>Tác giả</th>
                    <th>Thể loại</th>
                    <th>Bình luận</th>
                </tr>
            </thead>
            <tbody>';
        
        foreach ($popularBooks as $index => $book) {
            $bookCategories = !empty($book['categories']) ? $book['categories'] : 'Chưa phân loại';
            $html .= '<tr>
                <td style="padding: 6px; text-align: center;">' . ($index + 1) . '</td>
                <td style="padding: 6px; text-align: left;">' . htmlspecialchars($book['title']) . '</td>
                <td style="padding: 6px; text-align: left;">' . htmlspecialchars($book['author'] ?: 'Không rõ') . '</td>
                <td style="padding: 6px; text-align: left;">' . htmlspecialchars($bookCategories) . '</td>
                <td style="padding: 6px; text-align: center;">' . $book['comment_count'] . '</td>
            </tr>';
        }
        
        $html .= '</tbody>
        </table>
        
        <h2>PHÂN BỐ THỂ LOẠI</h2>
        <table class="categories-table">
            <thead>
                <tr>
                    <th>Thể loại</th>
                    <th>Số lượng sách</th>
                    <th>Số bình luận</th>
                </tr>
            </thead>
            <tbody>';
        
        foreach ($categories as $category) {
            $html .= '<tr>
                <td>' . htmlspecialchars($category['categories']) . '</td>
                <td class="center">' . $category['book_count'] . '</td>
                <td class="center">' . $category['total_comments'] . '</td>
            </tr>';
        }
        
        $html .= '</tbody>
        </table>';
        
        // Print text using writeHTML
        $pdf->writeHTML($html, true, false, true, false, '');
        
        // Clean any output buffer
        if (ob_get_level()) {
            ob_clean();
        }
        
        // Close and output PDF document
        $filename = 'report_' . $reportType . '_' . date('Y-m-d') . '.pdf';
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Content-Length: ' . strlen($pdf->Output($filename, 'S')));
        echo $pdf->Output($filename, 'S');
        
    } elseif ($format === 'excel') {
        // Use XLSXWriter library for real Excel generation
        require_once '../../libraries/xlsxwriter/xlsxwriter.class.php';
        
        $filename = 'report_' . $reportType . '_' . date('Y-m-d') . '.xlsx';
        
        // Create Excel writer
        $writer = new XLSXWriter();
        
        // Sheet 1: Tổng quan
        $overview_data = [
            ['Chỉ số', 'Giá trị'],
            ['Tổng số sách', $stats['total_books']],
            ['Tổng số người dùng', $stats['total_users']],
            ['Tổng số bình luận', $stats['total_comments']],
            ['Sách mới (kỳ này)', $stats['period_books']],
            ['Người dùng mới (kỳ này)', $stats['period_users']],
            ['Bình luận mới (kỳ này)', $stats['period_comments']],
        ];
        
        $header_style = ['font-style' => 'bold', 'fill' => '#f2f2f2'];
        $writer->writeSheetHeader('Tổng quan', ['Chỉ số' => 'string', 'Giá trị' => 'integer'], $header_style);
        
        foreach ($overview_data as $row) {
            if ($row[0] === 'Chỉ số') continue; // Skip header row
            $writer->writeSheetRow('Tổng quan', $row);
        }
        
        // Sheet 2: Sách phổ biến
        $books_header = ['STT' => 'integer', 'Tên sách' => 'string', 'Tác giả' => 'string', 'Thể loại' => 'string', 'Số bình luận' => 'integer', 'Ngày tạo' => 'string'];
        $writer->writeSheetHeader('Sách phổ biến', $books_header, $header_style);
        
        foreach ($popularBooks as $index => $book) {
            $writer->writeSheetRow('Sách phổ biến', [
                $index + 1,
                $book['title'],
                $book['author'] ?: 'Không rõ',
                $book['categories'] ?: 'Chưa phân loại',
                (int)$book['comment_count'],
                isset($book['created_date']) ? $book['created_date'] : 'Không rõ'
            ]);
        }
        
        // Sheet 3: Phân bố thể loại
        $categories_header = ['Thể loại' => 'string', 'Số lượng sách' => 'integer', 'Số bình luận' => 'integer'];
        $writer->writeSheetHeader('Phân bố thể loại', $categories_header, $header_style);
        
        foreach ($categories as $category) {
            $writer->writeSheetRow('Phân bố thể loại', [
                $category['categories'] ?: 'Không xác định',
                (int)$category['book_count'],
                (int)$category['total_comments']
            ]);
        }
        
        // Sheet 4: Hoạt động người dùng (if available)
        if (!empty($userActivity)) {
            $users_header = ['STT' => 'integer', 'Tên đăng nhập' => 'string', 'Họ tên' => 'string', 'Vai trò' => 'string', 'Số bình luận' => 'integer', 'Loại' => 'string', 'Ngày tham gia' => 'string'];
            $writer->writeSheetHeader('Hoạt động người dùng', $users_header, $header_style);
            
            foreach ($userActivity as $index => $user) {
                $writer->writeSheetRow('Hoạt động người dùng', [
                    $index + 1,
                    $user['username'],
                    $user['full_name'] ?: 'Không rõ',
                    $user['role'] === 'admin' ? 'Quản trị viên' : 'Người dùng',
                    (int)$user['comment_count'],
                    $user['user_type'] === 'new' ? 'Mới' : 'Cũ',
                    isset($user['created_at']) ? date('d/m/Y', strtotime($user['created_at'])) : (isset($user['join_date']) ? $user['join_date'] : 'Không rõ')
                ]);
            }
        }
        
        // Clean any output buffer
        if (ob_get_level()) {
            ob_clean();
        }
        
        // Output Excel file
        $excelContent = $writer->writeToString();
        header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Content-Length: ' . strlen($excelContent));
        header('Cache-Control: max-age=0');
        
        echo $excelContent;
        
    } else {
        // Return JSON format
        echo json_encode([
            'success' => true,
            'data' => $reportData,
            'format' => $format
        ], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>