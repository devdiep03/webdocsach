import React, { useState, useEffect, useRef } from "react";
import {
  PaperAirplaneIcon,
  ChatBubbleLeftRightIcon,
  BookOpenIcon,
  TrashIcon,
  SparklesIcon,
  RocketLaunchIcon,
  LightBulbIcon,
  HeartIcon,
  StarIcon,
  ChartBarIcon
} from "@heroicons/react/24/outline";
import { useAIStore, useAuthStore } from "../../store";
import { toast } from "react-hot-toast";

const Chat = () => {
  const { user } = useAuthStore();
  const { conversations, sendMessage, clearConversation, isTyping } =
    useAIStore();
  const [message, setMessage] = useState("");
  const [selectedBook, setSelectedBook] = useState(null);
  const [focusedCard, setFocusedCard] = useState(null);
  const [isChatFocused, setIsChatFocused] = useState(false);
  
  // Refs for input focus management
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);
  
  // Reading Context State
  const [readingContext, setReadingContext] = useState({
    book_id: null,
    book_title: null,
    chapter_id: null,
    chapter_title: null,
    current_position: 0,
    reading_progress: 0,
    last_read_time: null
  });
  
  // AI Intent Categories - Theo spec WebDocsach
  const AI_INTENTS = {
    // Core intents theo conversation flow
    SEARCH: 'search',                    // Tìm kiếm sách, tác giả, thể loại
    READ: 'read',                        // Đọc sách, chương, tiến độ
    BOOKMARK: 'bookmark',                // Bookmark, ghi chú, đánh dấu
    RECOMMEND: 'recommend',              // Gợi ý sách dựa trên lịch sử/metadata
    BOOK_INFO: 'book_info',              // Thông tin chi tiết sách
    ADMIN_STATS: 'admin_stats',          // Thống kê quản trị
    ERROR_REPORT: 'error_report',        // Báo cáo lỗi hệ thống
    OTHER: 'other',                      // Các intent khác trong phạm vi
    
    // Out of scope - HARD REJECTION
    OUT_OF_SCOPE: 'out_of_scope'         // Ngoài phạm vi WebDocsach
  };

  // Scope Definition - Triệt để theo spec
  const ALLOWED_SCOPE = {
    // Nội dung sách
    BOOK_CONTENT: ['tiêu đề', 'tác giả', 'mô tả', 'chương', 'bìa', 'đánh giá', 'rating', 
                   'thể loại', 'nhà xuất bản', 'số trang', 'isbn', 'ngôn ngữ'],
    
    // Hành vi đọc
    READING_BEHAVIOR: ['đã đọc', 'đang đọc', 'muốn đọc', 'bookmark', 'tiến độ', 
                       'chương', 'trang', 'lịch sử đọc'],
    
    // Tìm kiếm & lọc  
    SEARCH_FILTER: ['truy vấn', 'bộ lọc', 'thể loại', 'tác giả', 'rating', 
                    'ngày xuất bản', 'sắp xếp'],
    
    // Gợi ý & recommendation
    RECOMMENDATION: ['lịch sử đọc', 'trending', 'thể loại', 'metadata', 'gợi ý'],
    
    // Quản trị hệ thống
    ADMIN_SYSTEM: ['thống kê', 'sách nổi bật', 'lượt đọc', 'báo cáo lỗi', 
                   'tin nhắn báo động'],
    
    // API/DB operations
    API_DB: ['truy vấn', 'truy xuất', 'cập nhật', 'trạng thái người dùng', 'integrity']
  };

  // HARD REJECTION SCOPE - Triệt để từ chối
  const REJECTED_SCOPE = {
    MEDICAL_ADVICE: ['chữa bệnh', 'điều trị', 'chẩn đoán', 'kê thuốc', 'tư vấn y tế'],
    LEGAL_ADVICE: ['tư vấn pháp lý', 'kiện tụng', 'hợp đồng cụ thể', 'tòa án'],
    FINANCIAL_ADVICE: ['tư vấn đầu tư', 'mua chứng khoán', 'bitcoin cụ thể', 'giao dịch'],
    PERSONAL_PRIVATE: ['đời tư', 'tình cảm cá nhân', 'gia đình riêng', 'hẹn hò'],
    ENTERTAINMENT_NON_BOOK: ['xem phim', 'chơi game', 'nghe nhạc', 'youtube', 'tiktok'],
    EDUCATION_NON_READING: ['giải bài tập', 'làm toán', 'thi cử', 'điểm số'],
    EXTERNAL_SERVICES: ['mua hàng online', 'thanh toán external', 'kết nối app khác'],
    NEWS_WEATHER: ['thời tiết hôm nay', 'dự báo', 'tin tức chính trị', 'xã hội hiện tại']
  };

  // Database Tables Context
  const DATABASE_CONTEXT = {
    BOOKS: 'books',                      // Thông tin chi tiết từng sách
    BOOK_CHAPTERS: 'book_chapters',      // Thông tin các chương
    USERS: 'users',                      // Hồ sơ người dùng
    READING_SESSIONS: 'reading_sessions', // Thời gian và trạng thái đọc
    BOOKMARKS: 'bookmarks',              // Đánh dấu
    NOTES: 'notes',                      // Ghi chú
    RECOMMENDATIONS: 'recommendations'    // Gợi ý sách
  };

  // Get reading context from localStorage or API
  const getReadingContext = () => {
    try {
      // Try to get from localStorage first (from Reader component)
      const savedContext = localStorage.getItem('currentReadingContext');
      if (savedContext) {
        const context = JSON.parse(savedContext);
        setReadingContext(context);
        return context;
      }
      
      // Fallback: Get from URL params or API
      const urlParams = new URLSearchParams(window.location.search);
      const bookId = urlParams.get('book_id');
      const chapterId = urlParams.get('chapter_id');
      
      if (bookId) {
        const context = {
          book_id: bookId,
          chapter_id: chapterId,
          book_title: urlParams.get('book_title') || 'Sách đang đọc',
          chapter_title: urlParams.get('chapter_title') || 'Chương hiện tại',
          current_position: parseInt(urlParams.get('position')) || 0,
          reading_progress: parseInt(urlParams.get('progress')) || 0,
          last_read_time: new Date().toISOString()
        };
        setReadingContext(context);
        return context;
      }
    } catch (error) {
      console.error('Error getting reading context:', error);
    }
    return null;
  };
  
  // 🧩 STRICT INTENT DETECTION - Triệt để theo đặc tả
  const detectIntent = (message) => {
    const lowerMessage = message.toLowerCase().trim();
    
    // BƯỚC 1: KIỂM TRA CÁC TỪ KHÓA NGOÀI PHẠM VI (HARD REJECTION)
    const checkOutOfScope = () => {
      // BƯỚC 1.1: Kiểm tra context sách TRƯỚC - Nếu có thì cho phép
      const hasBookContext = /sách|book|cuốn|tác phẩm|novel|story|đọc|read|nội dung|tóm tắt|edition/i.test(lowerMessage);
      const hasBookQuestion = /nói về|về gì|về cái gì|nội dung gì|kể về/i.test(lowerMessage);
      
      // Nếu có context sách + câu hỏi về nội dung → CHO PHÉP
      if (hasBookContext || hasBookQuestion) {
        console.log('📚 Book context detected - ALLOWING message');
        return { isOutOfScope: false };
      }
      
      // BƯỚC 1.2: Danh sách từ khóa ngoài phạm vi (chỉ áp dụng khi KHÔNG có context sách)
      const strictOutOfScopeKeywords = [
        // Y tế & Sức khỏe (nghiêm ngặt)
        'chữa bệnh tôi', 'điều trị cho tôi', 'tôi bị bệnh', 'kê thuốc cho tôi', 'tư vấn y tế cá nhân',
        
        // Pháp lý cá nhân (nghiêm ngặt)  
        'tư vấn pháp lý cho tôi', 'kiện ai đó', 'hợp đồng của tôi', 'tôi bị kiện',
        
        // Tài chính cá nhân (nghiêm ngặt)
        'tôi nên đầu tư', 'mua cổ phiếu gì', 'bitcoin có nên', 'vay tiền ở đâu',
        
        // Tình cảm cá nhân
        'người yêu tôi', 'gia đình tôi', 'tôi nên chia tay', 'hẹn hò như thế nào',
        
        // Giải trí không liên quan  
        'xem phim gì hay', 'game nào hay', 'youtube trending', 'tiktok viral',
        
        // Thời tiết & Tin tức hiện tại
        'thời tiết hôm nay', 'tin tức mới nhất', 'bầu cử năm nay'
      ];
      
      // Kiểm tra từng từ khóa NGHIÊM NGẶT
      for (const keyword of strictOutOfScopeKeywords) {
        if (lowerMessage.includes(keyword)) {
          return { isOutOfScope: true, keyword };
        }
      }
      
      // BƯỚC 1.3: Patterns ngoài phạm vi (chỉ khi không có context sách)
      const outOfScopePatterns = [
        /tôi (nên|có thể|phải) làm gì(?!.*(?:sách|đọc))/,
        /bạn nghĩ gì về(?!.*(?:sách|tác phẩm))/,
        /hôm nay.*(?:thời tiết|tin tức)(?!.*sách)/,
        /tư vấn.*(?:cá nhân|riêng tư)(?!.*sách)/
      ];
      
      for (const pattern of outOfScopePatterns) {
        if (pattern.test(lowerMessage)) {
          return { isOutOfScope: true, keyword: 'pattern match' };
        }
      }
      
      return { isOutOfScope: false };
    };
    
    // Kiểm tra out of scope
    const scopeCheck = checkOutOfScope();
    if (scopeCheck.isOutOfScope) {
      return {
        intent: AI_INTENTS.OUT_OF_SCOPE,
        confidence: 1.0,
        reason: `Out of scope keyword: ${scopeCheck.keyword}`
      };
    }
    
    // BƯỚC 2: PHÂN LOẠI INTENT TRONG PHẠM VI WEBDOCSACH
    
    // 0. Ưu tiên cao: BOOK_INFO nếu có từ khóa về nội dung sách
    if (/nói về|về gì|về cái gì|nội dung gì|kể về|nội dung|mô tả|giới thiệu/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.BOOK_INFO, confidence: 0.95 };
    }
    
    // 1. SEARCH Intent - Tìm kiếm sách
    if (/tìm|search|tìm kiếm|có sách|sách nào|lọc|filter/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.SEARCH, confidence: 0.95 };
    }
    
    // 2. BOOK_INFO Intent - Thông tin chi tiết sách (mở rộng)
    if (/thông tin|chi tiết|tác giả|author|năm xuất bản|publisher|edition/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.BOOK_INFO, confidence: 0.9 };
    }
    
    // 3. READ Intent - Hoạt động đọc
    if (/đọc|chương|chapter|tiến độ|progress|đã đọc|đang đọc|mở sách/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.READ, confidence: 0.9 };
    }
    
    // 4. RECOMMEND Intent - Gợi ý sách
    if (/gợi ý|recommend|đề xuất|tương tự|similar|sách hay|nên đọc|top/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.RECOMMEND, confidence: 0.9 };
    }
    
    // 5. BOOKMARK Intent - Đánh dấu & ghi chú
    if (/bookmark|đánh dấu|ghi chú|note|lưu|save|highlight/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.BOOKMARK, confidence: 0.9 };
    }
    
    // 6. ADMIN_STATS Intent - Thống kê quản trị
    if (/thống kê|stats|analytics|báo cáo|report|admin|quản trị|dashboard/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.ADMIN_STATS, confidence: 0.85 };
    }
    
    // 7. ERROR_REPORT Intent - Báo cáo lỗi
    if (/lỗi|error|bug|không hoạt động|bị lỗi|báo cáo|problem|issue/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.ERROR_REPORT, confidence: 0.8 };
    }
    
    // 8. Kiểm tra có chứa từ liên quan đến sách không (default)
    if (/sách|book|cuốn|tác phẩm|novel|story|đọc|read|edition|tác giả|author/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.BOOK_INFO, confidence: 0.8 };
    }
    
    // 9. OTHER Intent - Confidence thấp, sẽ bị reject
    return { intent: AI_INTENTS.OTHER, confidence: 0.3 };
  };
  
  // STRICT RESPONSE RULES - 🧩 Golden Rules Implementation
  const STRICT_RESPONSE_RULES = {
    // Nguyên tắc cốt lõi: AI chỉ trả lời chính xác câu hỏi được hỏi
    CORE_PRINCIPLES: {
      NO_EXPANSION: true,      // Không mở rộng
      NO_GUESSING: true,       // Không đoán  
      NO_SUGGESTIONS: true,    // Không gợi ý
      NO_COMMENTARY: true,     // Không bình luận
      EXACT_ANSWER_ONLY: true // Chỉ trả lời phần được hỏi
    },
    
    // Quy tắc xử lý từng tình huống
    SITUATION_HANDLERS: {
      DATA_EXISTS: 'RETURN_EXACT_DATA',     // Trả đúng dữ liệu đó
      MULTIPLE_MEANINGS: 'CHOOSE_MOST_ACCURATE', // Chọn 1 cách hiểu chính xác nhất
      OUT_OF_SCOPE: 'REJECT_SHORT',         // Từ chối ngắn gọn
      MULTIPLE_DATA_REQUEST: 'RETURN_EACH_PART', // Trả đúng từng phần
      MISSING_DATA: 'ASK_SPECIFIC_MISSING'  // Hỏi lại chính xác phần thiếu
    }
  };

  // RESPONSE TEMPLATES - Theo 🧩 Golden Rules
  const RESPONSE_TEMPLATES = {
    OUT_OF_SCOPE: "Câu hỏi này không thuộc phạm vi WebDocsach.",
    
    NO_DATA: "Không có dữ liệu trong hệ thống.",
    
    INSUFFICIENT_DATA: "Không đủ dữ liệu để trả lời câu hỏi này.",
    
    AMBIGUOUS_QUERY: "Câu hỏi này có thể hiểu theo nhiều cách. Bạn muốn hỏi về {optionA} hay {optionB}?",
    
    // Format trả lời chính xác
    BOOK_TITLE_ONLY: "{title}",
    AUTHOR_ONLY: "{author}",
    PAGES_ONLY: "{pages} trang",
    CATEGORY_ONLY: "{category}",
    DESCRIPTION_ONLY: "{description}",
    
    // Danh sách đơn giản (không giải thích)
    BOOK_LIST: "{bookList}",
    
    // Xác nhận hành động
    ACTION_CONFIRMED: "{actionResult}"
  };

  // 🧩 GOLDEN RULES MESSAGE PROCESSING - Triệt để theo đặc tả
  const processMessageWithContext = (userMessage, context) => {
    const intentResult = detectIntent(userMessage);
    
    // BƯỚC 1: HARD REJECTION - Triệt để từ chối ngoài phạm vi
    if (intentResult.intent === AI_INTENTS.OUT_OF_SCOPE) {
      return {
        message: userMessage,
        shouldReject: true,
        rejectionMessage: "Xin lỗi, tôi chỉ trả lời câu hỏi liên quan tới hệ thống WebDocSach và dữ liệu trong cơ sở dữ liệu. Tôi không thể trả lời yêu cầu ngoài phạm vi này.",
        intent: intentResult.intent,
        confidence: intentResult.confidence,
        reason: intentResult.reason
      };
    }
    
    // BƯỚC 2: LOW CONFIDENCE HANDLING - Confidence threshold
    if (intentResult.confidence < 0.5) {
      return {
        message: userMessage,
        shouldReject: true,
        rejectionMessage: "Xin lỗi, tôi chỉ trả lời câu hỏi liên quan tới hệ thống WebDocSach và dữ liệu trong cơ sở dữ liệu. Tôi không thể trả lời yêu cầu ngoài phạm vi này.",
        intent: intentResult.intent,
        confidence: intentResult.confidence,
        reason: 'Low confidence - không rõ intent trong phạm vi WebDocSach'
      };
    }
    
    // BƯỚC 3: VALID MESSAGE PROCESSING - Trong phạm vi
    // Trả về message processing result
    return {
      message: userMessage,
      shouldReject: false,
      intent: intentResult.intent,
      confidence: intentResult.confidence,
      context: context,
      metadata: {
        // Metadata để backend xử lý theo Golden Rules
        strict_mode: true,
        deterministic: true,
        no_guessing: true,
        no_expansion: true,
        exact_answer_only: true,
        database_context: {
          allowed_tables: ['books', 'users', 'reading_sessions', 'bookmarks', 'comments', 'categories'],
          require_auth: true,
          read_only: intentResult.intent !== 'BOOKMARK' // Chỉ bookmark mới được write
        },
        response_format: {
          language: 'vietnamese',
          structure: 'concise',
          include_source: true,
          include_timestamp: true,
          max_length: 500
        }
      }
    };
  };
  
  // Tạo enhanced message với context cho backend (không hiển thị cho user)
  const createEnhancedMessage = (message, intentResult, context) => {
    // Chỉ gửi tin nhắn gốc, metadata sẽ được gửi riêng
    return message;
  };
  
  // 🧩 ENHANCED ENTITY RECOGNITION SYSTEM - Simplified version to avoid errors
  const recognizeEntities = (message) => {
    const originalMessage = message.trim();
    const lowerMessage = message.toLowerCase().trim();
    
    console.log('🧩 Starting entity recognition for:', originalMessage);
    
    const entityResult = {
      // Core entities
      book_title: null,
      author_name: null,
      category: null,
      
      // Extracted information
      extracted_entities: [],
      confidence_score: 0,
      extraction_method: 'none',
      
      // Context flags
      has_book_context: false,
      has_author_context: false,
      has_category_context: false,
      
      // Query type
      query_type: 'unknown',
      
      // Verification status
      entity_verified: false,
      needs_clarification: false,
      clarification_message: null
    };
    
    try {
      // BƯỚC 1: Simplified book title patterns
      const bookTitlePatterns = [
        // "tôi tài giỏi, bạn cũng thể nói về nội dung gì" -> extract "tôi tài giỏi"
        {
          pattern: /^(.+?)\s*[,，]\s*(?:bạn cũng thể|có thể|hãy)?\s*(?:nói về|kể về|về gì|nội dung gì)/i,
          confidence: 0.9,
          type: 'book_title_with_content_question'
        },
        
        // "sapiens nói về gì" -> extract "sapiens"
        {
          pattern: /^(.+?)\s+(?:nói về|kể về|về gì|nội dung gì|thuộc về|có gì)/i,
          confidence: 0.85,
          type: 'book_title_direct_question'
        }
      ];
      
      // BƯỚC 2: Extract book title (simplified)
      for (const patternObj of bookTitlePatterns) {
        try {
          const match = originalMessage.match(patternObj.pattern);
          if (match && match[1]) {
            let bookTitle = match[1].trim();
            
            // Skip if too short
            if (bookTitle.length < 2) {
              continue;
            }
            
            // Clean up common prefixes/suffixes
            bookTitle = bookTitle.replace(/^(cuốn|quyển|tác phẩm|sách)\s+/i, '');
            bookTitle = bookTitle.replace(/\s+(này|đó|kia)$/i, '');
            
            // Capitalize properly
            const capitalizedTitle = bookTitle.split(/\s+/).map(word => {
              if (word.length > 2) {
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
              }
              return word.toLowerCase();
            }).join(' ');
            
            entityResult.book_title = capitalizedTitle;
            entityResult.extracted_entities.push({
              type: 'book_title',
              value: capitalizedTitle,
              original_text: bookTitle,
              confidence: patternObj.confidence,
              pattern_type: patternObj.type
            });
            entityResult.confidence_score = patternObj.confidence;
            entityResult.extraction_method = 'pattern_match';
            entityResult.has_book_context = true;
            entityResult.query_type = 'book_info_request';
            
            console.log('📚 Extracted book title:', capitalizedTitle, 'with confidence:', patternObj.confidence);
            break;
          }
        } catch (patternError) {
          console.warn('Pattern matching error:', patternError);
          continue;
        }
      }
      
      // BƯỚC 3: Context detection (fallback)
      if (!entityResult.book_title) {
        const contextKeywords = {
          book: /(?:sách|book|cuốn|tác phẩm|edition|novel|story)/i,
          author: /(?:tác giả|author|viết|sáng tác)/i,
          content: /(?:nói về|kể về|về gì|nội dung|tóm tắt|summary)/i,
          category: /(?:thể loại|genre|loại sách)/i
        };
        
        for (const [key, pattern] of Object.entries(contextKeywords)) {
          try {
            if (pattern.test(lowerMessage)) {
              entityResult[`has_${key}_context`] = true;
              if (entityResult.confidence_score < 0.3) {
                entityResult.confidence_score = 0.3;
              }
            }
          } catch (contextError) {
            console.warn('Context detection error:', contextError);
          }
        }
        
        if (entityResult.has_book_context) {
          entityResult.extraction_method = 'context_only';
          entityResult.query_type = 'book_related';
        }
      }
      
      console.log('🧩 Entity recognition completed:', entityResult);
      
    } catch (error) {
      console.error('Entity recognition error:', error);
      
      // Return safe fallback
      entityResult.extraction_method = 'error';
      entityResult.confidence_score = 0;
      entityResult.has_book_context = /(?:sách|book)/i.test(lowerMessage);
    }
    
    return entityResult;
  };
  
  // 🧩 ENTITY VERIFICATION - Kiểm tra entities trong database với enhanced API
  const verifyEntitiesInDatabase = async (entityResult) => {
    const verificationResult = {
      ...entityResult,
      verification_status: 'not_verified',
      database_matches: [],
      suggested_alternatives: [],
      verification_confidence: 0
    };
    
    try {
      // BƯỚC 1: Verify book title if extracted
      if (entityResult.book_title) {
        // Call enhanced book search API
        const searchQuery = entityResult.book_title;
        
        // Use existing search API with simple fallback handling
        try {
          console.log('🔍 Trying to verify entity:', searchQuery);
          
          const searchResponse = await fetch(`/api/search.php?q=${encodeURIComponent(searchQuery)}&limit=3`);
          
          if (searchResponse.ok) {
            const data = await searchResponse.json();
            console.log('📊 Search API response:', data);
            
            if (data.success && data.data && data.data.books && data.data.books.length > 0) {
              verificationResult.database_matches.push(...data.data.books);
              verificationResult.verification_status = 'verified';
              verificationResult.verification_confidence = 0.9;
              verificationResult.entity_verified = true;
              
              console.log('📚 Entity verified in database:', searchQuery, '- Found:', data.data.books.length, 'matches');
            } else {
              console.log('📚 No matches found for:', searchQuery);
              verificationResult.verification_status = 'not_found';
            }
          } else {
            console.warn('Search API returned non-OK status:', searchResponse.status);
            verificationResult.verification_status = 'api_error';
          }
        } catch (searchError) {
          console.warn('Search API call failed:', searchError);
          verificationResult.verification_status = 'network_error';
          // Continue execution without breaking the flow
        }
        
        // If no exact match, provide fallback message from API
        if (verificationResult.database_matches.length === 0) {
          verificationResult.verification_status = 'not_found';
          verificationResult.needs_clarification = true;
          verificationResult.clarification_message = 
            `Xin lỗi, tôi không tìm thấy sách có tên '${entityResult.book_title}' trong cơ sở dữ liệu. ` +
            `Bạn có thể kiểm tra lại tên sách hoặc cung cấp thêm thông tin (ví dụ: tác giả, thể loại) không?`;
        }
      }
      
      // BƯỚC 2: Verify author if extracted (simplified with fallback)
      if (entityResult.author_name && !verificationResult.entity_verified) {
        try {
          const authorSearch = await fetch(`/api/search.php?q=${encodeURIComponent(entityResult.author_name)}&limit=3`);
          if (authorSearch.ok) {
            const authorData = await authorSearch.json();
            if (authorData.success && authorData.data && authorData.data.books && authorData.data.books.length > 0) {
              verificationResult.database_matches.push(...authorData.data.books);
              verificationResult.verification_status = 'verified';
              verificationResult.verification_confidence = 0.8;
              verificationResult.entity_verified = true;
              
              console.log('👤 Author verified in database:', entityResult.author_name);
            }
          }
        } catch (error) {
          console.warn('Author verification failed:', error);
          // Continue without breaking
        }
      }
      
      // BƯỚC 3: Verify category if extracted (simplified with fallback)
      if (entityResult.category && !verificationResult.entity_verified) {
        try {
          const categorySearch = await fetch(`/api/search.php?q=${encodeURIComponent(entityResult.category)}&limit=3`);
          if (categorySearch.ok) {
            const categoryData = await categorySearch.json();
            if (categoryData.success && categoryData.data && categoryData.data.books && categoryData.data.books.length > 0) {
              verificationResult.suggested_alternatives.push(...categoryData.data.books);
              verificationResult.verification_status = 'category_match';
              verificationResult.verification_confidence = 0.7;
              
              console.log('📂 Category matches found:', entityResult.category);
            }
          }
        } catch (error) {
          console.warn('Category verification failed:', error);
          // Continue without breaking
        }
      }
      
    } catch (error) {
      console.error('Entity verification error:', error);
      
      // Graceful fallback - don't break the pipeline
      verificationResult.verification_status = 'error';
      verificationResult.entity_verified = false;
      verificationResult.needs_clarification = true;
      
      // Provide helpful fallback message instead of technical error
      if (entityResult.book_title) {
        verificationResult.clarification_message = 
          `Tôi hiểu bạn đang hỏi về cuốn sách "${entityResult.book_title}". ` +
          `Tuy nhiên hệ thống đang gặp sự cố tạm thời. Bạn có thể thử lại hoặc cung cấp thêm thông tin về tác giả?`;
      } else {
        verificationResult.clarification_message = 
          'Hệ thống đang gặp sự cố tạm thời khi tìm kiếm. Bạn có thể thử lại với tên sách cụ thể hơn không?';
      }
      
      // Enhanced error details for debugging (not shown to user)
      verificationResult.error_details = {
        error_type: 'ENTITY_VERIFICATION_ERROR',
        error_message: error.message,
        error_stack: error.stack,
        timestamp: new Date().toISOString(),
        recovery_attempted: true
      };
      
      // Log for debugging but don't throw
      console.log('🔧 Entity verification failed gracefully, providing fallback response');
    }
    
    return verificationResult;
  };
  
  // 🧩 AI GATEWAY PIPELINE - intent-detect → entity-extract → entity-verify → query-or-fallback
  const processAIGatewayPipeline = async (userMessage, context) => {
    const pipelineResult = {
      user_message: userMessage,
      pipeline_steps: [],
      final_result: null,
      should_process: false,
      should_reject: false,
      fallback_response: null,
      processing_metadata: {}
    };
    
    try {
      // STEP 1: INTENT DETECTION
      console.log('🔍 AI Gateway Pipeline: Step 1 - Intent Detection');
      const intentResult = detectIntent(userMessage);
      pipelineResult.pipeline_steps.push({
        step: 'intent_detection',
        result: intentResult,
        status: 'completed'
      });
      
      // Check for out of scope rejection
      if (intentResult.intent === AI_INTENTS.OUT_OF_SCOPE) {
        pipelineResult.should_reject = true;
        pipelineResult.final_result = {
          message: userMessage,
          shouldReject: true,
          rejectionMessage: "Xin lỗi, tôi chỉ trả lời câu hỏi liên quan tới hệ thống WebDocSach và dữ liệu trong cơ sở dữ liệu. Tôi không thể trả lời yêu cầu ngoài phạm vi này.",
          intent: intentResult.intent,
          confidence: intentResult.confidence,
          reason: intentResult.reason
        };
        return pipelineResult;
      }
      
      // Check for low confidence rejection
      if (intentResult.confidence < 0.5) {
        pipelineResult.should_reject = true;
        pipelineResult.final_result = {
          message: userMessage,
          shouldReject: true,
          rejectionMessage: "Xin lỗi, tôi chỉ trả lời câu hỏi liên quan tới hệ thống WebDocSach và dữ liệu trong cơ sở dữ liệu. Tôi không thể trả lời yêu cầu ngoài phạm vi này.",
          intent: intentResult.intent,
          confidence: intentResult.confidence,
          reason: 'Low confidence - không rõ intent trong phạm vi WebDocSach'
        };
        return pipelineResult;
      }
      
      // STEP 2: ENTITY EXTRACTION
      console.log('🧩 AI Gateway Pipeline: Step 2 - Entity Extraction');
      const entityResult = recognizeEntities(userMessage);
      pipelineResult.pipeline_steps.push({
        step: 'entity_extraction',
        result: entityResult,
        status: 'completed'
      });
      
      // STEP 3: ENTITY VERIFICATION (with graceful error handling)
      console.log('🔍 AI Gateway Pipeline: Step 3 - Entity Verification');
      let verificationResult = entityResult;
      
      // Only verify if we have extracted entities
      if (entityResult.book_title || entityResult.author_name) {
        try {
          verificationResult = await verifyEntitiesInDatabase(entityResult);
          pipelineResult.pipeline_steps.push({
            step: 'entity_verification',
            result: verificationResult,
            status: 'completed'
          });
          
          // Check verification results with graceful handling
          if (verificationResult.verification_status === 'not_found') {
            // Allow processing with extracted entity anyway
            console.log('📚 Entity not found in DB, but allowing processing with extracted title');
            verificationResult.entity_verified = false;
            verificationResult.needs_clarification = true;
          }
          
          if (verificationResult.verification_status === 'error') {
            // Continue processing despite verification error
            console.log('⚠️ Verification error occurred, continuing with graceful fallback');
            verificationResult.entity_verified = false;
            verificationResult.needs_clarification = true;
          }
          
        } catch (verificationError) {
          console.warn('Entity verification failed with exception:', verificationError);
          
          // Graceful fallback - don't stop pipeline
          verificationResult = {
            ...entityResult,
            verification_status: 'error',
            entity_verified: false,
            needs_clarification: true,
            error_details: {
              error_type: 'VERIFICATION_EXCEPTION',
              error_message: verificationError.message,
              recovery_attempted: true
            }
          };
          
          pipelineResult.pipeline_steps.push({
            step: 'entity_verification',
            result: verificationResult,
            status: 'failed_gracefully'
          });
        }
      } else {
        // No entities extracted but intent is valid
        pipelineResult.pipeline_steps.push({
          step: 'entity_verification',
          result: { status: 'skipped', reason: 'no_entities_to_verify' },
          status: 'skipped'
        });
      }
      
      // STEP 4: FINAL PROCESSING DECISION
      console.log('✅ AI Gateway Pipeline: Step 4 - Processing Decision');
      pipelineResult.should_process = true;
      pipelineResult.final_result = {
        message: userMessage,
        shouldReject: false,
        intent: intentResult.intent,
        confidence: intentResult.confidence,
        entities: verificationResult,
        context: context,
        metadata: {
          // Metadata để backend xử lý theo Golden Rules
          strict_mode: true,
          deterministic: true,
          no_guessing: true,
          no_expansion: true,
          exact_answer_only: true,
          
          // Entity information for backend
          extracted_entities: verificationResult.extracted_entities || [],
          verified_book_title: verificationResult.book_title,
          verified_author: verificationResult.author_name,
          database_matches: verificationResult.database_matches || [],
          entity_confidence: verificationResult.confidence_score,
          
          database_context: {
            allowed_tables: ['books', 'users', 'reading_sessions', 'bookmarks', 'comments', 'categories'],
            require_auth: true,
            read_only: intentResult.intent !== 'BOOKMARK'
          },
          response_format: {
            language: 'vietnamese',
            structure: 'concise',
            include_source: true,
            include_timestamp: true,
            max_length: 500
          }
        }
      };
      
      console.log('🎯 AI Gateway Pipeline: Completed successfully');
      return pipelineResult;
      
    } catch (error) {
      console.error('❌ AI Gateway Pipeline Error:', error);
      
      // Graceful error handling - provide useful fallback
      pipelineResult.pipeline_steps.push({
        step: 'error_handling',
        result: { 
          error_type: 'PIPELINE_EXCEPTION',
          error_message: error.message,
          recovery_action: 'graceful_fallback'
        },
        status: 'failed_gracefully'
      });
      
      pipelineResult.should_process = false;
      pipelineResult.should_reject = false; // Don't reject, provide helpful response
      
      // Try to extract basic intent for helpful response
      let helpfulResponse = "Tôi hiểu bạn đang hỏi về sách. ";
      
      if (/nói về|kể về|về gì|nội dung/i.test(userMessage)) {
        helpfulResponse += "Bạn có thể cung cấp tên sách cụ thể để tôi có thể giúp bạn tốt hơn không?";
      } else if (/gợi ý|recommend|đề xuất/i.test(userMessage)) {
        helpfulResponse += "Tôi có thể gợi ý sách cho bạn. Bạn thích thể loại gì?";
      } else {
        helpfulResponse += "Bạn có thể hỏi cụ thể hơn về cuốn sách nào đó không?";
      }
      
      pipelineResult.fallback_response = helpfulResponse;
      
      console.log('🔄 Pipeline error handled gracefully with helpful response');
      return pipelineResult;
    }
  };
  
  // Legacy function maintained for backward compatibility
  const extractBookTitleFromMessage = (message) => {
    const entityResult = recognizeEntities(message);
    
    return {
      extracted_title: entityResult.book_title,
      original_text: entityResult.book_title,
      pattern_used: entityResult.extraction_method,
      confidence: entityResult.confidence_score,
      extraction_method: entityResult.extraction_method,
      has_book_context: entityResult.has_book_context
    };
  };
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    // Smooth scroll to bottom without affecting input focus
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: "smooth", 
        block: "end",
        inline: "nearest" 
      });
    }
  };

  useEffect(() => {
    // Only scroll if there are conversations and not currently typing
    if (conversations.length > 0) {
      // Add small delay to ensure DOM is updated
      setTimeout(scrollToBottom, 100);
    }
  }, [conversations]);
  
  useEffect(() => {
    // Get reading context when component mounts
    getReadingContext();
    
    // Listen for reading context updates
    const handleContextUpdate = (event) => {
      if (event.detail) {
        setReadingContext(event.detail);
        localStorage.setItem('currentReadingContext', JSON.stringify(event.detail));
      }
    };
    
    window.addEventListener('readingContextUpdate', handleContextUpdate);
    
    return () => {
      window.removeEventListener('readingContextUpdate', handleContextUpdate);
    };
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim()) {
      toast.error("Vui lòng nhập tin nhắn");
      return;
    }

    // Store current input focus element
    const activeElement = document.activeElement;
    const isDesktop = window.innerWidth >= 768;

    try {
      // BƯỚC 1: LẤY READING CONTEXT
      const context = getReadingContext();
      
      // BƯỚC 2: AI GATEWAY PIPELINE - Triệt để theo đặc tả
      console.log('🚀 Starting AI Gateway Pipeline for:', message);
      
      // Debug mode - simplified processing for testing
      const isDebugMode = process.env.NODE_ENV === 'development';
      
      if (isDebugMode) {
        console.log('🐛 Debug mode: Simplified pipeline processing');
        
        // Simple intent detection
        let simpleIntent = 'BOOK_INFO';
        let simpleConfidence = 0.8;
        
        if (/gợi ý|recommend/i.test(message)) {
          simpleIntent = 'RECOMMEND';
        } else if (/thời tiết|tin tức/i.test(message)) {
          simpleIntent = 'OUT_OF_SCOPE';
          simpleConfidence = 1.0;
        }
        
        // If out of scope, reject
        if (simpleIntent === 'OUT_OF_SCOPE') {
          const rejectionResponse = {
            user_message: message,
            ai_response: "Xin lỗi, tôi chỉ trả lời câu hỏi liên quan tới hệ thống WebDocSach và dữ liệu trong cơ sở dữ liệu. Tôi không thể trả lời yêu cầu ngoài phạm vi này.",
            created_at: new Date().toISOString(),
            intent: simpleIntent,
            confidence: simpleConfidence,
            metadata: {
              rejected: true,
              rejection_reason: 'out_of_scope_debug_mode',
              scope_check: 'FAILED'
            }
          };
          
          const currentConversations = conversations || [];
          useAIStore.setState({
            conversations: [...currentConversations, rejectionResponse]
          });
          
          setMessage("");
          return;
        }
        
        // For valid messages, extract simple book title
        let extractedTitle = null;
        const titleMatch = message.match(/^(.+?)\s*[,，]\s*(?:bạn cũng thể|có thể|hãy)?\s*(?:nói về|kể về|về gì|nội dung gì)/i);
        if (titleMatch) {
          extractedTitle = titleMatch[1].trim();
        }
        
        // Create simple processed message
        let processedMessage = message;
        if (extractedTitle) {
          processedMessage = `Thông tin về cuốn sách "${extractedTitle}": ${message}`;
          console.log('📚 Debug mode - Auto-clarified message:', processedMessage);
        }
        
        // Send original message to AI (not processed version)
        // sendMessage already adds to conversations, so just await it
        await sendMessage(message, context?.book_id, {
          original_message: message,
          processed_message: processedMessage,
          intent: simpleIntent,
          confidence: simpleConfidence,
          readingContext: context,
          debug_mode: true,
          extracted_book_title: extractedTitle,
          
          ai_instructions: {
            strict_mode: false,
            book_title_format: "ALWAYS wrap book titles in single quotes: 'Book Title'",
            debug_mode: true,
            simple_processing: true
          }
        });
        
        setMessage("");
        console.log('✅ Debug mode processing completed');
        
        // Restore focus to input
        setTimeout(() => {
          if (isDesktop && desktopInputRef.current) {
            desktopInputRef.current.focus();
          } else if (!isDesktop && mobileInputRef.current) {
            mobileInputRef.current.focus();
          }
        }, 100);
        return;
      }
      
      // Normal pipeline processing (if not debug mode)
      const pipelineResult = await processAIGatewayPipeline(message, context);
      
      // BƯỚC 3: XỬ LÝ KẾT QUẢ PIPELINE
      
      // 3A: REJECTION - Hard reject ngoài phạm vi
      if (pipelineResult.should_reject) {
        const rejectionResponse = {
          user_message: message,
          ai_response: pipelineResult.final_result.rejectionMessage,
          created_at: new Date().toISOString(),
          intent: pipelineResult.final_result.intent,
          confidence: pipelineResult.final_result.confidence,
          reason: pipelineResult.final_result.reason,
          metadata: {
            rejected: true,
            rejection_reason: pipelineResult.final_result.reason,
            scope_check: 'FAILED',
            pipeline_steps: pipelineResult.pipeline_steps
          }
        };
        
        // Thêm vào conversations local (không lưu server)
        const currentConversations = conversations || [];
        useAIStore.setState({
          conversations: [...currentConversations, rejectionResponse]
        });
        
        setMessage("");
        
        // Log rejection cho analytics
        console.log('🚫 WEBDOCSACH AI REJECTION LOG:');
        console.log('📝 Rejected Message:', message);
        console.log('🎯 Intent:', pipelineResult.final_result.intent);
        console.log('📊 Confidence:', pipelineResult.final_result.confidence);
        console.log('❌ Reason:', pipelineResult.final_result.reason);
        console.log('🔧 Pipeline Steps:', pipelineResult.pipeline_steps);
        
        // Restore focus to input
        setTimeout(() => {
          if (isDesktop && desktopInputRef.current) {
            desktopInputRef.current.focus();
          } else if (!isDesktop && mobileInputRef.current) {
            mobileInputRef.current.focus();
          }
        }, 100);
        return;
      }
      
      // 3B: FALLBACK RESPONSE - Entity verification failed hoặc cần clarification
      if (pipelineResult.fallback_response || (pipelineResult.final_result && pipelineResult.final_result.entities && pipelineResult.final_result.entities.needs_clarification)) {
        
        let fallbackMessage = pipelineResult.fallback_response;
        
        // If no specific fallback, create intelligent response based on extracted entities
        if (!fallbackMessage && pipelineResult.final_result.entities.book_title) {
          fallbackMessage = `Tôi hiểu bạn đang hỏi về cuốn sách "${pipelineResult.final_result.entities.book_title}". ` +
            `Hãy để tôi tìm thông tin về cuốn sách này cho bạn.`;
          
          // Try to process anyway with extracted title
          const processResult = pipelineResult.final_result;
          
          // Create basic message for AI to process
          let processedMessage = `Thông tin về cuốn sách "${processResult.entities.book_title}": ${message}`;
          
          // Send to AI with basic metadata
          await sendMessage(processedMessage, context?.book_id, {
            original_message: message,
            processed_message: processedMessage,
            intent: processResult.intent,
            confidence: processResult.confidence,
            readingContext: context,
            
            // Basic entity info
            extracted_book_title: processResult.entities.book_title,
            entity_confidence: processResult.entities.confidence_score,
            verification_status: 'fallback_processing',
            
            // Simplified AI instructions for fallback
            ai_instructions: {
              strict_mode: false, // Relax strict mode for fallback
              book_title_format: "ALWAYS wrap book titles in single quotes: 'Book Title'",
              fallback_mode: true,
              extracted_title: processResult.entities.book_title,
              instruction: `User is asking about the book "${processResult.entities.book_title}". Provide helpful information or ask for clarification if this book is not found.`
            }
          });
          
          setMessage("");
          
          console.log('🔄 Fallback processing with extracted entity:', processResult.entities.book_title);
          
          // Restore focus to input
          setTimeout(() => {
            if (isDesktop && desktopInputRef.current) {
              desktopInputRef.current.focus();
            } else if (!isDesktop && mobileInputRef.current) {
              mobileInputRef.current.focus();
            }
          }, 100);
          return;
        }
        
        // Default fallback response
        if (!fallbackMessage) {
          fallbackMessage = "Tôi cần thêm thông tin để hiểu câu hỏi của bạn. Bạn có thể cung cấp tên sách cụ thể hoặc tác giả không?";
        }
        
        const fallbackResponse = {
          user_message: message,
          ai_response: fallbackMessage,
          created_at: new Date().toISOString(),
          intent: 'FALLBACK',
          metadata: {
            fallback: true,
            fallback_reason: 'entity_verification_failed_with_graceful_handling',
            pipeline_steps: pipelineResult.pipeline_steps,
            entity_verification_failed: true,
            extracted_entities: pipelineResult.final_result?.entities?.extracted_entities || []
          }
        };
        
        // Thêm vào conversations local
        const currentConversations = conversations || [];
        useAIStore.setState({
          conversations: [...currentConversations, fallbackResponse]
        });
        
        setMessage("");
        
        console.log('🔄 Graceful fallback response:', fallbackMessage);
        console.log('🔧 Pipeline Steps:', pipelineResult.pipeline_steps);
        
        // Restore focus to input
        setTimeout(() => {
          if (isDesktop && desktopInputRef.current) {
            desktopInputRef.current.focus();
          } else if (!isDesktop && mobileInputRef.current) {
            mobileInputRef.current.focus();
          }
        }, 100);
        return;
      }
      
      // BƯỚC 4: GỬI TIN NHẮN HỢP LỆ - Gửi tin nhắn gốc với metadata riêng
      // Extract book info trước khi gửi
      const extractedBookInfo = extractBookTitleFromMessage(message);
      
      // Context tracking - kiểm tra current_book từ conversation history
      let currentBookContext = null;
      if (conversations.length > 0) {
        // Tìm sách được đề cập gần nhất
        for (let i = conversations.length - 1; i >= 0; i--) {
          const conv = conversations[i];
          if (conv.ai_response) {
            // Extract book title từ AI response (wrapped in single quotes)
            const bookMatch = conv.ai_response.match(/'([^']+)'/);
            if (bookMatch) {
              currentBookContext = bookMatch[1];
              console.log('📚 Found current book context:', currentBookContext);
              break;
            }
          }
        }
      }
      
      // Nếu extract được tên sách với confidence cao, tạo clarified message
      let processedMessage = message;
      if (extractedBookInfo.extracted_title && extractedBookInfo.confidence > 0.7) {
        // Tạo message rõ ràng hơn cho AI
        processedMessage = `Thông tin về cuốn sách "${extractedBookInfo.extracted_title}": ${message}`;
        console.log('📚 Auto-clarified message:', processedMessage);
      } else if (currentBookContext && /^(có bao nhiêu|mấy|bao nhiêu)/.test(message.toLowerCase().trim())) {
        // Nếu câu hỏi ngắn + có context sách → thêm context
        processedMessage = `Về cuốn sách "${currentBookContext}": ${message}`;
        console.log('📚 Added book context:', processedMessage);
      }
      
      // Gửi tin nhắn gốc, metadata được gửi trong parameters
      await sendMessage(processedMessage, context?.book_id, {
        // Metadata cho backend xử lý AI
        original_message: message,
        processed_message: processedMessage,
        intent: processResult.intent,
        confidence: processResult.confidence,
        readingContext: context,
        
        // Extract potential book title from user message
        extracted_book_info: extractedBookInfo,
        
        // Strict processing instructions
        ai_instructions: {
          strict_mode: true,
          deterministic: true,
          no_guessing: true,
          no_expansion: true,
          exact_answer_only: true,
          source_required: true,
          scope_webdocsach_only: true,
          
          // Context tracking cho conversation
          conversation_context: {
            current_book: currentBookContext,
            enable_coreference: true,
            track_book_mentions: true,
            resolve_pronouns: true,
            examples: [
              "User: 'Số Đỏ do ai xuất bản?' → Current book: 'Số Đỏ'",
              "User: 'có bao nhiêu trang?' → Context: cuốn 'Số Đỏ' → Answer: số trang của Số Đỏ"
            ]
          },
          
          // CRITICAL: Book title formatting rule
          book_title_format: "ALWAYS wrap book titles in single quotes: 'Book Title'",
          example_book_title: "'Sapiens: Lược Sử Loài Người'",
          
          // Context detection rules
          context_detection: {
            // Khi user hỏi về nội dung mà có tên sách trong câu
            detect_book_in_question: "Extract book title from user question when they ask about content",
            patterns_to_detect: [
              "'{book_name}' nói về gì",
              "{book_name}, bạn cũng thể nói về nội dung gì", 
              "{book_name}(nói về nội dung gì)",
              "cuốn {book_name} kể về gì"
            ],
            instruction: "When user mentions a book name + asks about content, treat the mentioned text as book title"
          },
          
          // Simple formatting rules
          basic_rules: [
            "Tên sách phải có dấu nháy đơn: 'Tên Sách'",
            "Không được bỏ dấu nháy đơn khi mention tên sách",
            "Ví dụ đúng: 'Sapiens: Lược Sử Loài Người'",
            "Ví dụ sai: Sapiens: Lược Sử Loài Người",
            "Khi user hỏi về nội dung + mention tên sách, hãy search theo tên sách đó"
          ]
        },
        
        // Database context
        database_context: {
          // Database context
          allowed_tables: ['books', 'users', 'reading_sessions', 'bookmarks', 'comments', 'categories'],
          require_auth: true,
          read_only: processResult.intent !== 'BOOKMARK',
          
          // Field validation rules
          required_fields: {
            books: ['title', 'author', 'category'],
            optional_fields: ['pages', 'rating', 'summary', 'publish_date']
          },
          
          // Response validation
          validation_rules: {
            book_title_mandatory: "Every book title MUST be wrapped in single quotes: 'Title'",
            correct_example: "'Sapiens: Lược Sử Loài Người'",
            incorrect_example: "Sapiens: Lược Sử Loài Người (missing quotes)",
            enforce_quotes: "Never return book title without single quotes",
            
            // Extract book title from user question
            extract_book_from_question: {
              instruction: "When user asks about book content, extract book title from their question",
              examples: [
                "User: 'tôi tài giỏi, bạn cũng thể nói về nội dung gì' → Book: 'Tôi Tài Giỏi, Bạn Cũng Thể'",
                "User: 'sapiens nói về gì' → Book: 'Sapiens'", 
                "User: 'đắc nhân tâm kể về gì' → Book: 'Đắc Nhân Tâm'"
              ],
              pattern: "Extract everything before keywords: 'nói về', 'kể về', 'về gì', 'nội dung gì'"
            }
          }
        },
        
        // Response format requirements
        response_format: {
          language: 'vietnamese',
          structure: 'concise',
          include_source: true,
          include_timestamp: true,
          max_length: 500,
          
          // CRITICAL: Book title format enforcement
          book_title_rule: "ALWAYS use single quotes around book titles: 'Book Title'",
          mandatory_format: "'Sapiens: Lược Sử Loài Người'",
          never_without_quotes: "Never return book title without single quotes",
          
          // Handle user input without quotes
          user_input_processing: {
            instruction: "When user mentions book title without quotes, still search and respond with quotes",
            examples: [
              "User input: 'tôi tài giỏi, bạn cũng thể nói về gì' → Search for: 'Tôi Tài Giỏi, Bạn Cũng Thể'",
              "User input: 'sapiens kể về gì' → Search for: 'Sapiens'",
              "User input: 'đắc nhân tâm nội dung' → Search for: 'Đắc Nhân Tâm'"
            ],
            rule: "Extract book title from user question, then search database, then respond with quoted title"
          }
        }
      });
      
      setMessage("");
      
      // BƯỚC 5: LOGGING CHO ANALYTICS & AUDIT
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ WEBDOCSACH AI PROCESSING LOG:');
        console.log('📝 Original Message:', message);
        console.log('🔧 Processed Message:', processedMessage);
        console.log('📚 Extracted Book Info:', extractedBookInfo);
        console.log('🎯 Intent:', processResult.intent);
        console.log('� Confidence:', processResult.confidence);
        console.log('📚 Reading Context:', context);
        console.log('� Metadata:', processResult.metadata);
        
        // Audit log entry theo đặc tả
        const auditLogEntry = {
          timestamp: new Date().toISOString(),
          user_id: user?.id || 'anonymous',
          session_id: sessionStorage.getItem('session_id') || 'no_session',
          original_message: message,
          enhanced_message: processResult.enhancedMessage,
          intent: processResult.intent,
          confidence: processResult.confidence,
          reading_context: context?.book_id || null,
          scope_check: 'PASSED',
          metadata: processResult.metadata,
          strict_mode: true,
          deterministic: true
        };
        console.log('📋 AUDIT LOG ENTRY:', auditLogEntry);
      }
      
      // Restore focus to input after sending
      setTimeout(() => {
        if (isDesktop && desktopInputRef.current) {
          desktopInputRef.current.focus();
        } else if (!isDesktop && mobileInputRef.current) {
          mobileInputRef.current.focus();
        }
      }, 100);
      
    } catch (error) {
      console.error('❌ WEBDOCSACH AI ERROR:', error);
      
      // Error handling theo đặc tả
      const errorResponse = {
        user_message: message,
        ai_response: "Hệ thống đang gặp lỗi tạm thời khi truy xuất dữ liệu. Vui lòng thử lại sau.",
        created_at: new Date().toISOString(),
        intent: 'ERROR',
        metadata: {
          error: true,
          error_message: error.message,
          error_type: 'SYSTEM_ERROR'
        }
      };
      
      // Thêm error response vào conversations
      const currentConversations = conversations || [];
      useAIStore.setState({
        conversations: [...currentConversations, errorResponse]
      });
      
      toast.error("Hệ thống tạm thời gặp lỗi");
      
      // Also restore focus on error
      setTimeout(() => {
        if (isDesktop && desktopInputRef.current) {
          desktopInputRef.current.focus();
        } else if (!isDesktop && mobileInputRef.current) {
          mobileInputRef.current.focus();
        }
      }, 100);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Bạn có chắc muốn xóa toàn bộ cuộc trò chuyện?")) {
      clearConversation();
      toast.success("Đã xóa cuộc trò chuyện");
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Enhanced AI-friendly background */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-100/30 via-transparent to-blue-100/30"></div>
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-300 to-transparent"></div>
      </div>
      
      {/* AI-themed floating elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-gradient-to-br from-purple-400/15 to-blue-400/15 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-gradient-to-br from-pink-400/15 to-purple-400/15 rounded-full blur-3xl animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl animate-float" style={{animationDelay: '4s'}}></div>
      </div>

      {/* Header */}
      <div className="relative z-10 bg-white/90 backdrop-blur-xl border-b border-gray-200/50 p-6 shadow-lg">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
              <ChatBubbleLeftRightIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                AI Assistant
              </h1>
              <p className="text-sm text-gray-500 flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                Trợ lý đọc sách thông minh ✨
              </p>
              {readingContext.book_id && (
                <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-xs text-blue-800 font-medium">📖 Đang đọc:</p>
                  <p className="text-sm text-blue-700">{readingContext.book_title}</p>
                  {readingContext.chapter_title && (
                    <p className="text-xs text-blue-600">{readingContext.chapter_title} • {readingContext.reading_progress}%</p>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {conversations.length > 0 && (
            <button
              onClick={handleClearChat}
              className="flex items-center px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors duration-200 font-medium"
            >
              <TrashIcon className="h-4 w-4 mr-2" />
              Xóa cuộc trò chuyện
            </button>
          )}
        </div>
      </div>

      {/* Chat Content */}
      <div className="flex-1 flex flex-col relative z-10">
        {/* Welcome Message */}
        {conversations.length === 0 && (
          <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
            <div className="text-center max-w-4xl mx-auto w-full">
              <div className="mb-8 relative">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <RocketLaunchIcon className="h-12 w-12 text-white animate-bounce" />
                </div>
              </div>
              
              {/* AI Banner */}
              <div className="mb-8 relative">
                <div className="bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-cyan-500/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 text-center">
                  <div className="flex items-center justify-center mb-2">
                    <span className="text-2xl animate-pulse mr-3">✨</span>
                    <span className="text-lg font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                      Khám phá thế giới sách thông minh cùng BookMind
                    </span>
                    <span className="text-2xl animate-pulse ml-3">🤖</span>
                  </div>
                  <p className="text-sm text-gray-600">Trợ lý AI thông minh - Hiểu sách như bạn đọc</p>
                </div>
              </div>
              
              <h3 className="text-4xl font-black bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 bg-clip-text text-transparent mb-4 flex items-center justify-center">
                <span className="mr-3 text-3xl animate-bounce">🧠</span>
                Chào mừng đến với AI Assistant
                <span className="ml-3 text-3xl animate-pulse">✨</span>
              </h3>
              <p className="text-gray-600 mb-12 max-w-lg mx-auto text-lg leading-relaxed">
                Bắt đầu cuộc trò chuyện thú vị với AI về bất kỳ cuốn sách nào. Tôi có 
                thể giúp bạn hiểu sâu hơn về nội dung! 📚✨
              </p>

              {/* Enhanced suggestion messages */}
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-center mb-8">
                  <div className="flex items-center bg-gradient-to-r from-blue-50 to-purple-50 px-6 py-3 rounded-full border border-blue-200/50">
                    <RocketLaunchIcon className="h-5 w-5 text-blue-600 mr-3 animate-bounce" />
                    <p className="text-sm font-bold text-gray-700">Gợi ý câu hỏi để bắt đầu:</p>
                  </div>
                </div>
                
                <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-700 ease-in-out ${
                  focusedCard !== null ? 'transform-gpu' : ''
                } ${
                  isChatFocused ? 'opacity-30 blur-sm scale-95' : 'opacity-100'
                }`}>
                  {[
                    { 
                      icon: BookOpenIcon, 
                      emoji: "📚",
                      title: "Thông tin sách và tác giả", 
                      desc: "Tìm hiểu chi tiết về cuốn sách bạn quan tâm",
                      color: "from-blue-500 to-blue-600",
                      bg: "#E0F3FF",
                      shadowColor: "rgba(59, 130, 246, 0.4)",
                      sampleMessage: "Cuốn sách này nói về gì? Ai là tác giả?"
                    },
                    { 
                      icon: LightBulbIcon, 
                      emoji: "💡",
                      title: "Gợi ý sách phù hợp", 
                      desc: "Tìm cuốn sách hoàn hảo dựa trên sở thích",
                      color: "from-pink-500 to-rose-600",
                      bg: "#FFE0F0",
                      shadowColor: "rgba(236, 72, 153, 0.4)",
                      sampleMessage: "Gợi ý sách tương tự như những cuốn tôi đã đọc"
                    },
                    { 
                      icon: ChartBarIcon, 
                      emoji: "📊",
                      title: "Thống kê đọc sách", 
                      desc: "Xem tiến độ và thành tích đọc của bạn",
                      color: "from-emerald-500 to-teal-600",
                      bg: "#E0FFF3",
                      shadowColor: "rgba(16, 185, 129, 0.4)",
                      sampleMessage: "Tôi đã đọc được bao nhiêu cuốn sách?"
                    },
                    { 
                      icon: HeartIcon, 
                      emoji: "🗂️",
                      title: "Quản lý thư viện cá nhân", 
                      desc: "Xem sách 'đang đọc / muốn đọc / đã đọc'",
                      color: "from-yellow-500 to-orange-600",
                      bg: "#FFF8E0",
                      shadowColor: "rgba(249, 115, 22, 0.4)",
                      sampleMessage: "Hiển thị thư viện sách của tôi"
                    },
                  ].map((suggestion, index) => {
                    const IconComponent = suggestion.icon;
                    return (
                      <button
                        key={index}
                        onClick={() => {
                          // Create context-aware message
                          let contextMessage = suggestion.sampleMessage;
                          
                          if (readingContext.book_id) {
                            switch(index) {
                              case 0: // Thông tin sách
                                contextMessage = `Thông tin chi tiết về "${readingContext.book_title}" tôi đang đọc`;
                                break;
                              case 1: // Gợi ý sách
                                contextMessage = `Gợi ý sách tương tự như "${readingContext.book_title}"`;
                                break;
                              case 2: // Thống kê
                                contextMessage = `Thống kê tiến độ đọc "${readingContext.book_title}" và tổng quan đọc sách`;
                                break;
                              case 3: // Thư viện
                                contextMessage = `Thư viện sách của tôi và vị trí "${readingContext.book_title}" trong đó`;
                                break;
                            }
                          }
                          
                          setMessage(contextMessage);
                          setFocusedCard(null);
                        }}
                        onMouseEnter={() => setFocusedCard(index)}
                        onMouseLeave={() => setFocusedCard(null)}
                        className={`group relative p-6 text-left backdrop-blur-lg border-2 border-white/50 rounded-3xl transition-all duration-700 ease-in-out transform overflow-hidden ${
                          focusedCard !== null && focusedCard !== index 
                            ? 'opacity-40 blur-sm scale-95' 
                            : 'opacity-100 hover:shadow-2xl hover:scale-105 hover:-rotate-1'
                        } ${
                          isChatFocused ? 
                            (index < 2 ? 'translate-x-[-120px]' : 'translate-x-[120px]') 
                            : 'translate-x-0'
                        }`}
                        style={{
                          backgroundColor: suggestion.bg,
                          boxShadow: focusedCard === index 
                            ? `0 25px 60px rgba(0,0,0,0.15), 0 0 30px ${suggestion.shadowColor}` 
                            : '0 10px 30px rgba(0,0,0,0.1)'
                        }}
                      >
                        <div className={`absolute inset-0 bg-gradient-to-r ${suggestion.color} transition-opacity duration-500 ${
                          focusedCard === index ? 'opacity-10' : 'opacity-0 group-hover:opacity-5'
                        }`}></div>
                        <div className="relative">
                          <div className="flex items-center mb-3">
                            <div className={`w-12 h-12 bg-gradient-to-r ${suggestion.color} rounded-2xl flex items-center justify-center mr-4 group-hover:rotate-12 group-hover:scale-110 transition-all duration-500 shadow-lg`}>
                              <IconComponent className="h-6 w-6 text-white" />
                            </div>
                            <span className="text-2xl group-hover:animate-bounce">{suggestion.emoji}</span>
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2 group-hover:text-gray-700 transition-colors duration-300">
                            {suggestion.title}
                          </h4>
                          <p className="text-sm text-gray-600 group-hover:text-gray-500 transition-colors duration-300">
                            {suggestion.desc}
                          </p>
                          <p className="text-xs text-gray-500 mt-2 italic">
                            "💬 {suggestion.sampleMessage}"
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                
                {/* Input Area cho Welcome Screen */}
                <div 
                  className={`mt-12 max-w-2xl mx-auto bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border border-blue-200/50 transition-all duration-700 ease-in-out ${
                    isChatFocused ? 'scale-110 -translate-y-12 shadow-2xl ring-4 ring-purple-500/20' : 'scale-100 translate-y-0'
                  }`}
                  onMouseEnter={() => setIsChatFocused(true)}
                  onMouseLeave={() => setIsChatFocused(false)}
                  style={{
                    boxShadow: isChatFocused 
                      ? '0 25px 80px rgba(139, 92, 246, 0.3), 0 0 50px rgba(59, 130, 246, 0.2)' 
                      : undefined
                  }}
                >
                  <div className="text-center mb-4">
                    <div className="flex items-center justify-center mb-2">
                      <h4 className="text-lg font-bold text-gray-800">💬 Bắt đầu trò chuyện</h4>
                      {isChatFocused && (
                        <div className="ml-3 flex items-center">
                          <span className="text-purple-600 animate-pulse">🔮</span>
                          <div className="ml-2 flex space-x-1">
                            <div className="w-1 h-4 bg-purple-500 rounded-full animate-pulse"></div>
                            <div className="w-1 h-6 bg-purple-500 rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                            <div className="w-1 h-4 bg-purple-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className={`text-sm transition-colors duration-500 ${
                      isChatFocused ? 'text-purple-600 font-medium' : 'text-gray-600'
                    }`}>
                      {isChatFocused ? '✨ AI đang lắng nghe bạn...' : 'Hỏi AI về bất kỳ cuốn sách nào bạn muốn!'}
                    </p>
                  </div>
                  <form onSubmit={handleSendMessage}>
                    <div className="flex items-end space-x-4">
                      <div className="flex-1 relative">
                        <textarea
                          ref={desktopInputRef}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="💬 Hỏi AI về cuốn sách bạn đang đọc..."
                          className={`w-full px-6 py-4 bg-white border-2 rounded-2xl outline-none resize-none transition-all duration-500 shadow-lg text-lg placeholder-gray-400 ${
                            isChatFocused 
                              ? 'border-purple-500 ring-4 ring-purple-500/20 shadow-purple-500/20' 
                              : 'border-gray-200/50 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                          }`}
                          rows="3"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage(e);
                            }
                          }}
                        />
                        <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                          {message.length}/1000
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={!message.trim() || isTyping}
                        className="w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-2xl shadow-lg hover:shadow-xl disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center group"
                      >
                        {isTyping ? (
                          <SparklesIcon className="h-5 w-5 animate-spin" />
                        ) : (
                          <PaperAirplaneIcon className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-3 text-center">
                      💡 Nhấn <kbd className="px-2 py-1 bg-gray-100 rounded text-xs">Enter</kbd> để gửi, 
                      <kbd className="px-2 py-1 bg-gray-100 rounded text-xs ml-1">Shift + Enter</kbd> để xuống dòng
                    </p>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        {conversations.length > 0 && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Debug Panel - Hidden by default, uncomment for debugging
            {process.env.NODE_ENV === 'development' && window.location.search.includes('debug=true') && (
              <div className="max-w-4xl mx-auto mb-6">
                <div className="bg-gray-900 text-green-400 rounded-lg p-4 font-mono text-xs">
                  <div className="mb-2 text-yellow-400 font-bold">🔧 WEBDOCSACH AI DEBUG PANEL (Development Mode)</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-blue-400">📊 Session Info:</div>
                      <div>User ID: {user?.id || 'anonymous'}</div>
                      <div>Conversations: {conversations.length}</div>
                      <div>Reading Context: {readingContext.book_id ? `Book ${readingContext.book_id}` : 'None'}</div>
                    </div>
                    <div>
                      <div className="text-blue-400">⚙️ System Status:</div>
                      <div>Strict Mode: ✅ ENABLED</div>
                      <div>Deterministic: ✅ ENABLED</div>
                      <div>Scope Check: ✅ ACTIVE</div>
                    </div>
                  </div>
                  {conversations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-700">
                      <div className="text-blue-400">📈 Last Message Stats:</div>
                      <div>Intent: {conversations[conversations.length - 1]?.intent || 'N/A'}</div>
                      <div>Confidence: {conversations[conversations.length - 1]?.confidence || 'N/A'}</div>
                      <div>Status: {conversations[conversations.length - 1]?.metadata?.rejected ? '🚫 REJECTED' : '✅ PROCESSED'}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
            */}
            
            <div className="max-w-4xl mx-auto space-y-6">
              {conversations.map((conv, index) => (
                <div key={index} className="space-y-4">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="max-w-3xl px-6 py-4 rounded-3xl shadow-lg backdrop-blur-sm bg-gradient-to-r from-blue-600 to-purple-600 text-white ml-12">
                      <div className="flex items-start space-x-3">
                        <div className="flex-1">
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {conv.user_message}
                          </p>
                          <p className="text-xs mt-2 text-blue-100">
                            Bạn • {formatTime(conv.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* AI Response */}
                  {conv.ai_response && (
                    <div className="flex justify-start">
                      <div className={`max-w-3xl px-6 py-4 rounded-3xl shadow-lg backdrop-blur-sm mr-12 border ${
                        conv.metadata?.rejected 
                          ? 'bg-red-50/90 border-red-200/50 text-red-900' 
                          : 'bg-white/90 border-gray-200/50 text-gray-900'
                      }`}>
                        <div className="flex items-start space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                            conv.metadata?.rejected 
                              ? 'bg-gradient-to-br from-red-500 to-red-600' 
                              : conv.metadata?.error
                              ? 'bg-gradient-to-br from-orange-500 to-orange-600'
                              : 'bg-gradient-to-br from-blue-500 to-purple-600'
                          }`}>
                            {conv.metadata?.rejected ? (
                              <span className="text-white text-sm">🚫</span>
                            ) : conv.metadata?.error ? (
                              <span className="text-white text-sm">⚠️</span>
                            ) : (
                              <SparklesIcon className="h-4 w-4 text-white" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="whitespace-pre-wrap leading-relaxed">
                              {conv.ai_response}
                            </p>
                            
                            {/* Hiển thị metadata cho rejected messages */}
                            {conv.metadata?.rejected && (
                              <div className="mt-3 p-3 bg-red-100 rounded-lg border border-red-200">
                                <p className="text-xs text-red-700 font-medium">
                                  🔒 Scope Check: FAILED
                                </p>
                                <p className="text-xs text-red-600 mt-1">
                                  Intent: {conv.intent} | Confidence: {conv.confidence}
                                </p>
                                {conv.reason && (
                                  <p className="text-xs text-red-600 mt-1">
                                    Reason: {conv.reason}
                                  </p>
                                )}
                              </div>
                            )}
                            
                            {/* Hiển thị metadata cho error messages */}
                            {conv.metadata?.error && (
                              <div className="mt-3 p-3 bg-orange-100 rounded-lg border border-orange-200">
                                <p className="text-xs text-orange-700 font-medium">
                                  ⚠️ System Error
                                </p>
                                <p className="text-xs text-orange-600 mt-1">
                                  Type: {conv.metadata.error_type}
                                </p>
                              </div>
                            )}
                            
                            {/* Normal timestamp */}
                            <p className={`text-xs mt-2 ${
                              conv.metadata?.rejected ? 'text-red-500' : 
                              conv.metadata?.error ? 'text-orange-500' : 'text-gray-500'
                            }`}>
                              AI Assistant • {formatTime(conv.created_at)}
                              {conv.metadata?.rejected && ' • REJECTED'}
                              {conv.metadata?.error && ' • ERROR'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="max-w-3xl px-6 py-4 rounded-3xl shadow-lg backdrop-blur-sm bg-white/90 text-gray-900 mr-12 border border-gray-200/50">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <SparklesIcon className="h-4 w-4 text-white animate-spin" />
                      </div>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div ref={messagesEndRef} />
            
            {/* Input Area for Messages View */}
            <div className="mt-8 max-w-2xl mx-auto bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border border-blue-200/50">
              <form onSubmit={handleSendMessage}>
                <div className="flex items-end space-x-4">
                  <div className="flex-1 relative">
                    <textarea
                      ref={mobileInputRef}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="💬 Tiếp tục trò chuyện với AI..."
                      className="w-full px-6 py-4 bg-white border-2 border-gray-200/50 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none resize-none transition-all duration-300 shadow-lg text-lg placeholder-gray-400"
                      rows="3"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                    />
                    <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                      {message.length}/1000
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={!message.trim() || isTyping}
                    className="w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-2xl shadow-lg hover:shadow-xl disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center group"
                  >
                    {isTyping ? (
                      <SparklesIcon className="h-5 w-5 animate-spin" />
                    ) : (
                      <PaperAirplaneIcon className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-3 text-center">
                  💡 Nhấn <kbd className="px-2 py-1 bg-gray-100 rounded text-xs">Enter</kbd> để gửi, 
                  <kbd className="px-2 py-1 bg-gray-100 rounded text-xs ml-1">Shift + Enter</kbd> để xuống dòng
                </p>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Utility functions for Reader integration
export const updateReadingContext = (context) => {
  // Update localStorage
  localStorage.setItem('currentReadingContext', JSON.stringify(context));
  
  // Dispatch custom event for real-time updates
  window.dispatchEvent(new CustomEvent('readingContextUpdate', { 
    detail: context 
  }));
};

export const getStoredReadingContext = () => {
  try {
    const stored = localStorage.getItem('currentReadingContext');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

// Helper function to be called from Reader when user navigates
export const trackReadingProgress = (bookId, chapterId, position, progress) => {
  const context = {
    book_id: bookId,
    chapter_id: chapterId,
    current_position: position,
    reading_progress: progress,
    last_read_time: new Date().toISOString()
  };
  
  updateReadingContext(context);
};

export default Chat;