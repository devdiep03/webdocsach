<?php
/**
 * AI Proactive Reminder System
 * Tự động gợi ý và nhắc nhở user về ghi chú, highlights, và vị trí đọc
 */

require_once __DIR__ . '/../../config/database.php';

class AIProactiveReminder {
    private $conn;
    
    public function __construct($db = null) {
        if ($db) {
            $this->conn = $db;
        } else {
            $database = new Database();
            $this->conn = $database->getConnection();
        }
    }
    
    /**
     * Tạo reminder suggestions dựa trên user activity
     */
    public function generateReminders($userId, $bookId, $currentChapter = null, $currentPage = null) {
        $reminders = [];
        
        try {
            // 1. Reminder về highlights cũ
            $highlightReminders = $this->getHighlightReminders($userId, $bookId, $currentChapter);
            $reminders = array_merge($reminders, $highlightReminders);
            
            // 2. Reminder về notes cũ
            $noteReminders = $this->getNoteReminders($userId, $bookId, $currentChapter);
            $reminders = array_merge($reminders, $noteReminders);
            
            // 3. Reminder về vị trí đọc gần đây
            $readingReminders = $this->getReadingProgressReminders($userId, $bookId, $currentChapter);
            $reminders = array_merge($reminders, $readingReminders);
            
            // 4. Reminder về books khác chưa hoàn thành
            $bookReminders = $this->getUnfinishedBookReminders($userId, $bookId);
            $reminders = array_merge($reminders, $bookReminders);
            
            // 5. Reminder về reading streak
            $streakReminders = $this->getReadingStreakReminders($userId);
            $reminders = array_merge($reminders, $streakReminders);
            
            // Sort by priority and limit
            usort($reminders, function($a, $b) {
                return $b['priority'] <=> $a['priority'];
            });
            
            return array_slice($reminders, 0, 5); // Top 5 reminders
            
        } catch (Exception $e) {
            error_log("AIProactiveReminder Error: " . $e->getMessage());
            return [];
        }
    }
    
    /**
     * Reminder về highlights cũ
     */
    private function getHighlightReminders($userId, $bookId, $currentChapter) {
        $reminders = [];
        
        try {
            // Tìm highlights gần vị trí hiện tại
            $sql = "SELECT h.*, bc.title as chapter_title 
                    FROM highlights h
                    LEFT JOIN book_chapters bc ON h.book_id = bc.book_id AND h.chapter_id = bc.id
                    WHERE h.user_id = ? AND h.book_id = ? 
                    AND h.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                    ORDER BY h.created_at DESC 
                    LIMIT 3";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            $highlights = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($highlights as $highlight) {
                $reminders[] = [
                    'type' => 'highlight_reminder',
                    'priority' => 8,
                    'title' => 'Highlight từ trước',
                    'message' => "Bạn từng đánh dấu: \"" . substr($highlight['content'], 0, 100) . "...\"" .
                               ($highlight['chapter_title'] ? " ở " . $highlight['chapter_title'] : ""),
                    'action_suggestion' => 'Có muốn xem lại highlight này không?',
                    'data' => [
                        'highlight_id' => $highlight['id'],
                        'content' => $highlight['content'],
                        'location' => $highlight['chapter_title']
                    ]
                ];
            }
            
        } catch (Exception $e) {
            error_log("Highlight reminders error: " . $e->getMessage());
        }
        
        return $reminders;
    }
    
    /**
     * Reminder về notes cũ
     */
    private function getNoteReminders($userId, $bookId, $currentChapter) {
        $reminders = [];
        
        try {
            $sql = "SELECT n.*, bc.title as chapter_title 
                    FROM notes n
                    LEFT JOIN book_chapters bc ON n.book_id = bc.book_id AND n.chapter_id = bc.id
                    WHERE n.user_id = ? AND n.book_id = ? 
                    AND n.created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
                    ORDER BY n.created_at DESC 
                    LIMIT 2";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($notes as $note) {
                $reminders[] = [
                    'type' => 'note_reminder',
                    'priority' => 7,
                    'title' => 'Ghi chú từ trước',
                    'message' => "Bạn từng ghi chú: \"" . substr($note['content'], 0, 80) . "...\"" .
                               ($note['chapter_title'] ? " ở " . $note['chapter_title'] : ""),
                    'action_suggestion' => 'Có muốn xem lại ghi chú này không?',
                    'data' => [
                        'note_id' => $note['id'],
                        'content' => $note['content'],
                        'location' => $note['chapter_title']
                    ]
                ];
            }
            
        } catch (Exception $e) {
            error_log("Note reminders error: " . $e->getMessage());
        }
        
        return $reminders;
    }
    
    /**
     * Reminder về tiến độ đọc
     */
    private function getReadingProgressReminders($userId, $bookId, $currentChapter) {
        $reminders = [];
        
        try {
            // Check last reading session
            $sql = "SELECT rs.*, b.title, b.total_pages,
                           TIMESTAMPDIFF(HOUR, rs.last_read_at, NOW()) as hours_since_last_read
                    FROM reading_sessions rs 
                    JOIN books b ON rs.book_id = b.id
                    WHERE rs.user_id = ? AND rs.book_id = ?
                    ORDER BY rs.last_read_at DESC 
                    LIMIT 1";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$userId, $bookId]);
            $session = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($session) {
                // Suggest continuing if stopped for a while
                if ($session['hours_since_last_read'] >= 24 && $session['progress_percentage'] < 100) {
                    $reminders[] = [
                        'type' => 'continue_reading',
                        'priority' => 9,
                        'title' => 'Tiếp tục đọc',
                        'message' => "Bạn đang dừng ở trang {$session['current_page']} " .
                                   "({$session['progress_percentage']}% hoàn thành). " .
                                   "Đã {$session['hours_since_last_read']} giờ kể từ lần đọc cuối.",
                        'action_suggestion' => 'Có muốn tiếp tục đọc không?',
                        'data' => [
                            'book_id' => $bookId,
                            'current_page' => $session['current_page'],
                            'progress' => $session['progress_percentage']
                        ]
                    ];
                }
                
                // Congratulate on milestones
                if ($session['progress_percentage'] == 25 || $session['progress_percentage'] == 50 || 
                    $session['progress_percentage'] == 75) {
                    $reminders[] = [
                        'type' => 'milestone_celebration',
                        'priority' => 6,
                        'title' => 'Chúc mừng!',
                        'message' => "Bạn đã hoàn thành {$session['progress_percentage']}% cuốn sách!",
                        'action_suggestion' => 'Tiếp tục để đạt mục tiêu tiếp theo!',
                        'data' => [
                            'milestone' => $session['progress_percentage']
                        ]
                    ];
                }
            }
            
        } catch (Exception $e) {
            error_log("Reading progress reminders error: " . $e->getMessage());
        }
        
        return $reminders;
    }
    
    /**
     * Reminder về sách chưa hoàn thành
     */
    private function getUnfinishedBookReminders($userId, $currentBookId) {
        $reminders = [];
        
        try {
            $sql = "SELECT ul.*, b.title, rs.progress_percentage,
                           TIMESTAMPDIFF(DAY, rs.last_read_at, NOW()) as days_since_last_read
                    FROM user_library ul
                    JOIN books b ON ul.book_id = b.id
                    LEFT JOIN reading_sessions rs ON ul.user_id = rs.user_id AND ul.book_id = rs.book_id
                    WHERE ul.user_id = ? AND ul.book_id != ? 
                    AND ul.status = 'currently_reading'
                    AND rs.progress_percentage < 100
                    AND rs.last_read_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
                    ORDER BY rs.last_read_at DESC 
                    LIMIT 2";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$userId, $currentBookId]);
            $unfinishedBooks = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($unfinishedBooks as $book) {
                if ($book['days_since_last_read'] >= 3) {
                    $reminders[] = [
                        'type' => 'unfinished_book',
                        'priority' => 4,
                        'title' => 'Sách chưa hoàn thành',
                        'message' => "Bạn đang đọc dở \"{$book['title']}\" " .
                                   "({$book['progress_percentage']}% hoàn thành). " .
                                   "Đã {$book['days_since_last_read']} ngày chưa đọc tiếp.",
                        'action_suggestion' => 'Có muốn quay lại đọc tiếp không?',
                        'data' => [
                            'book_id' => $book['book_id'],
                            'title' => $book['title'],
                            'progress' => $book['progress_percentage']
                        ]
                    ];
                }
            }
            
        } catch (Exception $e) {
            error_log("Unfinished books reminders error: " . $e->getMessage());
        }
        
        return $reminders;
    }
    
    /**
     * Reminder về reading streak
     */
    private function getReadingStreakReminders($userId) {
        $reminders = [];
        
        try {
            // Calculate current reading streak
            $sql = "SELECT DATE(last_read_at) as read_date
                    FROM reading_sessions 
                    WHERE user_id = ? AND last_read_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                    GROUP BY DATE(last_read_at)
                    ORDER BY read_date DESC";
                    
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([$userId]);
            $readingDays = $stmt->fetchAll(PDO::FETCH_COLUMN);
            
            $streak = 0;
            $today = new DateTime();
            
            foreach ($readingDays as $readDate) {
                $date = new DateTime($readDate);
                $daysDiff = $today->diff($date)->days;
                
                if ($daysDiff == $streak) {
                    $streak++;
                } else {
                    break;
                }
            }
            
            // Streak reminders
            if ($streak >= 3 && $streak < 7) {
                $reminders[] = [
                    'type' => 'streak_encouragement',
                    'priority' => 5,
                    'title' => 'Streak đọc sách!',
                    'message' => "Bạn đã đọc sách {$streak} ngày liên tiếp! Tuyệt vời!",
                    'action_suggestion' => 'Tiếp tục để đạt mục tiêu 7 ngày!',
                    'data' => ['streak' => $streak]
                ];
            } elseif ($streak >= 7) {
                $reminders[] = [
                    'type' => 'streak_celebration',
                    'priority' => 7,
                    'title' => 'Thành tích xuất sắc!',
                    'message' => "Bạn đã đọc sách {$streak} ngày liên tiếp! Đây là một thói quen tuyệt vời!",
                    'action_suggestion' => 'Hãy duy trì thói quen tốt này!',
                    'data' => ['streak' => $streak]
                ];
            } elseif ($streak == 0) {
                // Check if user read yesterday
                $yesterdayRead = in_array($today->modify('-1 day')->format('Y-m-d'), $readingDays);
                if ($yesterdayRead) {
                    $reminders[] = [
                        'type' => 'streak_broken',
                        'priority' => 6,
                        'title' => 'Duy trì thói quen đọc',
                        'message' => "Bạn đã đọc sách hôm qua. Hôm nay cũng dành chút thời gian đọc sách nhé!",
                        'action_suggestion' => 'Đọc 15-30 phút để duy trì thói quen!',
                        'data' => ['reminder_type' => 'daily_reading']
                    ];
                }
            }
            
        } catch (Exception $e) {
            error_log("Streak reminders error: " . $e->getMessage());
        }
        
        return $reminders;
    }
    
    /**
     * Generate contextual AI response với reminders
     */
    public function generateContextualResponse($userId, $bookId, $query = null) {
        $reminders = $this->generateReminders($userId, $bookId);
        
        if (empty($reminders)) {
            return null;
        }
        
        // Pick most relevant reminder
        $topReminder = $reminders[0];
        
        $contextualResponses = [
            'highlight_reminder' => [
                "À, tôi nhớ ra! Bạn từng có highlight thú vị ở đây.",
                "Bạn đã từng đánh dấu một đoạn hay ở phần này rồi đấy.",
                "Có highlight cũ của bạn ở gần đây này."
            ],
            'note_reminder' => [
                "Bạn từng ghi chú gì đó về phần này rồi.",
                "Tôi thấy bạn có ghi chú cũ liên quan.",
                "Bạn đã từng suy ngẫm về đoạn này và ghi lại ghi chú."
            ],
            'continue_reading' => [
                "Chào mừng bạn quay lại! Bạn đang dừng ở một vị trí hay đấy.",
                "Tôi nhớ bạn đã dừng ở đây từ hôm qua.",
                "Tiếp tục từ chỗ cũ nhé!"
            ]
        ];
        
        $responses = $contextualResponses[$topReminder['type']] ?? ['Chào bạn! Có gì tôi có thể giúp?'];
        $randomResponse = $responses[array_rand($responses)];
        
        return [
            'contextual_message' => $randomResponse,
            'reminder' => $topReminder,
            'all_reminders' => $reminders
        ];
    }
}
?>