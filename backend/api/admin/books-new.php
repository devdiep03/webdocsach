<?php
header("Access-Control-Allow-Origin: http://localhost:5177");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");  
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");
header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');
header('Last-Modified: ' . gmdate('D, d M Y H:i:s') . ' GMT');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';

// Initialize database connection - use direct PDO like working files
try {
    $pdo = new PDO("mysql:host=localhost;dbname=webdocsach;charset=utf8mb4", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_AUTOCOMMIT, true); // Force autocommit
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            // Lấy danh sách sách với phân trang
            $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
            $search = isset($_GET['search']) ? $_GET['search'] : '';
            $status = isset($_GET['status']) ? $_GET['status'] : 'all';
            $offset = ($page - 1) * $limit;
            
            $whereClause = "WHERE 1=1";
            $params = [];
            
            if (!empty($search)) {
                $whereClause .= " AND (title LIKE ? OR author LIKE ? OR description LIKE ?)";
                $searchParam = "%$search%";
                $params = [$searchParam, $searchParam, $searchParam];
            }
            
            // Đếm tổng số sách
            $countStmt = $pdo->prepare("SELECT COUNT(*) FROM books $whereClause");
            $countStmt->execute($params);
            $totalBooks = $countStmt->fetchColumn();
            
            // Lấy danh sách sách (tối ưu: lấy tất cả field cần thiết trong 1 query)
            $sql = "
                SELECT 
                    id, title, author, description, cover_image_url, is_active,
                    categories, difficulty_level, 
                    (SELECT COUNT(*) FROM book_chapters bc WHERE bc.book_id = books.id) as chapter_count,
                    COALESCE(total_pages, 0) as page_count,
                    (SELECT COUNT(*) FROM book_chapters bc2 WHERE bc2.book_id = books.id) as chapters,
                    COALESCE(total_pages, 0) as total_pages,
                    COALESCE(reading_time_minutes, 0) as reading_time_minutes,
                    created_at, updated_at
                FROM books 
                $whereClause 
                ORDER BY id DESC 
                LIMIT $limit OFFSET $offset
            ";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calculate actual pages from chapters content for each book
            foreach ($books as &$book) {
                $calculated_pages = 0;
                $WORDS_PER_PAGE = 400;
                
                // Get chapters for this book
                $chaptersStmt = $pdo->prepare("SELECT content FROM book_chapters WHERE book_id = ?");
                $chaptersStmt->execute([$book['id']]);
                $bookChapters = $chaptersStmt->fetchAll(PDO::FETCH_ASSOC);
                
                if (!empty($bookChapters)) {
                    foreach ($bookChapters as $chapter) {
                        if (!empty($chapter["content"])) {
                            $words = str_word_count(strip_tags($chapter["content"]));
                            $pages_in_chapter = max(1, ceil($words / $WORDS_PER_PAGE));
                            $calculated_pages += $pages_in_chapter;
                        } else {
                            $calculated_pages += 1; // Empty chapter = 1 page
                        }
                    }
                }
                
                // Sử dụng total_pages từ database (đã được cập nhật đúng)
                if ($book['total_pages'] > 0) {
                    // Dùng giá trị từ database (đã cập nhật đúng)
                    $book['page_count'] = $book['total_pages'];
                    $book['calculated_from_chapters'] = false;
                } else if ($calculated_pages > 0) {
                    // Fallback: tính từ chapters nếu database trống
                    $book['total_pages'] = $calculated_pages;
                    $book['page_count'] = $calculated_pages;
                    $book['calculated_from_chapters'] = true;
                } else {
                    $book['calculated_from_chapters'] = false;
                }
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'books' => $books,
                    'pagination' => [
                        'current_page' => $page,
                        'total_pages' => ceil($totalBooks / $limit),
                        'total_books' => $totalBooks,
                        'limit' => $limit
                    ]
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'POST':
            // Thêm sách mới
            $rawInput = file_get_contents('php://input');
            $input = json_decode($rawInput, true);
            
            // DEBUG: Check if category exists
            $categoryValue = $input['category'] ?? $input['categories'] ?? $input['thể loại'] ?? 'Chưa phân loại';
            
            // Ensure we have a valid category value
            if (empty($categoryValue) || $categoryValue === 'NOT_FOUND' || $categoryValue === 'Tất cả thể loại') {
                $categoryValue = 'Chưa phân loại';
            }
            
            if (!$input || !isset($input['title']) || !isset($input['author'])) {
                throw new Exception('Thiếu thông tin title hoặc author');
            }
            
            // Don't set default cover, let it be NULL if not provided
            $coverImageUrl = !empty($input['cover_image_url']) ? $input['cover_image_url'] : null;
            
            $stmt = $pdo->prepare("
                INSERT INTO books (title, author, description, cover_image_url, categories) 
                VALUES (?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $input['title'],
                $input['author'],
                $input['description'] ?? '',
                $coverImageUrl,
                $categoryValue
            ]);
            
            $bookId = $pdo->lastInsertId();
            
            // Tạo chapters nếu có content
            if (!empty($input['content']) && $input['contentMethod'] === 'text') {
                $content = trim($input['content']);
                
                // Phát hiện và chia chapters theo pattern "Chương X"
                if (preg_match('/Chương\s+\d+/i', $content)) {
                    // Chia theo pattern "Chương X" - giữ nguyên từ "Chương"
                    $chapters = preg_split('/(?=Chương\s+\d+)/i', $content, -1, PREG_SPLIT_NO_EMPTY);
                } else {
                    // Không có pattern "Chương" - tạo một chapter duy nhất
                    $chapters = [$content];
                }
                
                foreach ($chapters as $index => $chapterContent) {
                    $chapterContent = trim($chapterContent);
                    if (!empty($chapterContent)) {
                        // Trích xuất title từ dòng đầu tiên
                        $lines = explode("\n", $chapterContent);
                        $firstLine = trim($lines[0]);
                        
                        if (preg_match('/Chương\s+\d+/i', $firstLine)) {
                            $chapterTitle = $firstLine; // Dùng cả dòng làm title
                            // Nội dung = bỏ dòng title
                            $contentLines = array_slice($lines, 1);
                            $chapterBody = trim(implode("\n", $contentLines));
                        } else {
                            $chapterTitle = "Chương " . ($index + 1);
                            $chapterBody = $chapterContent; // Toàn bộ content
                        }
                        
                        $chapterStmt = $pdo->prepare("
                            INSERT INTO book_chapters (book_id, chapter_number, title, content, word_count) 
                            VALUES (?, ?, ?, ?, ?)
                        ");
                        
                        $wordCount = str_word_count($chapterBody);
                        
                        $chapterStmt->execute([
                            $bookId,
                            $index + 1,
                            $chapterTitle,
                            $chapterBody,
                            $wordCount
                        ]);
                    }
                }
            }

            // Determine actual chapters inserted
            $actualChaptersCount = 0;
            $countStmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM book_chapters WHERE book_id = ?");
            $countStmt->execute([$bookId]);
            $cntRow = $countStmt->fetch(PDO::FETCH_ASSOC);
            if ($cntRow && isset($cntRow['cnt'])) {
                $actualChaptersCount = (int)$cntRow['cnt'];
            }

            echo json_encode([
                'success' => true,
                'message' => 'Thêm sách thành công',
                'data' => ['book_id' => $bookId],
                'debug' => [
                    'category_sent' => $categoryValue,
                    'content_method' => $input['contentMethod'] ?? 'none',
                    'chapters_created' => !empty($input['content']) ? count(preg_split('/\n\s*\n/', trim($input['content']))) : 0,
                    'chapters_created_actual' => $actualChaptersCount
                ]
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'PUT':
            // Cập nhật sách
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['id'])) {
                throw new Exception('Thiếu ID sách');
            }
            
            $updateFields = [];
            $params = [];
            
            if (isset($input['title'])) {
                $updateFields[] = "title = ?";
                $params[] = $input['title'];
            }
            if (isset($input['author'])) {
                $updateFields[] = "author = ?";
                $params[] = $input['author'];
            }
            if (isset($input['description'])) {
                $updateFields[] = "description = ?";
                $params[] = $input['description'];
            }
            if (isset($input['cover_image_url'])) {
                $updateFields[] = "cover_image_url = ?";
                $params[] = $input['cover_image_url'];
            }
            if (isset($input['category'])) {
                $updateFields[] = "categories = ?";
                $params[] = $input['category'];
            }
            
            if (empty($updateFields)) {
                throw new Exception('Không có thông tin để cập nhật');
            }
            
            $updateFields[] = "updated_at = NOW()";
            $params[] = $input['id'];
            
            $stmt = $pdo->prepare("
                UPDATE books SET " . implode(', ', $updateFields) . " WHERE id = ?
            ");
            
            $stmt->execute($params);
            
            // Update chapters if content is provided
            if (isset($input['content']) && !empty(trim($input['content']))) {
                $content = trim($input['content']);
                $bookId = $input['id'];
                
                // Delete existing chapters for this book
                $deleteChaptersStmt = $pdo->prepare("DELETE FROM book_chapters WHERE book_id = ?");
                $deleteChaptersStmt->execute([$bookId]);
                
                // Create new chapters from content
                if (preg_match('/Chương\s+\d+/i', $content)) {
                    // Split by chapter pattern
                    $chapters = preg_split('/(?=Chương\s+\d+)/i', $content, -1, PREG_SPLIT_NO_EMPTY);
                } else {
                    // No chapter pattern - create single chapter
                    $chapters = [$content];
                }
                
                foreach ($chapters as $index => $chapterContent) {
                    $chapterContent = trim($chapterContent);
                    if (!empty($chapterContent)) {
                        // Extract title from first line
                        $lines = explode("\n", $chapterContent);
                        $firstLine = trim($lines[0]);
                        
                        if (preg_match('/Chương\s+\d+/i', $firstLine)) {
                            $chapterTitle = $firstLine;
                            $contentLines = array_slice($lines, 1);
                            $chapterBody = trim(implode("\n", $contentLines));
                        } else {
                            $chapterTitle = "Chương " . ($index + 1);
                            $chapterBody = $chapterContent;
                        }
                        
                        $chapterStmt = $pdo->prepare("
                            INSERT INTO book_chapters (book_id, chapter_number, title, content, word_count) 
                            VALUES (?, ?, ?, ?, ?)
                        ");
                        
                        $wordCount = str_word_count($chapterBody);
                        
                        $chapterStmt->execute([
                            $bookId,
                            $index + 1,
                            $chapterTitle,
                            $chapterBody,
                            $wordCount
                        ]);
                    }
                }
            }
            
            echo json_encode([
                'success' => true,
                'message' => 'Cập nhật sách thành công'
            ], JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // DEBUG CASCADE DELETE with detailed logging
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['id'])) {
                throw new Exception('Thiếu ID sách');
            }
            
            $bookId = (int)$input['id'];
            
            // Check if book exists BEFORE delete
            $checkStmt = $pdo->prepare("SELECT id, title FROM books WHERE id = ?");
            $checkStmt->execute([$bookId]);
            $bookBefore = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$bookBefore) {
                throw new Exception("Không tìm thấy sách với ID: $bookId");
            }
            
            // Use transaction for cascade delete
            $pdo->beginTransaction();
            
            try {
                // Delete related records in correct order (with counts)
                $bookmarksStmt = $pdo->prepare("DELETE FROM favorites WHERE book_id = ?");
                $bookmarksStmt->execute([$bookId]);
                $bookmarksDeleted = $bookmarksStmt->rowCount();
                
                $categoriesStmt = $pdo->prepare("DELETE FROM book_categories WHERE book_id = ?");
                $categoriesStmt->execute([$bookId]);
                $categoriesDeleted = $categoriesStmt->rowCount();
                
                $chaptersStmt = $pdo->prepare("DELETE FROM book_chapters WHERE book_id = ?");
                $chaptersStmt->execute([$bookId]);
                $chaptersDeleted = $chaptersStmt->rowCount();
                
                $commentsStmt = $pdo->prepare("DELETE FROM comments WHERE book_id = ?");
                $commentsStmt->execute([$bookId]);
                $commentsDeleted = $commentsStmt->rowCount();
                
                $sessionsStmt = $pdo->prepare("DELETE FROM reading_sessions WHERE book_id = ?");
                $sessionsStmt->execute([$bookId]);
                $sessionsDeleted = $sessionsStmt->rowCount();
                
                $reviewsStmt = $pdo->prepare("DELETE FROM reviews WHERE book_id = ?");
                $reviewsStmt->execute([$bookId]);
                $reviewsDeleted = $reviewsStmt->rowCount();
                
                // Finally delete the main book record
                $stmt = $pdo->prepare("DELETE FROM books WHERE id = ?");
                $result = $stmt->execute([$bookId]);
                $rowsDeleted = $stmt->rowCount();
                
                // Check if book still exists after delete
                $checkAfter = $pdo->prepare("SELECT COUNT(*) FROM books WHERE id = ?");
                $checkAfter->execute([$bookId]);
                $stillExists = $checkAfter->fetchColumn();
                
                if ($stillExists > 0) {
                    $pdo->rollBack();
                    throw new Exception('CRITICAL: Book still exists after DELETE!');
                }
                
                if ($rowsDeleted === 0) {
                    $pdo->rollBack();
                    throw new Exception('No book rows were deleted');
                }
                
                // Commit transaction
                $pdo->commit();
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Xóa sách thành công',
                    'debug' => [
                        'book_before' => $bookBefore,
                        'cascade_deletes' => [
                            'bookmarks' => $bookmarksDeleted,
                            'categories' => $categoriesDeleted,
                            'chapters' => $chaptersDeleted,
                            'comments' => $commentsDeleted,
                            'sessions' => $sessionsDeleted,
                            'reviews' => $reviewsDeleted
                        ],
                        'main_delete' => [
                            'rows_deleted' => $rowsDeleted,
                            'still_exists_after' => $stillExists
                        ]
                    ]
                ], JSON_UNESCAPED_UNICODE);
                
            } catch (Exception $e) {
                $pdo->rollBack();
                throw new Exception('Lỗi khi xóa sách: ' . $e->getMessage());
            }
            break;
            
        default:
            throw new Exception('Phương thức không được hỗ trợ');
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Lỗi: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
