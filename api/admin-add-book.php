<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5177');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../backend/config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

try {
    $database = new Database();
    $pdo = $database->getConnection();
    if (!$pdo) {
        error_log('Database connection failed in admin-add-book.php');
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
    $category = isset($input['category']) ? trim($input['category']) : ''; // AdminDashboard sends 'category'
    $categories = isset($input['categories']) ? trim($input['categories']) : $category; // Fallback to category
    $description = isset($input['description']) ? trim($input['description']) : '';
    $cover_image_url = isset($input['cover_image_url']) ? trim($input['cover_image_url']) : '';
    $page_count = isset($input['page_count']) ? (int)$input['page_count'] : 0;
    
    // Start transaction
    $pdo->beginTransaction();
    
    // Insert new book (without file_url, file_type, total_views, average_rating)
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
    
    if (!$result) {
        $pdo->rollBack();
        echo json_encode([
            'success' => false,
            'error' => 'Failed to add book'
        ]);
        exit();
    }
    
    $newBookId = $pdo->lastInsertId();
    
    // 🎯 AUTO-SYNC: Update book_categories table
    if (!empty($categories)) {
        // Get category mapping
        $categoriesQuery = "SELECT id, name FROM categories";
        $categoriesStmt = $pdo->prepare($categoriesQuery);
        $categoriesStmt->execute();
        $categoryMapping = [];
        
        while ($cat = $categoriesStmt->fetch(PDO::FETCH_ASSOC)) {
            $categoryMapping[trim($cat['name'])] = $cat['id'];
        }
        
        // Split categories by comma and insert into book_categories
        $bookCategories = array_map('trim', explode(',', $categories));
        $insertCategoryQuery = "INSERT INTO book_categories (book_id, category_id) VALUES (?, ?)";
        $insertCategoryStmt = $pdo->prepare($insertCategoryQuery);
        
        foreach ($bookCategories as $categoryName) {
            if (empty($categoryName)) continue;
            
            // Find category_id with exact or fuzzy match
            $categoryId = null;
            if (isset($categoryMapping[$categoryName])) {
                $categoryId = $categoryMapping[$categoryName];
            } else {
                // Fuzzy match for common variations
                foreach ($categoryMapping as $name => $id) {
                    if (strcasecmp($name, $categoryName) === 0) {
                        $categoryId = $id;
                        break;
                    }
                }
            }
            
            if ($categoryId) {
                $insertCategoryStmt->execute([$newBookId, $categoryId]);
            }
        }
    }
    
    // Add chapters if provided
    $chapterQuery = "INSERT INTO book_chapters (book_id, chapter_number, title, content, word_count, reading_time_minutes) 
                       VALUES (:book_id, :chapter_number, :title, :content, :word_count, :reading_time_minutes)";
    $chapterStmt = $pdo->prepare($chapterQuery);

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
            $chaptersToInsert[] = [
                'title' => '',
                'content' => $rawContent
            ];
        }
    }

    $insertedChapters = 0;
    if (!empty($chaptersToInsert)) {
        foreach ($chaptersToInsert as $index => $chapter) {
            if (is_string($chapter)) {
                $titleVal = '';
                $contentVal = $chapter;
            } else {
                $titleVal = isset($chapter['title']) ? trim($chapter['title']) : '';
                $contentVal = isset($chapter['content']) ? $chapter['content'] : '';
            }

            if ($titleVal === '' && trim($contentVal) === '') {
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
    
    // Commit transaction
    $pdo->commit();
    
    // Get the created book
    $getBookQuery = "SELECT * FROM books WHERE id = :id";
    $getBookStmt = $pdo->prepare($getBookQuery);
    $getBookStmt->execute([':id' => $newBookId]);
    $newBook = $getBookStmt->fetch(PDO::FETCH_ASSOC);

    // Add chapter count
    $countStmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM book_chapters WHERE book_id = ?");
    $countStmt->execute([$newBookId]);
    $countRes = $countStmt->fetch(PDO::FETCH_ASSOC);
    $chapterCount = isset($countRes['cnt']) ? (int)$countRes['cnt'] : 0;
    $newBook['chapter_count'] = $chapterCount;
        
    echo json_encode([
        'success' => true,
        'message' => 'Book added successfully with auto-sync to categories',
        'data' => [
            'book' => $newBook,
            'book_id' => $newBookId
        ]
    ]);
    
} catch (PDOException $e) {
    $pdo->rollBack();
    error_log("Database error in admin-add-book.php: " . $e->getMessage());
    
    echo json_encode([
        'success' => false,
        'error' => 'Database error occurred',
        'details' => $e->getMessage()
    ]);
} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode([
        'success' => false,
        'error' => 'An error occurred',
        'details' => $e->getMessage()
    ]);
}
?>