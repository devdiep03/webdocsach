<?php
/**
 * Book Model Class
 * Handles book-related database operations
 */

require_once __DIR__ . '/../config/database.php';

class Book {
    private $conn;
    private $table_name = "books";

    public $id;
    public $title;
    public $author;
    public $description;
    public $cover_image_url;
    public $file_url;
    public $file_size;
    public $total_pages;
    public $total_words;
    public $difficulty_level;
    public $language;
    public $is_published;
    public $is_featured;
    public $created_by;
    public $created_at;
    public $updated_at;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Create new book (Admin only)
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET title=:title, author=:author, description=:description, 
                      cover_image_url=:cover_image_url, file_url=:file_url, file_type=:file_type,
                      file_size=:file_size, total_pages=:total_pages, difficulty_level=:difficulty_level,
                      language=:language, isbn=:isbn, publish_year=:publish_year, publisher=:publisher,
                      is_published=:is_published, is_featured=:is_featured, created_by=:created_by";

        $stmt = $this->conn->prepare($query);

        // Sanitize
        $this->title = htmlspecialchars(strip_tags($this->title));
        $this->author = htmlspecialchars(strip_tags($this->author));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->publisher = htmlspecialchars(strip_tags($this->publisher));

        // Bind values
        $stmt->bindParam(":title", $this->title);
        $stmt->bindParam(":author", $this->author);
        $stmt->bindParam(":description", $this->description);
        $stmt->bindParam(":cover_image_url", $this->cover_image_url);
        $stmt->bindParam(":file_url", $this->file_url);
        $stmt->bindParam(":file_type", $this->file_type);
        $stmt->bindParam(":file_size", $this->file_size);
        $stmt->bindParam(":total_pages", $this->total_pages);
        $stmt->bindParam(":difficulty_level", $this->difficulty_level);
        $stmt->bindParam(":language", $this->language);
        $stmt->bindParam(":isbn", $this->isbn);
        $stmt->bindParam(":publish_year", $this->publish_year);
        $stmt->bindParam(":publisher", $this->publisher);
        $stmt->bindParam(":is_published", $this->is_published);
        $stmt->bindParam(":is_featured", $this->is_featured);
        $stmt->bindParam(":created_by", $this->created_by);

        if ($stmt->execute()) {
            $this->id = $this->conn->lastInsertId();
            return true;
        }

        return false;
    }

    // Get all books with pagination and filters
    public function getAll($page = 1, $limit = 12, $filters = []) {
        $offset = ($page - 1) * $limit;
        
        $where_conditions = ["b.is_published = 1"];
        $params = [];

        // Apply filters
        if (!empty($filters['search'])) {
            $where_conditions[] = "(b.title LIKE :search OR b.author LIKE :search OR b.description LIKE :search)";
            $params[':search'] = '%' . $filters['search'] . '%';
        }

        if (!empty($filters['category_id'])) {
            $where_conditions[] = "EXISTS (SELECT 1 FROM book_categories bc WHERE bc.book_id = b.id AND bc.category_id = :category_id)";
            $params[':category_id'] = $filters['category_id'];
        }

        if (!empty($filters['difficulty'])) {
            $where_conditions[] = "b.difficulty_level = :difficulty";
            $params[':difficulty'] = $filters['difficulty'];
        }

        if (!empty($filters['language'])) {
            $where_conditions[] = "b.language = :language";
            $params[':language'] = $filters['language'];
        }

        $where_clause = implode(" AND ", $where_conditions);

        // Order by
        $order_by = "b.created_at DESC";
        if (!empty($filters['sort'])) {
            switch ($filters['sort']) {
                case 'rating':
                    $order_by = "b.average_rating DESC, b.total_ratings DESC";
                    break;
                case 'popular':
                    $order_by = "b.total_views DESC";
                    break;
                case 'title':
                    $order_by = "b.title ASC";
                    break;
                case 'author':
                    $order_by = "b.author ASC";
                    break;
            }
        }

        $query = "SELECT b.*, 
                         GROUP_CONCAT(c.name) as categories
                  FROM " . $this->table_name . " b
                  LEFT JOIN book_categories bc ON b.id = bc.book_id
                  LEFT JOIN categories c ON bc.category_id = c.id
                  WHERE " . $where_clause . "
                  GROUP BY b.id
                  ORDER BY " . $order_by . "
                  LIMIT :limit OFFSET :offset";

        $stmt = $this->conn->prepare($query);
        
        // Bind filter parameters
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        
        $stmt->bindParam(":limit", $limit, PDO::PARAM_INT);
        $stmt->bindParam(":offset", $offset, PDO::PARAM_INT);
        $stmt->execute();

        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Get total count for pagination
        $count_query = "SELECT COUNT(DISTINCT b.id) as total 
                       FROM " . $this->table_name . " b
                       LEFT JOIN book_categories bc ON b.id = bc.book_id
                       LEFT JOIN categories c ON bc.category_id = c.id
                       WHERE " . $where_clause;

        $count_stmt = $this->conn->prepare($count_query);
        foreach ($params as $key => $value) {
            $count_stmt->bindValue($key, $value);
        }
        $count_stmt->execute();
        $total_books = $count_stmt->fetch(PDO::FETCH_ASSOC)['total'];

        return [
            'books' => $books,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total_books,
                'total_pages' => ceil($total_books / $limit)
            ]
        ];
    }

    // Get featured books
    public function getFeatured($limit = 6) {
        $query = "SELECT b.*, 
                         GROUP_CONCAT(c.name) as categories
                  FROM " . $this->table_name . " b
                  LEFT JOIN book_categories bc ON b.id = bc.book_id
                  LEFT JOIN categories c ON bc.category_id = c.id
                  WHERE b.is_published = 1 AND b.is_featured = 1
                  GROUP BY b.id
                  ORDER BY b.average_rating DESC, b.total_views DESC
                  LIMIT :limit";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":limit", $limit, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Get book by ID
    public function getById($id, $user_id = null) {
        $query = "SELECT b.*, 
                         GROUP_CONCAT(c.name) as categories,
                         GROUP_CONCAT(c.id) as category_ids";
        
        if ($user_id) {
            $query .= ", rp.current_page, rp.progress_percentage, rp.status as reading_status";
        }
        
        $query .= " FROM " . $this->table_name . " b
                   LEFT JOIN book_categories bc ON b.id = bc.book_id
                   LEFT JOIN categories c ON bc.category_id = c.id";
        
        if ($user_id) {
            $query .= " LEFT JOIN reading_progress rp ON b.id = rp.book_id AND rp.user_id = :user_id";
        }
        
        $query .= " WHERE b.id = :id AND b.is_published = 1
                   GROUP BY b.id";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $id);
        if ($user_id) {
            $stmt->bindParam(":user_id", $user_id);
        }
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $book = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Increment view count
            $this->incrementViews($id);
            
            return $book;
        }

        return false;
    }

    // Increment view count
    public function incrementViews($id) {
        $query = "UPDATE " . $this->table_name . " SET total_views = total_views + 1 WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $id);
        return $stmt->execute();
    }

    // Search books (full-text search)
    public function search($keyword, $limit = 20) {
        $query = "SELECT b.*, 
                         GROUP_CONCAT(c.name) as categories,
                         MATCH(b.title, b.author, b.description) AGAINST(:keyword IN NATURAL LANGUAGE MODE) as relevance
                  FROM " . $this->table_name . " b
                  LEFT JOIN book_categories bc ON b.id = bc.book_id
                  LEFT JOIN categories c ON bc.category_id = c.id
                  WHERE b.is_published = 1 
                  AND MATCH(b.title, b.author, b.description) AGAINST(:keyword IN NATURAL LANGUAGE MODE)
                  GROUP BY b.id
                  ORDER BY relevance DESC, b.average_rating DESC
                  LIMIT :limit";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":keyword", $keyword);
        $stmt->bindParam(":limit", $limit, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Get book recommendations for user
    public function getRecommendations($user_id, $limit = 6) {
        // Get books from categories user has read before
        $query = "SELECT DISTINCT b.*, 
                         GROUP_CONCAT(c.name) as categories
                  FROM " . $this->table_name . " b
                  LEFT JOIN book_categories bc ON b.id = bc.book_id
                  LEFT JOIN categories c ON bc.category_id = c.id
                  WHERE b.is_published = 1 
                  AND b.id NOT IN (SELECT book_id FROM reading_progress WHERE user_id = :user_id)
                  AND bc.category_id IN (
                      SELECT DISTINCT bc2.category_id 
                      FROM reading_progress rp2
                      JOIN book_categories bc2 ON rp2.book_id = bc2.book_id
                      WHERE rp2.user_id = :user_id AND rp2.progress_percentage > 20
                  )
                  GROUP BY b.id
                  ORDER BY b.average_rating DESC, b.total_views DESC
                  LIMIT :limit";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":user_id", $user_id);
        $stmt->bindParam(":limit", $limit, PDO::PARAM_INT);
        $stmt->execute();

        $recommendations = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // If not enough recommendations, add popular books
        if (count($recommendations) < $limit) {
            $remaining = $limit - count($recommendations);
            $existing_ids = array_column($recommendations, 'id');
            $placeholders = $existing_ids ? str_repeat('?,', count($existing_ids) - 1) . '?' : '';
            
            $query2 = "SELECT b.*, 
                              GROUP_CONCAT(c.name) as categories
                       FROM " . $this->table_name . " b
                       LEFT JOIN book_categories bc ON b.id = bc.book_id
                       LEFT JOIN categories c ON bc.category_id = c.id
                       WHERE b.is_published = 1";
            
            if (!empty($existing_ids)) {
                $query2 .= " AND b.id NOT IN ($placeholders)";
            }
            
            $query2 .= " AND b.id NOT IN (SELECT book_id FROM reading_progress WHERE user_id = ?)
                        GROUP BY b.id
                        ORDER BY b.average_rating DESC, b.total_views DESC
                        LIMIT ?";

            $stmt2 = $this->conn->prepare($query2);
            $params = $existing_ids;
            $params[] = $user_id;
            $params[] = $remaining;
            $stmt2->execute($params);
            
            $popular_books = $stmt2->fetchAll(PDO::FETCH_ASSOC);
            $recommendations = array_merge($recommendations, $popular_books);
        }

        return $recommendations;
    }

    // Get book statistics (for admin)
    public function getStats() {
        $stats = [];

        // Total books
        $query = "SELECT COUNT(*) as total FROM " . $this->table_name;
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $stats['total_books'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

        // Published books
        $query = "SELECT COUNT(*) as published FROM " . $this->table_name . " WHERE is_published = 1";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $stats['published_books'] = $stmt->fetch(PDO::FETCH_ASSOC)['published'];

        // Featured books
        $query = "SELECT COUNT(*) as featured FROM " . $this->table_name . " WHERE is_featured = 1";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $stats['featured_books'] = $stmt->fetch(PDO::FETCH_ASSOC)['featured'];

        // Total views
        $query = "SELECT SUM(total_views) as total_views FROM " . $this->table_name;
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $stats['total_views'] = $stmt->fetch(PDO::FETCH_ASSOC)['total_views'] ?? 0;

        // Average rating
        $query = "SELECT AVG(average_rating) as avg_rating FROM " . $this->table_name . " WHERE total_ratings > 0";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $stats['average_rating'] = round($stmt->fetch(PDO::FETCH_ASSOC)['avg_rating'], 2);

        return $stats;
    }

    // Update book (Admin only)
    public function update() {
        $query = "UPDATE " . $this->table_name . " 
                  SET title=:title, author=:author, description=:description,
                      cover_image_url=:cover_image_url, total_pages=:total_pages,
                      difficulty_level=:difficulty_level, language=:language,
                      isbn=:isbn, publish_year=:publish_year, publisher=:publisher,
                      is_published=:is_published, is_featured=:is_featured
                  WHERE id=:id";

        $stmt = $this->conn->prepare($query);

        // Sanitize
        $this->title = htmlspecialchars(strip_tags($this->title));
        $this->author = htmlspecialchars(strip_tags($this->author));
        $this->description = htmlspecialchars(strip_tags($this->description));

        $stmt->bindParam(":title", $this->title);
        $stmt->bindParam(":author", $this->author);
        $stmt->bindParam(":description", $this->description);
        $stmt->bindParam(":cover_image_url", $this->cover_image_url);
        $stmt->bindParam(":total_pages", $this->total_pages);
        $stmt->bindParam(":difficulty_level", $this->difficulty_level);
        $stmt->bindParam(":language", $this->language);
        $stmt->bindParam(":isbn", $this->isbn);
        $stmt->bindParam(":publish_year", $this->publish_year);
        $stmt->bindParam(":publisher", $this->publisher);
        $stmt->bindParam(":is_published", $this->is_published);
        $stmt->bindParam(":is_featured", $this->is_featured);
        $stmt->bindParam(":id", $this->id);

        return $stmt->execute();
    }

    // Delete book (Admin only)
    public function delete($id) {
        $query = "DELETE FROM " . $this->table_name . " WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $id);
        return $stmt->execute();
    }
}

?>