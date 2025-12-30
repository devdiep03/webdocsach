<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    if (!$pdo) {
        error_log('Database connection failed in add-book.php');
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Database connection failed'
        ]);
        exit();
    }
    
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    $requiredFields = ['title', 'author'];
    foreach ($requiredFields as $field) {
        if (empty($input[$field])) {
            echo json_encode([
                'success' => false,
                'error' => "Field '$field' is required"
            ]);
            exit();
        }
    }
    
    // Prepare data
    $title = trim($input['title']);
    $author = trim($input['author']);
    $categories = isset($input['categories']) ? trim($input['categories']) : '';
    $description = isset($input['description']) ? trim($input['description']) : '';
    $cover_image_url = isset($input['cover_image_url']) ? trim($input['cover_image_url']) : '';
    $chapter_count = isset($input['chapter_count']) ? (int)$input['chapter_count'] : 0; // not stored in books table
    $page_count = isset($input['page_count']) ? (int)$input['page_count'] : 0; // will map to total_pages
    
    // Insert new book
        // NOTE: the `books` table schema uses `total_pages` (not `page_count`) and does not have `chapter_count`.
        // Map incoming `page_count` => `total_pages` and omit `chapter_count` from the INSERT.
        $query = "INSERT INTO books (
                                title,
                                author,
                                categories,
                                description,
                                cover_image_url,
                                total_pages,
                                is_active,
                                created_at,
                                updated_at
                            ) VALUES (
                                :title,
                                :author,
                                :categories,
                                :description,
                                :cover_image_url,
                                :total_pages,
                                0,
                                0,
                                1,
                                NOW(),
                                NOW()
                            )";
    
    $stmt = $pdo->prepare($query);
    $result = $stmt->execute([
        ':title' => $title,
        ':author' => $author,
        ':categories' => $categories,
        ':description' => $description,
        ':cover_image_url' => $cover_image_url,
        ':total_pages' => $page_count
    ]);
    
    if ($result) {
        $newBookId = $pdo->lastInsertId();
        
        // Add chapters if provided or if content text is provided (support frontend that sends 'content')
        $chapterQuery = "INSERT INTO book_chapters (book_id, chapter_number, title, content, word_count, reading_time_minutes) 
                           VALUES (:book_id, :chapter_number, :title, :content, :word_count, :reading_time_minutes)";
        $chapterStmt = $pdo->prepare($chapterQuery);

        // Normalize chapters source: prefer explicit $input['chapters'], otherwise try to split $input['content']
        $chaptersToInsert = [];
        if (isset($input['chapters']) && is_array($input['chapters']) && count($input['chapters']) > 0) {
            $chaptersToInsert = $input['chapters'];
        } elseif (!empty($input['content'])) {
            $rawContent = trim($input['content']);
            if (preg_match('/Chương\s+\d+/i', $rawContent)) {
                $chunks = preg_split('/(?=Chương\s+\d+)/i', $rawContent, -1, PREG_SPLIT_NO_EMPTY);
                foreach ($chunks as $chunk) {
                    $chunk = trim($chunk);
                    if ($chunk === '') continue;
                    // extract title from first line if it matches
                    $lines = preg_split('/\r?\n/', $chunk);
                    $firstLine = trim($lines[0]);
                    if (preg_match('/Chương\s+\d+/i', $firstLine)) {
                        $titleLine = $firstLine;
                        $bodyLines = array_slice($lines, 1);
                        $body = trim(implode("\n", $bodyLines));
                    } else {
                        $titleLine = '';
                        $body = $chunk;
                    }
                    $chaptersToInsert[] = [
                        'title' => $titleLine,
                        'content' => $body
                    ];
                }
            } else {
                // no chapter markers - single chapter with full content
                $chaptersToInsert[] = [
                    'title' => '',
                    'content' => $rawContent
                ];
            }
        }

        $insertedChapters = 0;
        if (!empty($chaptersToInsert)) {
            foreach ($chaptersToInsert as $index => $chapter) {
                // allow missing chapter_number/title but require at least content or title
                if (is_string($chapter)) {
                    $titleVal = '';
                    $contentVal = $chapter;
                } else {
                    $titleVal = isset($chapter['title']) ? trim($chapter['title']) : '';
                    $contentVal = isset($chapter['content']) ? $chapter['content'] : '';
                }

                if ($titleVal === '' && trim($contentVal) === '') {
                    // nothing to insert
                    continue;
                }

                $chapterNumber = isset($chapter['chapter_number']) && $chapter['chapter_number'] !== '' ? (int)$chapter['chapter_number'] : ($index + 1);
                if ($titleVal === '') {
                    $titleVal = 'Chương ' . $chapterNumber;
                }

                $wordCount = str_word_count(strip_tags($contentVal));
                $readingTime = max(5, ceil($wordCount / 200));

                $ok = $chapterStmt->execute([
                    ':book_id' => $newBookId,
                    ':chapter_number' => $chapterNumber,
                    ':title' => $titleVal,
                    ':content' => $contentVal,
                    ':word_count' => $wordCount,
                    ':reading_time_minutes' => $readingTime
                ]);

                if ($ok) {
                    $insertedChapters++;
                }
            }
        }
        
    // Get the created book
    $getBookQuery = "SELECT * FROM books WHERE id = :id";
    $getBookStmt = $pdo->prepare($getBookQuery);
    $getBookStmt->execute([':id' => $newBookId]);
    $newBook = $getBookStmt->fetch(PDO::FETCH_ASSOC);

        // Compute chapter_count by counting rows in book_chapters (or use insertedChapters as a fast-path)
        if (isset($insertedChapters)) {
            $chapterCount = (int)$insertedChapters;
            // double-check by counting in DB to be safe
            $countStmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM book_chapters WHERE book_id = ?");
            $countStmt->execute([$newBookId]);
            $countRes = $countStmt->fetch(PDO::FETCH_ASSOC);
            $chapterCount = isset($countRes['cnt']) ? (int)$countRes['cnt'] : $chapterCount;
        } else {
            $countStmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM book_chapters WHERE book_id = ?");
            $countStmt->execute([$newBookId]);
            $countRes = $countStmt->fetch(PDO::FETCH_ASSOC);
            $chapterCount = isset($countRes['cnt']) ? (int)$countRes['cnt'] : 0;
        }
    // Expose chapter_count in returned data for frontend compatibility
    $newBook['chapter_count'] = $chapterCount;
        
        echo json_encode([
            'success' => true,
            'message' => 'Book added successfully',
            'data' => [
                'book' => $newBook,
                'book_id' => $newBookId
            ]
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'error' => 'Failed to add book'
        ]);
    }
    
} catch (PDOException $e) {
    error_log("Database error in add-book.php: " . $e->getMessage());
    
    echo json_encode([
        'success' => false,
        'error' => 'Database error occurred',
        'details' => $e->getMessage()
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => 'An error occurred',
        'details' => $e->getMessage()
    ]);
}
?>