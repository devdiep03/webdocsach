import React, { useState, useRef, useEffect } from "react";
import {
  XMarkIcon,
  PaperAirplaneIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAIStore } from "../../store";
import './styles.css';

// Custom Chat Bubble Icon with 3 dots
const ChatBubbleIcon = () => (
  <svg width="32" height="32" viewBox="0 0 40 40" fill="none" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
    {/* Bubble background */}
    <path d="M8 10 C8 8.34 9.34 7 11 7 L29 7 C30.66 7 32 8.34 32 10 L32 22 C32 23.66 30.66 25 29 25 L18 25 L12 30 L12 25 L11 25 C9.34 25 8 23.66 8 22 Z" fill="white" fillOpacity="0.95"/>
    {/* 3 dots */}
    <circle cx="14" cy="16" r="1.8" fill="currentColor" fillOpacity="0.7"/>
    <circle cx="20" cy="16" r="1.8" fill="currentColor" fillOpacity="0.7"/>
    <circle cx="26" cy="16" r="1.8" fill="currentColor" fillOpacity="0.7"/>
  </svg>
);

const AIChatBubble = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "ai",
      content: "✨ Xin chào! Tôi là BookMind AI Assistant của WebDocSach.\n\nTôi có thể giúp bạn:",
      timestamp: new Date(),
    },
    {
      id: 2,
      type: "ai",
      content: "📚 Tìm kiếm và gợi ý sách theo sở thích\n🔍 Phân tích nội dung và đánh giá sách\n💡 Gợi ý cách cải thiện trải nghiệm đọc\n📊 Thống kê và theo dõi tiến độ đọc\n🎯 Tạo kế hoạch đọc cá nhân\n\nBạn muốn tôi giúp gì?",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [readingContext, setReadingContext] = useState(null);
  const [sessionId, setSessionId] = useState(() => `ai_bulee_${Date.now()}`); // Persistent session ID
  const messagesEndRef = useRef(null);

  // AI Intent Categories - Same as Chat page
  const AI_INTENTS = {
    SEARCH: 'search',
    READ: 'read',
    BOOKMARK: 'bookmark',
    RECOMMEND: 'recommend',
    BOOK_INFO: 'book_info',
    ADMIN_STATS: 'admin_stats',
    USER_MANAGEMENT: 'user_management',
    GENERAL_CHAT: 'general_chat',
    OUT_OF_SCOPE: 'out_of_scope'
  };

  // Intent Detection - Same logic as Chat page
  const detectIntent = (message) => {
    const lowerMessage = message.toLowerCase();
    
    // 1. SEARCH Intent - Tìm kiếm sách (mở rộng patterns)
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
    if (/gợi ý|recommend|đề xuất|nên đọc|suggest|tương tự|giống/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.RECOMMEND, confidence: 0.9 };
    }
    
    // 5. BOOKMARK Intent
    if (/bookmark|đánh dấu|lưu|save|note|ghi chú|nhắc nhở/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.BOOKMARK, confidence: 0.8 };
    }
    
    // 6. OUT_OF_SCOPE Intent - Câu hỏi ngoài phạm vi (mở rộng)
    if (/thời tiết|weather|chính trị|politics|bóng đá|football|giá cổ phiếu|stock|crypto|bitcoin|y tế|medical|bệnh|sick|covid|tin tức|news|nấu ăn|cooking|du lịch|travel/i.test(lowerMessage)) {
      return { intent: AI_INTENTS.OUT_OF_SCOPE, confidence: 0.95 };
    }
    
    // Default to GENERAL_CHAT
    return { intent: AI_INTENTS.GENERAL_CHAT, confidence: 0.5 };
  };

  // Danh sách các gợi ý (context-aware)
  const getContextAwareSuggestions = () => {
    if (readingContext?.book_id) {
      return [
        "📖 Giải thích nội dung chương này",
        "💭 Tóm tắt những ý chính",
        "🔖 Tạo bookmark quan trọng",
        "➡️ Chuyển sang chương tiếp theo",
        "📊 Xem tiến độ đọc hiện tại",
        "💡 Gợi ý sách tương tự"
      ];
    }
    
    return [
      "📚 Tìm kiếm và gợi ý sách theo sở thích",
      "🔍 Phân tích nội dung và đánh giá sách",
      "💡 Gợi ý cách cải thiện trải nghiệm đọc",
      "📊 Thống kê và theo dõi tiến độ đọc",
      "🎯 Tạo kế hoạch đọc cá nhân"
    ];
  };

  const suggestions = getContextAwareSuggestions();

  // Tạo nội dung suggestions động
  const getSuggestionsContent = () => {
    const visibleSuggestions = showAllSuggestions ? suggestions : suggestions.slice(0, 2);
    let content = visibleSuggestions.join('\n');
    
    if (!showAllSuggestions) {
      content += '\n\n👀 Xem thêm...';
    }
    
    content += '\n\nBạn muốn tôi giúp gì?';
    return content;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load reading context from localStorage
  useEffect(() => {
    const loadReadingContext = () => {
      try {
        const stored = localStorage.getItem('currentReadingContext');
        if (stored) {
          setReadingContext(JSON.parse(stored));
        }
      } catch (error) {
        console.error('Error loading reading context:', error);
      }
    };

    loadReadingContext();

    // Listen for reading context updates
    const handleContextUpdate = (event) => {
      setReadingContext(event.detail);
    };

    window.addEventListener('readingContextUpdate', handleContextUpdate);
    return () => {
      window.removeEventListener('readingContextUpdate', handleContextUpdate);
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, showAllSuggestions]);

  const enhanceMessageWithContext = (message, intent) => {
    if (!readingContext?.book_id) {
      return message;
    }

    const contextInfo = `[Reading Context: Book ID ${readingContext.book_id}${readingContext.chapter_id ? `, Chapter ${readingContext.chapter_id}` : ''}, Progress: ${readingContext.reading_progress || 0}%]`;
    
    switch (intent.intent) {
      case 'search':
        return `${contextInfo} User wants to search for books: ${message}`;
      case 'book_info':
        return `${contextInfo} User asks for book information: ${message}`;
      case 'read':
        return `${contextInfo} User asks about reading activity: ${message}`;
      case 'recommend':
        return `${contextInfo} User wants book recommendations: ${message}`;
      case 'bookmark':
        return `${contextInfo} User wants to bookmark current position: ${message}`;
      default:
        return `${contextInfo} ${message}`;
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return;

    const userMessage = {
      id: messages.length + 1,
      type: "user",
      content: inputMessage.trim(),
      timestamp: new Date(),
    };

    setMessages([...messages, userMessage]);
    const currentInput = inputMessage.trim();
    setInputMessage("");
    setIsTyping(true);

    try {
      // Enhanced message with reading context (same as Chat page)
      const intent = detectIntent(currentInput);
      const enhancedMessage = enhanceMessageWithContext(currentInput, intent);
      
      console.log('🚀 AI Bulee sending message:', enhancedMessage);
      console.log('🎯 Intent detected:', intent);
      console.log('📚 Reading context:', readingContext);
      
      // Get user_id from localStorage
      const userId = localStorage.getItem('userId');
      console.log('👤 User ID:', userId);
      
      // Use the same backend API as main Chat page
      const response = await fetch('http://localhost/webdocsach/backend/api/ai/chat-enhanced.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        },
        body: JSON.stringify({
          message: enhancedMessage,
          user_id: userId,
          session_id: sessionId,
          metadata: readingContext
        })
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }

      // Lấy response text một lần duy nhất
      const responseText = await response.text();
      console.log('🔍 Raw response text:', responseText.substring(0, 200) + '...');

      // Kiểm tra xem response có phải HTML error không
      if (responseText.startsWith('<!DOCTYPE') || responseText.startsWith('<html') || responseText.includes('<br />')) {
        console.error('HTML Error response:', responseText.substring(0, 200));
        throw new Error('Server đang có lỗi. Vui lòng kiểm tra XAMPP và database connection.');
      }

      // Kiểm tra xem response có phải JSON không
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Non-JSON response:', responseText.substring(0, 200));
        throw new Error('Server trả về định dạng không đúng (không phải JSON)');
      }

      let result;
      try {
        // Try to clean any potential encoding issues
        const cleanText = responseText.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
        result = JSON.parse(cleanText);
      } catch (jsonError) {
        console.error('❌ JSON Parse Error:', jsonError);
        console.error('❌ Response text that failed:', responseText?.substring(0, 100) || 'undefined');
        
        // Fallback: Try to extract a basic response if possible
        if (responseText && responseText.includes('"response"')) {
          try {
            // Try to find a response field in the malformed JSON
            const responseMatch = responseText.match(/"response"\s*:\s*"([^"]+)"/);
            if (responseMatch) {
              result = {
                success: true,
                response: responseMatch[1].replace(/\\"/g, '"'),
                source: 'fallback_parsing'
              };
            } else {
              throw new Error('Không thể phân tích phản hồi từ server');
            }
          } catch (fallbackError) {
            throw new Error('Phản hồi từ server không đúng định dạng: ' + jsonError.message);
          }
        } else {
          throw new Error('Phản hồi từ server không đúng định dạng: ' + jsonError.message);
        }
      }
      
      // Valid response sources that should be displayed even when success=false
      const validResponseSources = [
        'no_context_available',
        'contextual_no_context', 
        'book_not_found_in_database',
        'book_not_found_final',  // Handle fallback search failures
        'recommendation_no_context',
        'greeting',
        'help',
        'gratitude',
        'capabilities',
        'routing_failed',
        'scope_restricted',  // Handle restricted topic responses
        'bot_identity',  // Handle personal questions about AI
        'smart_fallback_search_success',  // Handle successful book searches
        'smart_fallback_search_failed',  // Handle failed searches
        'encoding_error'  // Handle encoding errors gracefully
      ];
      
      // Handle both success responses and valid clarification/informational responses
      if (result.success) {
        // Extract message from the correct path: result.data.response FIRST
        const responseMessage = result.data?.response || result.data?.message || result.data?.data?.message || result.response || result.message || "Tôi không thể trả lời lúc này.";
        
        const aiResponse = {
          id: messages.length + 2,
          type: "ai",
          content: responseMessage,
          timestamp: new Date(),
        };
        
        setMessages(prev => [...prev, aiResponse]);
        console.log('✅ AI Bulee response:', responseMessage);
        
        // [FIX] Lưu conversation_id cho lần chat sau
        if (result.session_id || result.conversation_id) {
          setSessionId(result.session_id || result.conversation_id);
          console.log('💾 Updated session ID:', result.session_id || result.conversation_id);
        }
      } else {
        console.error('❌ AI API returned error:', result);
        const errorMessage = result.error?.message || result.error || result.message || 'Có lỗi xảy ra từ server AI';
        throw new Error(errorMessage);
      }
      
    } catch (error) {
      console.error('AI Bulee Error:', error);
      const errorResponse = {
        id: messages.length + 2,
        type: "ai",
        content: "Xin lỗi, có lỗi xảy ra khi kết nối với AI. Vui lòng thử lại sau.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsTyping(false);
    }
  };

  // Handle suggestion clicks with context awareness
  const handleSuggestionClick = (suggestion) => {
    let prompt = suggestion.replace(/^[📚🔍💡📊🎯📖💭🔖➡️]/g, '').trim();
    
    if (readingContext?.book_id) {
      // Enhance suggestions with reading context
      switch (suggestion) {
        case "📖 Giải thích nội dung chương này":
          prompt = `Giải thích nội dung chương ${readingContext.chapter_id || 'hiện tại'} của cuốn sách tôi đang đọc`;
          break;
        case "💭 Tóm tắt những ý chính":
          prompt = `Tóm tắt những ý chính trong phần tôi đã đọc (${readingContext.reading_progress || 0}%)`;
          break;
        case "🔖 Tạo bookmark quan trọng":
          prompt = `Tạo bookmark cho vị trí quan trọng này`;
          break;
        case "➡️ Chuyển sang chương tiếp theo":
          prompt = `Hướng dẫn chuyển sang chương tiếp theo`;
          break;
        case "📊 Xem tiến độ đọc hiện tại":
          prompt = `Xem tiến độ đọc và thống kê của tôi`;
          break;
        case "💡 Gợi ý sách tương tự":
          prompt = `Gợi ý những cuốn sách tương tự với cuốn tôi đang đọc`;
          break;
      }
    }
    
    setInputMessage(prompt);
    setShowAllSuggestions(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Chat Bubble Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`group relative w-16 h-16 rounded-full shadow-2xl transition-all duration-500 transform hover:scale-105 ${
            isOpen ? "animate-pulse" : "animate-bounce-slow"
          }`}
          style={{
            background: isOpen 
              ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 20%, #ff3838 40%, #c44569 60%, #f8b500 80%, #ff6b6b 100%)'
              : 'linear-gradient(135deg, #667eea 0%, #764ba2 12%, #9c44dc 25%, #fd79a8 37%, #fdcb6e 50%, #6c5ce7 62%, #a29bfe 75%, #fd79a8 87%, #667eea 100%)',
            boxShadow: isOpen 
              ? '0 30px 100px rgba(255, 107, 107, 0.5), 0 20px 50px rgba(238, 90, 36, 0.4), 0 10px 30px rgba(255, 56, 56, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.3)'
              : '0 35px 120px rgba(102, 126, 234, 0.5), 0 20px 60px rgba(118, 75, 162, 0.4), 0 10px 40px rgba(156, 68, 220, 0.3), 0 0 60px rgba(253, 121, 168, 0.2)'
          }}
        >
          {/* Icon */}
          {isOpen ? (
            <XMarkIcon className="w-8 h-8 text-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 transition-all duration-500" />
          ) : (
            <SparklesIcon className="w-8 h-8 text-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10" />
          )}
          
          {/* Notification dot */}
          {!isOpen && (
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style={{
              background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)'
            }}>
              <span className="text-[9px] text-white font-bold">AI</span>
            </div>
          )}
        </button>
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div 
          style={{
            position: 'fixed',
            bottom: '100px',
            right: '20px',
            width: '400px',
            height: '500px',
            backgroundColor: '#ffffff',
            border: '2px solid #667eea',
            borderRadius: '20px',
            zIndex: 9999,
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Header */}
          <div style={{
            padding: '20px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: '18px 18px 0 0',
            fontWeight: 'bold',
            fontSize: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <SparklesIcon className="w-6 h-6" />
            BookMind AI Chat
          </div>
          
          {/* Messages Area */}
          <div style={{
            flex: 1,
            padding: '20px',
            overflowY: 'auto',
            backgroundColor: '#f8f9fa'
          }}>
            {messages.map((message) => (
              <div key={message.id} style={{
                background: message.type === 'ai' ? '#e3f2fd' : '#e8f5e8',
                padding: '15px',
                borderRadius: '15px',
                marginBottom: '15px',
                whiteSpace: 'pre-line'
              }}>
                {message.id === 2 ? (
                  <div>
                    {getSuggestionsContent()}
                    {!showAllSuggestions ? (
                      <div 
                        onClick={() => setShowAllSuggestions(true)}
                        style={{
                          marginTop: '10px',
                          color: '#1976d2',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '14px'
                        }}
                      >
                        👆 Nhấp để xem thêm
                      </div>
                    ) : (
                      <div>
                        <div 
                          onClick={() => setShowAllSuggestions(false)}
                          style={{
                            marginTop: '10px',
                            color: '#1976d2',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '14px'
                          }}
                        >
                          👆 Nhấp để thu gọn
                        </div>
                        {/* Individual suggestion buttons */}
                        <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {suggestions.map((suggestion, index) => (
                            <button
                              key={index}
                              onClick={() => handleSuggestionClick(suggestion)}
                              style={{
                                padding: '10px 15px',
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '20px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500',
                                textAlign: 'left',
                                transition: 'all 0.3s ease',
                                boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                              }}
                              onMouseEnter={(e) => {
                                e.target.style.transform = 'translateY(-2px)';
                                e.target.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
                              }}
                              onMouseLeave={(e) => {
                                e.target.style.transform = 'translateY(0)';
                                e.target.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.3)';
                              }}
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  message.content
                )}
              </div>
            ))}
            {isTyping && (
              <div style={{
                background: '#e3f2fd',
                padding: '15px',
                borderRadius: '15px',
                marginBottom: '15px',
                fontStyle: 'italic',
                color: '#666'
              }}>
                🤔 AI đang suy nghĩ...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input Area */}
          <div style={{
            padding: '20px',
            borderTop: '1px solid #eee'
          }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  border: '2px solid #667eea',
                  borderRadius: '25px',
                  outline: 'none',
                  fontSize: '14px'
                }}
                placeholder="Nhắn tin với AI..."
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || isTyping}
                style={{
                  padding: '12px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  borderRadius: '50%',
                  color: 'white',
                  cursor: inputMessage.trim() && !isTyping ? 'pointer' : 'not-allowed',
                  opacity: inputMessage.trim() && !isTyping ? 1 : 0.5
                }}
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatBubble;