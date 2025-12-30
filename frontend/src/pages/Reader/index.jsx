import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  PaintBrushIcon,
  BookmarkIcon,
  BookOpenIcon,
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  SunIcon,
  MoonIcon,
  EyeIcon,
  CheckCircleIcon,
  ChatBubbleLeftIcon,
  TrashIcon,
  PencilIcon,
  DocumentTextIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import "../../components/Highlight/reader-styles.css";
import "./reader-overrides.css";
import { useBooksStore, useReadingStore, useLibraryStore, useAuthStore } from "../../store";
import { toast } from "react-hot-toast";
import useHighlights from "../../hooks/useHighlights";
import HighlightPopover from "../../components/Highlight/HighlightPopover";
import NoteModal from "../../components/Highlight/NoteModal";
import { default as HighlightRenderer } from "../../components/Highlight/HighlightRenderer";
import { updateChapterProgress } from "../../utils/chapterProgress";

const Reader = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { books, fetchBooks } = useBooksStore();
  const { user } = useAuthStore();
  const {
    bookmarks,
    addBookmark,
    removeBookmark,
    fetchBookmarks,
    updateReadingProgress,
    fetchReadingProgress,
    readingProgress,
  } = useReadingStore();

  // States
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [currentChapter, setCurrentChapter] = useState(0);
  const [isChangingChapter, setIsChangingChapter] = useState(false);
  
  // Debug wrapper cho setCurrentChapter
  const setCurrentChapterWithLog = (newChapter) => {
    console.log('🔄 setCurrentChapter called:', {
      from: currentChapter,
      to: newChapter,
      stack: new Error().stack.split('\n').slice(0, 3)
    });
    setCurrentChapter(newChapter);
  };
  const [currentPage, setCurrentPage] = useState(1); // Track current page in entire book
  const [error, setError] = useState(null);
  
  // Highlight states - using new components
  const [showHighlightPopover, setShowHighlightPopover] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [selectedTextData, setSelectedTextData] = useState(null);
  const [activeHighlight, setActiveHighlight] = useState(null);
  const [popoverPosition, setPopoverPosition] = useState(null);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [selectedColor, setSelectedColor] = useState('yellow');

  // Reading settings states
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState(''); // Only search when button clicked
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [fontSize, setFontSize] = useState(18); // px
  const [fontFamily, setFontFamily] = useState('Lora'); // Default to beautiful reading font
  const [showFontSettings, setShowFontSettings] = useState(false);
  
  // Search navigation states
  const [currentSearchIndex, setCurrentSearchIndex] = useState(0);
  const [totalSearchResults, setTotalSearchResults] = useState(0);
  const [searchResults, setSearchResults] = useState([]);
  const [completionShown, setCompletionShown] = useState(false); // Track if completion notification was shown
  const [lastNotificationTime, setLastNotificationTime] = useState(0); // Throttle notifications
  const [lastProgressSaveTime, setLastProgressSaveTime] = useState(0); // Throttle progress saves

  // ⏱️ NEW: Real-time reading tracking states
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [isActivelyReading, setIsActivelyReading] = useState(false);
  const [totalReadingTimeThisSession, setTotalReadingTimeThisSession] = useState(0);
  const [lastActivityTime, setLastActivityTime] = useState(null);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // Use highlights hook
  // Load highlights for entire book (not per chapter)
  const {
    highlights,
    loading: highlightsLoading,
    saveHighlight,
    updateHighlightColor,
    updateHighlightNote,
    deleteHighlight,
    fetchHighlights
  } = useHighlights(user?.id, parseInt(id)); // Pass userId, bookId

  // Computed states - Memoized for performance
  const isBookmarked = useMemo(() => {
    const bookId = parseInt(id);
    const result = bookmarks.some(bookmark => bookmark.book_id === bookId);
    console.log('🔍 Reader bookmark check:', {
      bookId,
      bookmarks_length: bookmarks?.length,
      isBookmarked: result,
      bookmarks_sample: bookmarks?.[0]
    });
    return result;
  }, [bookmarks, id]);

  // Cleanup effect - save progress and notify when leaving Reader
  useEffect(() => {
    return () => {
      // This cleanup runs when Reader component unmounts
      console.log('🔚 Reader component unmounting - saving final state');
      
      // Try to save one last time
      if (book?.id && user?.id) {
        try {
          const progressByPage = Math.round((currentPage / totalPages) * 100);
          const payload = {
            user_id: user.id,
            book_id: parseInt(id),
            current_page: currentPage,
            total_pages: totalPages,
            current_chapter: currentChapter + 1,
            reading_time_minutes: totalReadingTimeThisSession,
            progress_percentage: progressByPage
          };
          
          console.log('📤 Final cleanup - sending progress:', payload);
          const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
          navigator.sendBeacon('http://localhost/webdocsach/backend/api/library/update-chapter-progress.php', blob);
          
          // Skip throttle for final sync
          const { syncLibraryStatus } = useLibraryStore.getState();
          syncLibraryStatus(user.id, parseInt(id), true); // skipThrottle = true
          
          // Dispatch event so library refreshes
          window.dispatchEvent(new CustomEvent('refreshLibrary', {
            detail: { bookId: parseInt(id), userId: user?.id }
          }));
          console.log('✅ Final cleanup complete');
        } catch (error) {
          console.error('❌ Error in cleanup:', error);
        }
      }
    };
  }, []); // Empty dependency - run on unmount only

  const totalPages = useMemo(() => {
    // Use database total_pages to ensure consistency across all interfaces
    const dbTotalPages = book?.total_pages || book?.pages;
    
    console.log('📊 Reader totalPages from database:', {
      db_total_pages: dbTotalPages,
      book_title: book?.title,
      chapters_count: chapters?.length,
      using_db_value: true
    });
    
    return dbTotalPages || 1;
  }, [book, chapters]);

  // Calculate the starting page of a specific chapter based on actual word count
  const getChapterStartPage = useCallback((chapterIndex) => {
    if (!chapters || chapters.length === 0 || chapterIndex < 0) return 1;
    
    const WORDS_PER_PAGE = 400;
    let totalWordsBefore = 0;
    
    // Calculate total words in all chapters before this one
    for (let i = 0; i < chapterIndex && i < chapters.length; i++) {
      if (chapters[i] && chapters[i].content) {
        const chapterWords = chapters[i].content.trim().split(/\s+/).filter(word => word.length > 0);
        totalWordsBefore += chapterWords.length;
      }
    }
    
    // Calculate starting page based on word count
    // Example: 0 words before = page 1, 400 words before = page 2, 800 words before = page 3
    const startPage = Math.floor(totalWordsBefore / WORDS_PER_PAGE) + 1;
    
    console.log(`📖 Chapter ${chapterIndex} starts at page ${startPage} (${totalWordsBefore} words before)`);
    return startPage;
  }, [chapters]);

  // Calculate page range for current chapter
  const getCurrentChapterPageRange = useCallback(() => {
    if (!chapters || chapters.length === 0) return { start: 1, end: 1 };
    
    const WORDS_PER_PAGE = 400;
    const startPage = getChapterStartPage(currentChapter);
    
    // Get words in current chapter
    let wordsInCurrentChapter = 0;
    if (chapters[currentChapter] && chapters[currentChapter].content) {
      const words = chapters[currentChapter].content.trim().split(/\s+/).filter(word => word.length > 0);
      wordsInCurrentChapter = words.length;
    }
    
    const pagesInChapter = Math.ceil(wordsInCurrentChapter / WORDS_PER_PAGE) || 1;
    const endPage = startPage + pagesInChapter - 1;
    
    return { start: startPage, end: endPage };
  }, [chapters, currentChapter, getChapterStartPage]);

  // Validate và clamp currentPage khi totalPages thay đổi
  useEffect(() => {
    if (chapters.length > 0) {
      // Calculate actual max page from chapters content
      let actualMaxPage = 0;
      chapters.forEach((chapter) => {
        if (chapter?.content) {
          const words = chapter.content.trim().split(/\s+/).filter(word => word.length > 0);
          const pages = Math.ceil(words.length / 400) || 1;
          actualMaxPage += pages;
        } else {
          actualMaxPage += 1;
        }
      });
      
      // If currentPage exceeds actual content, clamp to actual max
      if (currentPage > actualMaxPage) {
        console.log(`🔧 Clamping currentPage from ${currentPage} to ${actualMaxPage} (actual content limit)`);
        setCurrentPage(actualMaxPage);
        return; // Early return to avoid double setting
      }
    }
    
    // Also clamp to database totalPages as fallback
    if (currentPage > totalPages) {
      console.log('🔧 Clamping currentPage from', currentPage, 'to', totalPages);
      setCurrentPage(Math.min(currentPage, totalPages));
    }
  }, [currentPage, totalPages, chapters]);

  // Debug current state với throttling để tránh spam logs
  useEffect(() => {
    const timer = setTimeout(() => {
      console.log('📊 Reader State Debug:', {
        currentPage,
        totalPages,
        currentChapter,
        chapters_length: chapters.length,
        book_title: book?.title,
        is_last_page: currentPage === totalPages,
        is_last_chapter: currentChapter === chapters.length - 1
      });
    }, 100); // Delay để tránh spam

    return () => clearTimeout(timer);
  }, [currentPage, totalPages, currentChapter, chapters.length, book?.title]);

  // Tạm thời tắt auto-correct để debug
  // useEffect(() => {
  //   if (currentPage === totalPages && 
  //       chapters.length > 0 && 
  //       currentChapter !== chapters.length - 1 &&
  //       totalPages > 1) { // Chỉ khi không phải sách 1 trang
  //     console.log('🔧 Auto-correcting currentChapter to last chapter:', chapters.length - 1);
  //     setCurrentChapter(chapters.length - 1);
  //   }
  // }, [currentPage, totalPages, chapters.length]);
  const chapterPageRange = useMemo(() => getCurrentChapterPageRange(), [getCurrentChapterPageRange]);

  // Find which chapter contains the current page - UNIFIED METHOD
  // This is the ONLY method for page-to-chapter mapping to avoid conflicts
  const getChapterFromPage = useCallback((pageNumber) => {
    if (!chapters || chapters.length === 0) return 0;
    
    console.log(`🔍 getChapterFromPage(${pageNumber}) - Starting search with ${chapters.length} chapters...`);
    const WORDS_PER_PAGE = 400;
    let currentPageCount = 1; // Pages start at 1
    
    // Iterate through each chapter
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i] && chapters[i].content) {
        const chapterWords = chapters[i].content.trim().split(/\s+/).filter(word => word.length > 0);
        const pagesInThisChapter = Math.ceil(chapterWords.length / WORDS_PER_PAGE) || 1;
        const chapterEndPage = currentPageCount + pagesInThisChapter - 1;
        
        console.log(`📖 Chapter ${i}: pages ${currentPageCount}-${chapterEndPage} (${chapterWords.length} words, ${pagesInThisChapter} pages)`);
        
        // Check if target page is within this chapter's range
        if (pageNumber >= currentPageCount && pageNumber <= chapterEndPage) {
          console.log(`✅ Page ${pageNumber} FOUND in Chapter ${i} (range: ${currentPageCount}-${chapterEndPage})`);
          return i;
        }
        
        currentPageCount += pagesInThisChapter;
      } else {
        console.log(`📖 Chapter ${i}: Empty chapter, assigned 1 page (page ${currentPageCount})`);
        if (pageNumber === currentPageCount) {
          console.log(`✅ Page ${pageNumber} FOUND in empty Chapter ${i}`);
          return i;
        }
        currentPageCount += 1;
      }
    }
    
    console.log(`❌ Page ${pageNumber} not found in any chapter, returning last chapter ${chapters.length - 1}`);
    // If we've gone past all chapters, return the last one
    return Math.max(0, chapters.length - 1);
  }, [chapters]);

  // Get content for current page - always find correct chapter for the page
  const getCurrentPageContent = useCallback(() => {
    if (!chapters || chapters.length === 0) {
      console.log('❌ No chapters available');
      return 'Không có nội dung để hiển thị.';
    }

    console.log('🔍 Debug chapters data:', {
      totalChapters: chapters.length,
      currentPage,
      chaptersWithContent: chapters.map((ch, idx) => ({
        index: idx,
        title: ch?.title,
        hasContent: !!ch?.content,
        contentLength: ch?.content?.length || 0,
        wordCount: ch?.content ? ch.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0
      }))
    });

    // Use character-based pagination to match Dashboard display exactly
    const CHARS_PER_PAGE = 2000;
    let currentPageCount = 1;
    let targetChapter = null;
    let targetPageWithinChapter = 0;
    
    console.log(`🔍 Manual chapter search for page ${currentPage}:`);
    
    // Find correct chapter manually using character count
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i]?.content) {
        const chars = chapters[i].content.length;
        const pages = Math.ceil(chars / CHARS_PER_PAGE) || 1;
        const chapterEndPage = currentPageCount + pages - 1;
        
        console.log(`📖 Chapter ${i}: pages ${currentPageCount}-${chapterEndPage} (${chars} chars, ${pages} pages)`);
        
        if (currentPage >= currentPageCount && currentPage <= chapterEndPage) {
          targetChapter = chapters[i];
          targetPageWithinChapter = currentPage - currentPageCount;
          console.log(`✅ Page ${currentPage} found in Chapter ${i}, pageWithinChapter: ${targetPageWithinChapter}`);
          break;
        }
        
        currentPageCount += pages;
      } else {
        console.log(`📖 Chapter ${i}: Empty chapter (page ${currentPageCount})`);
        if (currentPage === currentPageCount) {
          targetChapter = chapters[i];
          targetPageWithinChapter = 0;
          console.log(`✅ Page ${currentPage} found in empty Chapter ${i}`);
          break;
        }
        currentPageCount += 1;
      }
    }
    
    if (!targetChapter) {
      console.log(`❌ Page ${currentPage} not found in any chapter`);
      
      // If page is beyond available content, show last chapter content
      if (chapters.length > 0) {
        const lastChapter = chapters[chapters.length - 1];
        if (lastChapter?.content) {
          console.log(`🔧 Fallback: Showing last chapter content (${lastChapter.title})`);
          return lastChapter.content;
        }
      }
      
      return 'Đã hết nội dung sách.';
    }
    
    if (!targetChapter.content) {
      return 'Chương này chưa có nội dung.';
    }
    
    // CORRECT APPROACH: Split chapter content into pages
    // Calculate which part of the chapter to show for this specific page
    const startChar = targetPageWithinChapter * CHARS_PER_PAGE;
    const endChar = startChar + CHARS_PER_PAGE;
    const pageContent = targetChapter.content.substring(startChar, endChar);
    
    console.log(`📄 Displaying page content:`, {
      currentPage,
      chapterTitle: targetChapter.title,
      targetPageWithinChapter,
      startChar,
      endChar,
      totalChapterLength: targetChapter.content.length,
      pageContentLength: pageContent.length
    });
    
    // Return only the content for this specific page
    return pageContent || 'Trang này không có nội dung.';
  }, [chapters, currentPage]);

  const currentPageContent = getCurrentPageContent();

  // Page navigation functions  
  const goToNextPage = useCallback(() => {
    if (!chapters || chapters.length === 0) return;
    
    // Simple increment - let getCurrentPageContent handle finding the right chapter
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      console.log('📄 Next page:', newPage);
    } else {
      console.log('📄 At end of book');
    }
  }, [currentPage, totalPages]);

  const goToPreviousPage = useCallback(() => {
    if (!chapters || chapters.length === 0 || currentPage <= 1) return;
    
    // Simple decrement - let getCurrentPageContent handle finding the right chapter
    const newPage = currentPage - 1;
    setCurrentPage(newPage);
    console.log('📄 Previous page:', newPage);
  }, [currentPage, chapters]);

  // Auto-sync currentChapter with currentPage
  useEffect(() => {
    if (chapters.length > 0) {
      const correctChapter = getChapterFromPage(currentPage);
      if (correctChapter !== currentChapter) {
        console.log(`🔄 Page ${currentPage} should be in Chapter ${correctChapter + 1}, updating from Chapter ${currentChapter + 1}`);
        setCurrentChapter(correctChapter);
      }
    }
  }, [currentPage, chapters, getChapterFromPage, currentChapter]);

  // Debug effect to log page/chapter info
  useEffect(() => {
    if (chapters.length > 0) {
      console.log(`📊 Reader - Current state: Page ${currentPage}/${totalPages}, Chapter ${currentChapter + 1}/${chapters.length}`);
    }
  }, [chapters, currentPage, totalPages, currentChapter]);
  
  // book state is now managed above with useState

  // Fetch chapters
  const fetchChapters = useCallback(async () => {
    try {
      console.log('📚 Fetching chapters for book ID:', id);
      
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/books/book-chapters.php?book_id=${id}&_t=${Date.now()}`
      );
      const data = await response.json();

      console.log('📚 Chapters response:', data);

      if (data.success && data.data) {
        const bookData = data.data.book_info;
        const chapters = data.data.chapters || [];
        setBook(bookData);
        setChapters(chapters);
        
        console.log('📚 Book loaded:', bookData.title, 'Chapters:', chapters.length);
        console.log('📚 First few chapters data:', chapters.slice(0, 3).map(ch => ({
          title: ch?.title,
          contentLength: ch?.content?.length || 0,
          hasContent: !!ch?.content
        })));
        
        // Check URL parameters FIRST - they take precedence
        const chapterParam = searchParams.get('chapter');
        const pageParam = searchParams.get('page'); // ✅ NEW: Also check page parameter
        const startParam = searchParams.get('start');
        
        let shouldUseProgress = true; // Default: use saved progress
        
        // If URL specifies page directly (e.g., ?page=4&continue=true), use that
        if (pageParam) {
          shouldUseProgress = false;
          const targetPage = parseInt(pageParam);
          console.log('🔗 URL parameter page found:', pageParam, 'setting to:', targetPage);
          setCurrentPage(Math.max(1, Math.min(targetPage, (bookData.total_pages || totalPages || 1))));
          // Calculate which chapter this page belongs to
          const calculatedChapter = getChapterFromPage(targetPage);
          setCurrentChapter(calculatedChapter);
          console.log('📖 Calculated chapter from page:', calculatedChapter);
        }
        // If URL specifies chapter (e.g., ?chapter=1&start=true), use that instead of saved progress
        else if (chapterParam) {
          shouldUseProgress = false; // Don't load saved progress if URL has explicit chapter
          const targetChapter = Math.max(0, Math.min(parseInt(chapterParam) - 1, bookData.chapters.length - 1));
          console.log('🔗 URL parameter chapter found:', chapterParam, 'setting to:', targetChapter + 1);
          setCurrentChapter(targetChapter);
          setCurrentPage(1); // Always start at page 1 when specifying chapter
        }
        
        // Initialize current chapter to 0 if not set
        if (isNaN(currentChapter) && !chapterParam && !pageParam) {
          console.log('🔧 Initializing currentChapter to 0');
          setCurrentChapter(0);
        }
        
        // Load reading progress ONLY if no URL parameters override it
        if (shouldUseProgress) {
          const progressData = readingProgress && typeof readingProgress === 'object' 
            ? readingProgress[parseInt(id)]
            : null;
            
          if (progressData) {
            // If we have page progress, use it
            if (progressData.current_page) {
              console.log('📖 Setting page from progress:', progressData.current_page);
              setCurrentPage(progressData.current_page);
              // Calculate which chapter this page belongs to using the unified function
              const calculatedChapter = getChapterFromPage(progressData.current_page);
              setCurrentChapter(calculatedChapter);
              console.log('📖 Calculated chapter from page:', calculatedChapter);
            }
            // Fallback to chapter progress if no page progress
            else if (progressData.current_chapter) {
              const chapterIndex = progressData.current_chapter - 1;
              console.log('📖 Setting chapter from progress:', chapterIndex);
              setCurrentChapter(chapterIndex);
              setCurrentPage(1); // Reset to page 1 if no page progress
            }
          } else {
            console.log('📖 No progress found, starting at page 1');
            setCurrentChapter(0);
            setCurrentPage(1);
          }
        }
      } else {
        setError('Không tìm thấy sách');
      }
    } catch (error) {
      console.error('Error fetching chapters:', error);
      // Don't set loading false here, let loadData handle it
    }
  }, [id, readingProgress, currentChapter, getChapterFromPage, searchParams]);

  // Save reading progress using our new chapter-based API
  const saveProgress = useCallback(async () => {
    if (book && user?.id) {
      try {
        // Throttle: Don't save more than once per 5 seconds
        const nowTime = Date.now();
        if (nowTime - lastProgressSaveTime < 5000) {
          console.log('⏱️ Skipping progress save - throttled');
          return;
        }
        setLastProgressSaveTime(nowTime);
        
        // Calculate progress based on PAGES, not chapters
        const progressByPage = Math.round((currentPage / totalPages) * 100);
        
        // Calculate actual reading time from this session
        let actualReadingTime = totalReadingTimeThisSession;
        if (isActivelyReading && lastActivityTime) {
          const now = Date.now();
          const currentSessionTime = Math.floor((now - lastActivityTime) / 1000 / 60);
          actualReadingTime += currentSessionTime;
        }
        
        console.log('📚 Saving reading progress with REAL reading time:', {
          userId: user.id,
          bookId: parseInt(id),
          currentPage: currentPage,
          totalPages: totalPages,
          currentChapter: currentChapter + 1,
          totalChapters: chapters.length,
          progress: progressByPage,
          actualReadingTime: actualReadingTime
        });
        
        // Save chapter progress
        console.log('📚 Saving progress:', {
          chapter: currentChapter + 1,
          page: currentPage,
          totalPages: totalPages
        });
        
        // Gọi API để lưu chapter progress (lưu cả page info cùng lúc)
        const result = await updateChapterProgress(user.id, parseInt(id), currentChapter + 1, actualReadingTime, currentPage, totalPages);
        
        if (result.success) {
          
          // Update session reading time tracking
          setTotalReadingTimeThisSession(0); // Reset since we've saved
          if (isActivelyReading) {
            setLastActivityTime(Date.now()); // Reset activity time
          }
        } else {
          console.error('❌ Failed to save progress via utility:', result.message);
          // Fallback to old API if needed
          await updateReadingProgress(
            parseInt(id),
            currentPage,        // current_page instead of chapter
            totalPages,         // total_pages instead of chapters
            actualReadingTime   // Use real reading time
          );
        }
        
        console.log('✅ Reading progress saved successfully with real time:', actualReadingTime, 'minutes');
        
        // Check if book is completed - MUST be on last chapter AND last page
        const isLastChapter = currentChapter === chapters.length - 1;
        const isLastPage = currentPage >= totalPages;
        const isFullyCompleted = isLastChapter && isLastPage;
        
        console.log('🔍 Completion check:', {
          isLastChapter,
          isLastPage,
          currentChapter,
          chapters_length: chapters.length,
          currentPage,
          totalPages,
          isFullyCompleted
        });
        
        // Throttle notifications - max 1 per 5 seconds
        const now = Date.now();
        const shouldShowNotification = (now - lastNotificationTime) > 5000;
        
        if (isFullyCompleted && !completionShown && shouldShowNotification) {
          // Book completed! Show celebration toast
          toast.success('🎉 Chúc mừng! Bạn đã hoàn thành cuốn sách này!', {
            duration: 5000,
            icon: '🏆'
          });
          setCompletionShown(true); // Mark as shown to prevent duplicate notifications
          setLastNotificationTime(now); // Update throttle time
          console.log('🎉 Book completion notification shown - Last chapter AND last page reached!');
          
          // No need to manually update book status - the API handles it automatically
        }
        
        // Notify library to refresh after progress is saved
        await notifyLibraryUpdate();
      } catch (error) {
        console.error('❌ Failed to save progress:', error);
      }
    }
  }, [book, user, id, currentChapter, chapters.length, updateChapterProgress, totalReadingTimeThisSession, isActivelyReading, lastActivityTime, lastProgressSaveTime]);  // ⏱️ NEW: Real-time reading tracking functions
  const startReadingSession = useCallback(() => {
    if (!sessionStartTime) {
      const now = Date.now();
      setSessionStartTime(now);
      setLastActivityTime(now);
      setIsActivelyReading(true);
      setTotalReadingTimeThisSession(0);
      
      console.log('📚 Reading session started at:', new Date(now).toLocaleTimeString());
    }
  }, [sessionStartTime]);

  const pauseReading = useCallback(() => {
    if (isActivelyReading && lastActivityTime) {
      const now = Date.now();
      const sessionTime = Math.floor((now - lastActivityTime) / 1000 / 60); // minutes
      
      if (sessionTime > 0) {
        setTotalReadingTimeThisSession(prev => prev + sessionTime);
        console.log(`⏸️ Reading paused. Session time: ${sessionTime} minutes, Total: ${totalReadingTimeThisSession + sessionTime} minutes`);
      }
      
      setIsActivelyReading(false);
    }
  }, [isActivelyReading, lastActivityTime, totalReadingTimeThisSession]);

  const resumeReading = useCallback(() => {
    if (!isActivelyReading) {
      setLastActivityTime(Date.now());
      setIsActivelyReading(true);
      console.log('▶️ Reading resumed');
    }
  }, [isActivelyReading]);

  const updateActivity = useCallback(() => {
    const now = Date.now();
    setLastActivityTime(now);
    
    if (!isActivelyReading) {
      resumeReading();
    }
  }, [isActivelyReading, resumeReading]);

  const endReadingSession = useCallback(async () => {
    if (sessionStartTime) {
      // Final calculation of reading time
      let finalReadingTime = totalReadingTimeThisSession;
      
      if (isActivelyReading && lastActivityTime) {
        const now = Date.now();
        const lastSessionTime = Math.floor((now - lastActivityTime) / 1000 / 60);
        finalReadingTime += lastSessionTime;
      }
      
      console.log(`📚 Reading session ended. Total time: ${finalReadingTime} minutes`);
      
      // Reset session states
      setSessionStartTime(null);
      setIsActivelyReading(false);
      setTotalReadingTimeThisSession(0);
      setLastActivityTime(null);
      
      return finalReadingTime;
    }
    return 0;
  }, [sessionStartTime, isActivelyReading, lastActivityTime, totalReadingTimeThisSession]);

  // Function to notify library about updates
  const notifyLibraryUpdate = async () => {
    console.log(' Notifying library about progress update');
    
    // Auto sync library status (without throttle - final updates should go through)
    if (user?.id) {
      const { syncLibraryStatus } = useLibraryStore.getState();
      await syncLibraryStatus(user.id, parseInt(id), true); // skipThrottle = true for immediate updates
      console.log('✅ Library status synced for user:', user.id);
    }
    
    // Send message to any open library tabs
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: 'LIBRARY_UPDATE' }, window.location.origin);
      console.log('📤 Message sent to opener window');
    } else {
      console.log('⚠️ No opener window found or window is closed');
    }
    
    // Broadcast to all windows
    window.postMessage({ type: 'LIBRARY_UPDATE' }, window.location.origin);
    
    // Also dispatch custom event for same-window communication (match Profile listener)
    window.dispatchEvent(new CustomEvent('refreshLibrary', {
      detail: { bookId: parseInt(id), userId: user?.id }
    }));
    
    console.log('📡 All notification methods sent');
  };

  // Function to update book status to completed
  const updateBookStatusToCompleted = async (bookId) => {
    try {
      if (!user?.id) {
        console.error('❌ No user available for status update');
        return;
      }
      
      const response = await fetch('http://localhost/webdocsach/backend/api/library/update-book-status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          book_id: bookId,
          status: 'completed'
        })
      });
      
      const result = await response.json();
      if (result.success) {
        console.log('✅ Book status updated to completed');
        
        // Auto sync library status
        const { syncLibraryStatus } = useLibraryStore.getState();
        await syncLibraryStatus(user.id, bookId);
        
        // Notify library to refresh
        await notifyLibraryUpdate();
      } else {
        console.error('❌ Failed to update book status:', result.message);
      }
    } catch (error) {
      console.error('❌ Error updating book status:', error);
    }
  };

  // Debug highlights changes
  useEffect(() => {
    console.log('📝 Highlights updated, count:', highlights.length);
    highlights.forEach((h, i) => {
      console.log(`📝 Highlight ${i + 1}:`, {
        id: h.id,
        hasNote: !!h.note,
        noteText: h.note?.substring(0, 30),
        chapterId: h.chapter_id
      });
    });
  }, [highlights]);

  // Debug font and search changes
  useEffect(() => {
    console.log('🎨 Font settings changed:', { fontFamily, fontSize });
  }, [fontFamily, fontSize]);

  useEffect(() => {
    console.log('🔍 Search query changed:', searchQuery);
  }, [searchQuery]);

  // Initialize with clean slate - no old highlights with encoding issues
  useEffect(() => {
    console.log('🚀 INSTANT Reader load for book ID:', id);
    console.log('🎨 === HIGHLIGHT SYSTEM READY ===');
    console.log('🎨 Instructions:');
    console.log('   1. Bôi đen text bất kỳ');
    console.log('   2. Bấm nút paint brush 🎨');
    console.log('   3. Chọn màu highlight');
    console.log('   4. Click vào highlight để xem/xóa');
    console.log('🎨 ============================');
    
    // Get book from store immediately (instant)
    const bookFromStore = books.find(b => b.id === parseInt(id));
    
    if (bookFromStore) {
      console.log('⚡ Book found in store, loading:', bookFromStore.title);
      setBook(bookFromStore);
      // Chapters sẽ được load từ API, không dùng mock data
    }
    // Book và chapters sẽ được load từ API, không dùng placeholder
    
    // Load all data in parallel background (no await = no delay)
    fetchBooks();
    fetchBookmarks(user?.id); 
    fetchReadingProgress();
    fetchChapters();
    fetchHighlights(); // Add this to load highlights when page loads
    
    // ⏱️ Start reading session tracking
    startReadingSession();
    
  }, [id, startReadingSession, searchParams]); // Re-run when URL parameters change

  // ⏱️ NEW: Activity tracking effects
  useEffect(() => {
    const handleUserActivity = () => {
      updateActivity();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseReading();
      } else {
        resumeReading();
      }
    };

    const handleBeforeUnload = async () => {
      const readingTime = await endReadingSession();
      // Save final progress with accumulated reading time
      if (readingTime > 0) {
        await saveProgress();
      }
    };

    // Add activity listeners
    const events = ['mousedown', 'mousemove', 'scroll', 'keypress', 'click', 'touchstart'];
    events.forEach(event => {
      document.addEventListener(event, handleUserActivity, { passive: true });
    });

    // Add visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Add beforeunload listener
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      // Cleanup listeners
      events.forEach(event => {
        document.removeEventListener(event, handleUserActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [updateActivity, pauseReading, resumeReading, endReadingSession, saveProgress]);

  // ⏱️ Auto-pause reading after 2 minutes of inactivity
  useEffect(() => {
    if (isActivelyReading && lastActivityTime) {
      const checkInactivity = setInterval(() => {
        const now = Date.now();
        const inactiveTime = now - lastActivityTime;
        
        // If inactive for more than 2 minutes, pause reading
        if (inactiveTime > 2 * 60 * 1000) { // 2 minutes
          pauseReading();
          console.log('⏸️ Auto-paused reading due to inactivity');
        }
      }, 30000); // Check every 30 seconds

      return () => clearInterval(checkInactivity);
    }
  }, [isActivelyReading, lastActivityTime, pauseReading]);

  // Handle back navigation based on referrer
  const handleGoBack = () => {
    const fromParam = searchParams.get('from');
    
    if (fromParam === 'profile') {
      // Quay về trang Profile > Thư viện
      navigate('/profile#library');
    } else {
      // Fallback: quay về trang trước trong history
      navigate(-1);
    }
  };

  // Handle URL parameters (chapter, continue from library)
  useEffect(() => {
    const pageParam = searchParams.get('page'); // Direct page number from profile
    const chapterParam = searchParams.get('chapter'); // New chapter-based parameter
    const continueParam = searchParams.get('continue');
    const startParam = searchParams.get('start');
    
    console.log('🔄 Reader URL Params:', {
      page: pageParam,
      chapter: chapterParam, 
      continue: continueParam,
      start: startParam,
      chaptersLength: chapters.length
    });
    
    // If page parameter is provided, go directly to that page
    if (pageParam && chapters.length > 0) {
      const targetPage = parseInt(pageParam);
      console.log('📄 Setting currentPage from URL:', targetPage);
      setCurrentPage(Math.max(1, Math.min(targetPage, totalPages)));
      
      if (continueParam === 'true') {
        toast.success(`Tiếp tục đọc từ trang ${targetPage}`, { 
          duration: 3000,
          icon: '📖'
        });
      }
      return; // Don't process chapter parameter if page is set
    }
    
    // Otherwise, use chapter parameter
    if (chapterParam && chapters.length > 0) {
      const targetChapter = parseInt(chapterParam) - 1; // Convert to 0-based index
      console.log('📖 Chapter navigation: param =', chapterParam, ', targetChapter =', targetChapter);
      
      const validChapter = Math.max(0, Math.min(targetChapter, chapters.length - 1));
      console.log(`📖 Final navigation: jumping to chapter ${validChapter + 1}`);
      setCurrentChapter(validChapter);
      
      if (continueParam === 'true') {
        toast.success(`Tiếp tục đọc từ chương ${validChapter + 1}`, { 
          duration: 3000,
          icon: '📖'
        });
      } else if (startParam === 'true') {
        toast.success(`Bắt đầu đọc sách mới!`, { 
          duration: 3000,
          icon: '🚀'
        });
      }
    }
  }, [searchParams, chapters.length, totalPages]);

  // Save progress when chapter changes
  useEffect(() => {
    if (book?.id && chapters.length > 0) {
      // Save immediately when chapter or page changes
      saveProgress();
    }
  }, [currentChapter, currentPage, saveProgress])

  // Also save progress on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      console.log('🔚 BEFOREUNLOAD TRIGGERED - Saving final progress');
      if (book?.id && chapters.length > 0 && user?.id) {
        // Save progress synchronously when user leaves the page
        // Use sendBeacon for reliable delivery on unload
        try {
          const progressByPage = Math.round((currentPage / totalPages) * 100);
          const payload = {
            user_id: user.id,
            book_id: parseInt(id),
            current_page: currentPage,
            total_pages: totalPages,
            current_chapter: currentChapter + 1,
            reading_time_minutes: totalReadingTimeThisSession,
            progress_percentage: progressByPage
          };
          
          console.log('📤 Sending final progress via sendBeacon:', payload);
          
          // Use blob for sendBeacon
          const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
          const result = navigator.sendBeacon('http://localhost/webdocsach/backend/api/library/update-chapter-progress.php', blob);
          console.log('📤 sendBeacon result:', result);
          
          // Also notify library
          console.log('📡 Dispatching refreshLibrary event');
          window.dispatchEvent(new CustomEvent('refreshLibrary', {
            detail: { bookId: parseInt(id), userId: user?.id }
          }));
        } catch (error) {
          console.error('❌ Error sending final progress:', error);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [book, chapters.length, saveProgress, currentPage, totalPages, currentChapter, user?.id, id, totalReadingTimeThisSession]);

  // Reset search when chapter changes
  useEffect(() => {
    setSearchResults([]);
    setTotalSearchResults(0);
    setCurrentSearchIndex(0);
    setActiveSearchQuery(''); // Clear active search when changing chapters
  }, [currentChapter]);

  // Reset completion notification when book changes
  useEffect(() => {
    setCompletionShown(false);
  }, [id]);

  // Handle click outside to close color palette
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showColorPalette && !event.target.closest('.color-palette-container')) {
        setShowColorPalette(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showColorPalette]);

  // Handle bookmark - Add/Remove book from Favorites (Yêu thích)
  const handleBookmark = async () => {
    try {
      const bookId = parseInt(id);
      console.log('🔘 Bookmark button clicked:', {
        bookId,
        isBookmarked,
        user_id: user?.id,
        action: isBookmarked ? 'remove' : 'add'
      });
      
      if (isBookmarked) {
        console.log('🗑️ Removing bookmark...');
        await removeBookmark(bookId, user?.id);
        toast.success('❤️ Đã xóa khỏi Yêu thích');
      } else {
        console.log('➕ Adding bookmark...');
        await addBookmark(bookId, user?.id);
        toast.success('❤️ Đã thêm vào Yêu thích');
      }
      
      console.log('✅ Bookmark action completed');
    } catch (error) {
      console.error('❌ Bookmark error:', error);
      toast.error('❌ Lỗi khi cập nhật bookmark');
    }
  };

  // Handle note creation for new highlights
  const handleCreateHighlightWithNote = useCallback(async (highlightData) => {
    console.log('🚀 handleCreateHighlightWithNote called with:', highlightData);
    
    // Check if user is logged in
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để lưu highlight và ghi chú');
      setShowNoteModal(false);
      setSelectedTextData(null);
      setActiveHighlight(null);
      window.getSelection().removeAllRanges();
      return;
    }
    
    console.log('🚀 Current selectedTextData:', selectedTextData);
    console.log('🚀 Current activeHighlight:', activeHighlight);
    
    // Use text from highlightData first, then selectedTextData, then activeHighlight
    let textToSave = highlightData.text || selectedTextData?.text || activeHighlight?.text;
    
    if (!textToSave) {
      console.error('❌ No text available from any source');
      toast.error('❌ Không có text để lưu');
      return;
    }

    const currentChapterData = chapters[currentChapter];
    const chapterContent = currentChapterData?.content || '';
    
    console.log('🚀 Chapter content length:', chapterContent.length);
    console.log('🚀 Looking for text:', textToSave);
    
    // Find the position of selected text in chapter content
    const selectedText = textToSave.trim();
    let startPos = chapterContent.indexOf(selectedText);
    
    // If exact match not found, try to find a partial match or use fallback position
    if (startPos === -1) {
      console.warn('⚠️ Exact text not found, trying fallback approaches');
      
      // Try to find the text with normalized whitespace
      const normalizedText = selectedText.replace(/\s+/g, ' ');
      const normalizedContent = chapterContent.replace(/\s+/g, ' ');
      startPos = normalizedContent.indexOf(normalizedText);
      
      if (startPos === -1) {
        console.warn('⚠️ Normalized text not found, using position from range if available');
        
        // Use position from range if available
        if (selectedTextData?.range) {
          try {
            const range = selectedTextData.range;
            const container = range.startContainer;
            const textContent = container.textContent || container.innerText || '';
            const rangeStart = range.startOffset;
            
            console.log('🔧 Using range-based position:', rangeStart);
            startPos = Math.max(0, rangeStart);
          } catch (e) {
            console.error('Error using range position:', e);
            startPos = 0;
          }
        } else {
          console.warn('⚠️ No range data, using fallback position 0');
          startPos = 0;
        }
      }
    }
    
    const endPos = startPos + selectedText.length;
    
    console.log('🚀 Position calculated:', { startPos, endPos });
    
    const highlightPayload = {
      text: selectedText,
      color: highlightData.color,
      note: highlightData.note,
      startPosition: startPos,
      endPosition: endPos,
      chapterTitle: currentChapterData?.title,
      pageNumber: currentChapter + 1,
      chapterId: currentChapter + 1
    };
    
    console.log('🚀 Calling saveHighlight with payload:', highlightPayload);
    
    try {
      const newHighlight = await saveHighlight(highlightPayload);

      if (newHighlight) {
        console.log('✅ Highlight with note created successfully');
        await fetchHighlights();
        
        // Clear selection and close modals
        setShowNoteModal(false);
        setSelectedTextData(null);
        setActiveHighlight(null);
        window.getSelection().removeAllRanges();
        
        toast.success('🎨 Đã tạo highlight và ghi chú!', {
          duration: 2000,
        });
      } else {
        toast.error('❌ Lỗi khi tạo highlight');
      }
    } catch (error) {
      console.error('❌ Error creating highlight with note:', error);
      toast.error('❌ Lỗi khi tạo highlight và ghi chú');
    }
  }, [selectedTextData, activeHighlight, chapters, currentChapter, saveHighlight, fetchHighlights, user]);

  // Handle text selection - will be set up in useEffect below

  const handleTextSelect = useCallback((selectionInfo) => {
    console.log('🎯🎯🎯 === HANDLETEXTSELECT CALLED === 🎯🎯🎯');
    console.log('🎯 Selection info:', {
      textPreview: selectionInfo.text?.substring(0, 50) + '...',
      textLength: selectionInfo.text?.length,
      positionX: selectionInfo.position?.x,
      positionY: selectionInfo.position?.y
    });
    
    if (!selectionInfo.text?.trim() || selectionInfo.text.length < 3) {
      console.log('🎯 ❌ Invalid selection - too short');
      return;
    }
    
    console.log('🎯 ✅ Valid selection received - storing and showing color palette');
    
    // Store independent paragraph selection
    setSelectedTextData(selectionInfo);
    setPopoverPosition(selectionInfo.position);
    
    // SHOW color palette immediately for new selection - this shows highlight options
    console.log('🎯 Setting showColorPalette=true');
    setShowColorPalette(true);
    setShowHighlightPopover(false); // Close the old popover style
    
    console.log('🎯 States set. Color palette should appear now.');
    
    // Clear other states
    setActiveHighlight(null);
    
  }, []);

  // ✅ CONFLICT RESOLVED: Removed global event listener to prevent race condition
  // Text selection is now handled ONLY by HighlightRenderer's onMouseUpCapture
  // This eliminates event listener conflicts and ensures clean selection behavior

  // Create highlight with selected color
  const createHighlightWithColor = useCallback(async (color) => {
    console.log('🎨 === CREATE HIGHLIGHT ===');
    
    // Check if user is logged in
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để lưu highlight');
      setSelectedTextData(null);
      setPopoverPosition(null);
      setShowColorPalette(false);
      setShowHighlightPopover(false);
      window.getSelection().removeAllRanges();
      return;
    }
    
    console.log('🎨 DEBUG STATE:', {
      currentPage,
      currentChapter,
      totalPages,
      selectedText: selectedTextData?.text?.substring(0, 50)
    });
    
    if (!selectedTextData) {
      toast.error('⚠️ Vui lòng bôi đen text!');
      return;
    }

    try {
      const selectedText = selectedTextData.text.trim();
      
      // Use position from HighlightRenderer (calculated from Range)
      // This is more accurate than trying to recalculate here
      const startPosition = selectedTextData.startPosition || 0;
      const endPosition = selectedTextData.endPosition || selectedText.length;

      console.log('🎨 Saving with positions from DOM:', {
        start: startPosition,
        end: endPosition,
        textLength: selectedText.length
      });
      
      const highlightData = {
        text: selectedText,
        color: color,
        note: '',
        startPosition,
        endPosition,
        chapterTitle: chapters[currentChapter]?.title,
        pageNumber: currentPage,
        chapterId: currentChapter + 1
      };
      
      console.log('🎨 HIGHLIGHT DATA CREATED WITH PAGE:', highlightData.pageNumber, 'currentPage value:', currentPage);
      
      const newHighlight = await saveHighlight(highlightData);
      
      if (newHighlight) {
        await fetchHighlights();
        
        console.log('🎨 ✅ HIGHLIGHT SAVED! Now clearing ALL states...');
        // Clear states COMPLETELY
        console.log('🎨 Setting selectedTextData=null');
        setSelectedTextData(null);
        console.log('🎨 Setting popoverPosition=null');
        setPopoverPosition(null);
        console.log('🎨 Setting showColorPalette=false');
        setShowColorPalette(false);
        console.log('🎨 Setting showHighlightPopover=false');
        setShowHighlightPopover(false);
        console.log('🎨 Setting activeHighlight=null');
        setActiveHighlight(null);
        console.log('🎨 Removing all text selection ranges');
        window.getSelection().removeAllRanges();
        console.log('🎨 ✅ All states cleared. Ready for next selection!');
        
        // Force a double clear with tiny delay
        setTimeout(() => {
          console.log('🎨 Running delayed double-clear...');
          setSelectedTextData(null);
          window.getSelection().removeAllRanges();
          console.log('🎨 Double clear complete.');
        }, 0);
        
        toast.success(`✅ Lưu highlight thành công!`);
      }
      
    } catch (error) {
      console.error('❌ Error:', error);
      toast.error('❌ Lỗi: ' + error.message);
    }
  }, [selectedTextData, chapters, currentChapter, currentPage, saveHighlight, fetchHighlights, user]);

  // Handle highlight creation - SIMPLE LOGIC
  const handleCreateHighlight = useCallback(async (highlightData) => {
    console.log('=== handleCreateHighlight called ===');
    console.log('highlightData:', highlightData);
    console.log('selectedTextData:', selectedTextData);
    
    if (!selectedTextData) {
      toast.error('Vui lòng chọn text!');
      return;
    }

    try {
      // Extract color and note from highlightData
      const color = highlightData?.color || 'yellow';
      const note = highlightData?.note || '';
      const selectedText = selectedTextData.text;
      const startOffset = selectedTextData.startOffset || 0;
      const endOffset = selectedTextData.endOffset || selectedText.length;

      // Color map
      const colorMap = {
        'yellow': '#FFFF00',
        'blue': '#0000FF',
        'green': '#00FF00',
        'pink': '#FFC0CB',
        'purple': '#800080',
        'orange': '#FFA500'
      };
      const colorHex = colorMap[color] || colorMap.yellow;

      console.log('📝 Highlight data:', {
        text: selectedText.substring(0, 50),
        color,
        colorHex,
        note,
        startOffset,
        endOffset,
        userId: user?.id,
        bookId: parseInt(id)
      });

      // Call API directly
      console.log('🚀 ABOUT TO SAVE HIGHLIGHT - currentPage VALUE:', currentPage, 'type:', typeof currentPage);
      const requestBody = {
        user_id: parseInt(user?.id),
        book_id: parseInt(id),
        selected_text: selectedText,
        highlight_color: colorHex,
        position_start: startOffset,
        position_end: endOffset,
        note_content: note,
        page_number: currentPage
      };
      console.log('🚀 REQUEST BODY ABOUT TO SEND:', requestBody);
      
      const response = await fetch('http://localhost/webdocsach/backend/api/highlights/save.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        body: JSON.stringify(requestBody)
      });

      const result = await response.json();
      console.log('📝 API response:', result);

      if (result?.success) {
        console.log('✅ Highlight tạo thành công!');
        toast.success('✅ Tạo highlight thành công!');
        
        // Refresh highlights
        await fetchHighlights();
        
        // Clear states COMPLETELY
        setShowHighlightPopover(false);
        setSelectedTextData(null);
        setPopoverPosition(null);
        setShowColorPalette(false);
        setActiveHighlight(null);
        window.getSelection().removeAllRanges();
        
        // Force a double clear with tiny delay to ensure React state updates
        setTimeout(() => {
          setSelectedTextData(null);
          window.getSelection().removeAllRanges();
        }, 0);
      } else {
        throw new Error(result?.error || 'Tạo highlight thất bại');
      }
    } catch (error) {
      console.error('❌ Error:', error);
      toast.error('❌ Lỗi: ' + error.message);
    }
  }, [selectedTextData, user?.id, id, currentChapter, currentPage, fetchHighlights]);

  // Handle highlight click
  const handleHighlightClick = useCallback((highlight) => {
    setActiveHighlight(highlight);
    setShowNoteModal(true);
  }, []);

  // Search Navigation Functions
  // Helper function to normalize Vietnamese text for better search
  const normalizeVietnamese = (str) => {
    return str
      .normalize('NFD') // Decompose accented characters
      .replace(/[\u0300-\u036f]/g, '') // Remove accent marks
      .toLowerCase()
      .trim();
  };

  const performSearch = useCallback(() => {
    console.log('🔍 Performing search for:', searchQuery);
    
    if (!searchQuery || searchQuery.trim().length < 1) {
      setSearchResults([]);
      setTotalSearchResults(0);
      setCurrentSearchIndex(0);
      setActiveSearchQuery(''); // Clear active search when no query
      return;
    }

    const pageContent = currentPageContent || '';
    const chapterTitle = chapters[currentChapter]?.title || '';
    
    // Combine title and content for search (search only in current page)
    const fullText = chapterTitle + ' ' + pageContent;
    
    // Strip HTML for search
    const tmp = document.createElement('DIV');
    tmp.innerHTML = fullText;
    const cleanContent = tmp.textContent || tmp.innerText || '';
    
    const query = searchQuery.trim();
    console.log('🔍 === SEARCH DEBUG ===');
    console.log('🔍 Search query:', `"${query}"`);
    console.log('🔍 Query length:', query.length);
    console.log('🔍 Chapter title:', chapterTitle);
    console.log('🔍 Page content length:', pageContent?.length);
    console.log('🔍 Full text length:', fullText.length);
    console.log('🔍 Clean content length:', cleanContent.length);
    console.log('🔍 First 300 chars of clean content:', `"${cleanContent.substring(0, 300)}"`);
    console.log('🔍 Query in clean content (case-insensitive)?:', cleanContent.toLowerCase().includes(query.toLowerCase()));
    console.log('🔍 Query in clean content (exact case)?:', cleanContent.includes(query));
    
    // Test regex matching
    const testRegex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const testMatches = cleanContent.match(testRegex);
    console.log('🔍 Regex test matches:', testMatches?.length || 0, testMatches);
    
    // 🛠️ FIXED: Enhanced case-insensitive search with Vietnamese support
    const matches = [];
    
    // Method 1: Standard case-insensitive regex search
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escapedQuery, 'gi'); // Case-insensitive global
    
    let match;
    while ((match = regex.exec(cleanContent)) !== null) {
      matches.push({
        index: match.index,
        text: match[0],
        length: match[0].length
      });
      
      // Prevent infinite loop on zero-length matches
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }
    }
    
    console.log('🔍 Standard regex matches:', matches.length);
    
    // Method 2: If no matches, try enhanced fallback searches
    if (matches.length === 0) {
      console.log('🔍 No standard matches, trying enhanced search methods');
      
      // Fallback 1: Simple case-insensitive string search
      const lowerContent = cleanContent.toLowerCase();
      const lowerQuery = query.toLowerCase();
      let startIndex = 0;
      
      while ((startIndex = lowerContent.indexOf(lowerQuery, startIndex)) !== -1) {
        matches.push({
          index: startIndex,
          text: cleanContent.substring(startIndex, startIndex + query.length),
          length: query.length
        });
        startIndex += query.length;
      }
      
      console.log('🔍 Case-insensitive string matches:', matches.length);
      
      // Fallback 2: Normalized Vietnamese search (only if still no matches)
      if (matches.length === 0) {
        console.log('🔍 Trying Vietnamese normalized search');
        const normalizedQuery = normalizeVietnamese(query);
        const words = cleanContent.split(/\s+/);
        
        words.forEach((word, wordIndex) => {
          if (normalizeVietnamese(word.toLowerCase()).includes(normalizedQuery.toLowerCase())) {
            const wordStart = cleanContent.indexOf(word, wordIndex > 0 ? cleanContent.indexOf(words[wordIndex - 1]) + words[wordIndex - 1].length : 0);
            if (wordStart !== -1) {
              matches.push({
                index: wordStart,
                text: word,
                length: word.length
              });
            }
          }
        });
        
        console.log('🔍 Vietnamese normalized matches:', matches.length);
      }
    }
    
    console.log('🔍 Found', matches.length, 'search results');
    console.log('🔍 Matches:', matches);
    
    setSearchResults(matches);
    setTotalSearchResults(matches.length);
    
    if (matches.length > 0) {
      setCurrentSearchIndex(0);
      scrollToSearchResult(0, matches);
      console.log('🔍 Search successful, scrolling to first result');
    } else {
      setCurrentSearchIndex(0);
      console.log('🔍 No results found');
      toast.error(`Không tìm thấy từ "${query}" trong chương này`, {
        duration: 3000,
        icon: '🔍'
      });
    }
  }, [searchQuery, chapters, currentChapter]);

  const scrollToSearchResult = useCallback((index, results = searchResults) => {
    if (!results || results.length === 0 || index < 0 || index >= results.length) {
      return;
    }

    const result = results[index];
    console.log('📍 Scrolling to search result', index + 1, 'of', results.length);

    // Find all search highlight elements
    setTimeout(() => {
      const searchHighlights = document.querySelectorAll('.search-highlight');
      console.log('🎯 Found', searchHighlights.length, 'search highlights');
      
      // Remove active class from all highlights and reset animation
      searchHighlights.forEach((highlight, i) => {
        highlight.classList.remove('active-result');
        highlight.style.animation = 'searchPulseGlow 2s infinite';
        highlight.style.cursor = 'crosshair';
      });
      
      if (searchHighlights && searchHighlights[index]) {
        const targetHighlight = searchHighlights[index];
        
        // Add active class and enhanced styling to current result
        targetHighlight.classList.add('active-result');
        targetHighlight.style.animation = 'searchFlash 1s ease-in-out';
        targetHighlight.style.cursor = 'pointer';
        targetHighlight.style.transform = 'scale(1.2)';
        targetHighlight.style.backgroundColor = '#ff0000';
        targetHighlight.style.boxShadow = '0 0 30px rgba(255, 0, 0, 1), inset 0 0 20px rgba(255, 255, 255, 0.7)';
        
        // Smooth scroll to the element
        targetHighlight.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
        
        // Reset to pulsing after flash
        setTimeout(() => {
          targetHighlight.style.animation = 'searchPulseGlow 2s infinite';
          targetHighlight.style.backgroundColor = '#ff6b35';
        }, 1000);
        
        // Add a temporary pulse animation to highlight the current result
        searchHighlights[index].style.animation = 'searchPulse 1s ease-in-out 2';
        
        toast.success(`Kết quả ${index + 1}/${results.length}`, {
          duration: 2000,
          icon: '🎯'
        });
      }
    }, 100);
  }, [searchResults]);

  const goToNextSearchResult = useCallback(() => {
    if (searchResults.length === 0) return;
    
    const nextIndex = (currentSearchIndex + 1) % searchResults.length;
    setCurrentSearchIndex(nextIndex);
    scrollToSearchResult(nextIndex);
  }, [currentSearchIndex, searchResults, scrollToSearchResult]);

  const goToPreviousSearchResult = useCallback(() => {
    if (searchResults.length === 0) return;
    
    const prevIndex = currentSearchIndex === 0 ? searchResults.length - 1 : currentSearchIndex - 1;
    setCurrentSearchIndex(prevIndex);
    scrollToSearchResult(prevIndex);
  }, [currentSearchIndex, searchResults, scrollToSearchResult]);

  // Handle search icon click
  const handleSearchIconClick = useCallback(() => {
    console.log('🔍 Search icon clicked, query:', searchQuery);
    console.log('🔍 Current chapter:', currentChapter);
    console.log('🔍 Chapter data:', chapters[currentChapter]);
    
    if (searchQuery && searchQuery.trim().length >= 1) {
      console.log('🔍 Setting active search query:', searchQuery);
      setActiveSearchQuery(searchQuery); // This will trigger search and highlighting
      performSearch();
    } else {
      toast.warning('Vui lòng nhập từ khóa để tìm kiếm', {
        duration: 2500,
        icon: '⚠️'
      });
    }
  }, [searchQuery, performSearch, currentChapter, chapters]);

  // Handle highlight update
  const handleUpdateHighlight = useCallback(async (updatedHighlight) => {
    try {
      if (!updatedHighlight?.id) {
        toast.error('❌ Highlight ID không hợp lệ', {
          duration: 2000,
          position: 'top-right'
        });
        return;
      }

      // Map color name to hex if needed
      const colorMap = {
        'yellow': '#FFFF00',
        'blue': '#0000FF',
        'green': '#00FF00',
        'pink': '#FFC0CB',
        'purple': '#800080',
        'orange': '#FFA500'
      };
      
      const colorName = updatedHighlight.color || 'yellow';
      const colorHex = colorMap[colorName] || colorMap.yellow;
      const noteContent = updatedHighlight.note !== undefined ? updatedHighlight.note.trim() : '';
      
      console.log('📝 Updating highlight:', { 
        id: updatedHighlight.id, 
        color: colorHex, 
        note: noteContent 
      });
      
      let updateError = null;
      
      // Update color if changed
      if (updatedHighlight.color) {
        try {
          await updateHighlightColor(updatedHighlight.id, colorHex);
        } catch (err) {
          console.error('Error updating color:', err);
          updateError = err;
        }
      }
      
      // Update note (always, even if empty)
      try {
        await updateHighlightNote(updatedHighlight.id, noteContent);
      } catch (err) {
        console.error('Error updating note:', err);
        updateError = err;
      }
      
      // Refresh highlights to ensure UI updates with new data
      await fetchHighlights();
      
      if (updateError) {
        toast.error('⚠️ Cập nhật highlight có lỗi, vui lòng thử lại', {
          duration: 2000,
          position: 'top-right'
        });
      } else {
        toast.success('✅ Cập nhật highlight thành công!', {
          duration: 2000,
          position: 'top-right'
        });
      }
      
      setShowNoteModal(false);
      setActiveHighlight(null);
    } catch (error) {
      console.error('Error updating highlight:', error);
      toast.error('❌ Có lỗi xảy ra khi cập nhật', {
        duration: 2000,
        position: 'top-right'
      });
    }
  }, [updateHighlightColor, updateHighlightNote, fetchHighlights, user]);

  // Handle delete only note (keep highlight)
  const handleDeleteNote = useCallback(async (highlightId) => {
    console.log('📝 Reader: Attempting to delete note for highlight ID:', highlightId);
    
    // Check if user is logged in
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để xóa ghi chú');
      return;
    }
    
    // Confirm before deleting note
    const confirmDelete = window.confirm('Bạn có chắc chắn muốn xóa ghi chú này không? (Highlight text sẽ được giữ lại)');
    if (!confirmDelete) {
      console.log('📝 User cancelled note deletion');
      return;
    }
    
    try {
      // Update note to empty string
      const success = await updateHighlightNote(highlightId, '');
      if (success) {
        await fetchHighlights();
        toast.success('✅ Đã xóa ghi chú');
      }
    } catch (error) {
      console.error('❌ Error deleting note:', error);
      toast.error('❌ Lỗi khi xóa ghi chú');
    }
  }, [updateHighlightNote, fetchHighlights, user]);

  // Handle highlight deletion
  const handleDeleteHighlight = useCallback(async (highlightId) => {
    console.log('📝 Reader: Attempting to delete highlight ID:', highlightId);
    
    // Check if user is logged in
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để xóa highlight');
      return;
    }
    
    // Confirm before deleting
    const confirmDelete = window.confirm('Bạn có chắc chắn muốn xóa toàn bộ highlight này không? (Cả text highlight và ghi chú)');
    if (!confirmDelete) {
      console.log('📝 User cancelled deletion');
      return;
    }
    
    const success = await deleteHighlight(highlightId);
    console.log('📝 Reader: Delete result:', success);
    if (success) {
      setShowNoteModal(false);
      setActiveHighlight(null);
    }
  }, [deleteHighlight, user]);

  // Handle chapter navigation
  const handleChapterChange = useCallback((newChapter) => {
    console.log(`🔄 handleChapterChange called: ${currentChapter + 1} → ${newChapter + 1}`);
    
    // Prevent concurrent chapter changes
    if (isChangingChapter) {
      console.log(`⏳ Already changing chapter, ignoring request`);
      return;
    }
    
    // Quick validation first
    if (newChapter < 0 || newChapter >= chapters.length) {
      console.error(`❌ Invalid chapter index: ${newChapter} (available: 0-${chapters.length - 1})`);
      return;
    }
    
    if (newChapter === currentChapter) {
      console.log(`ℹ️ Already on Chapter ${newChapter + 1}, skipping`);
      return;
    }
    
    try {
      // Set changing state
      setIsChangingChapter(true);
      
      // Immediately update chapter
      setCurrentChapter(newChapter);
      
      // Calculate the starting page for the new chapter
      let startPage = 1;
      for (let i = 0; i < newChapter; i++) {
        if (chapters[i]?.content) {
          const words = chapters[i].content.trim().split(/\s+/).filter(w => w.length > 0);
          const pages = Math.ceil(words.length / 400) || 1;
          startPage += pages;
        } else {
          startPage += 1;
        }
      }
      
      setCurrentPage(startPage);
      
      console.log(`✅ Switched to Chapter ${newChapter + 1}, starting at page ${startPage}`);
      
      // Clear UI state
      setShowHighlightPopover(false);
      setSelectedTextData(null);
      
      // Reset changing state after a short delay
      setTimeout(() => {
        setIsChangingChapter(false);
      }, 200);
      
    } catch (error) {
      console.error(`❌ Error in handleChapterChange:`, error);
      setIsChangingChapter(false); // Reset on error
    }
  }, [currentChapter, chapters, isChangingChapter]);

  // Show error only if there's an error
  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-error mb-4">Có lỗi xảy ra</h2>
          <p className="text-lg mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-warning mb-4">Không tìm thấy sách</h2>
          <button onClick={() => navigate(-1)} className="btn btn-primary">
            Quay về trang trước
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-gradient-to-br from-slate-900 via-gray-900 to-slate-800' 
        : 'bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100'
    }`}>
      {/* Header */}
      <div className={`backdrop-blur-2xl border-b sticky top-0 z-40 shadow-xl transition-colors duration-300 ${
        isDarkMode
          ? 'bg-slate-900/95 border-slate-700/50 shadow-black/30'
          : 'bg-white/95 border-white/30 shadow-black/10'
      }`}>
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-6">
              <button
                onClick={handleGoBack}
                className="flex items-center gap-4 text-slate-700 hover:text-slate-900 transition-all duration-300 group"
              >
                <div className="relative p-3 rounded-2xl bg-gradient-to-br from-slate-100 via-white to-slate-200 group-hover:from-blue-100 group-hover:via-white group-hover:to-purple-100 transition-all duration-300 shadow-lg group-hover:shadow-xl transform group-hover:scale-110 border border-white/50">
                  <ArrowLeftIcon className="h-6 w-6 transform group-hover:-translate-x-1 transition-transform duration-300" />
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/0 via-purple-500/0 to-pink-500/0 group-hover:from-blue-500/10 group-hover:via-purple-500/10 group-hover:to-pink-500/10 transition-all duration-300"></div>
                </div>
                <div className="hidden sm:flex flex-col">
                  <span className="font-bold text-lg leading-tight">Quay lại</span>
                  <span className="text-sm text-slate-500 group-hover:text-slate-600 transition-colors duration-300">Về trang trước</span>
                </div>
              </button>
            </div>
            
            <div className="flex-1 text-center px-6">
              <div className="relative">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-blue-800 to-purple-800 bg-clip-text text-transparent truncate max-w-lg mx-auto relative">
                  {book.title}
                  <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-16 h-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></div>
                </h1>
                <div className="absolute -inset-2 bg-gradient-to-r from-blue-500/0 via-purple-500/5 to-pink-500/0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </div>
            </div>
            
            {/* 3 Main Action Buttons */}
            <div className="flex items-center space-x-4">
              {/* 1. Bookmark (Heart) Button */}
              <button
                onClick={handleBookmark}
                className={`relative p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 border border-white/50 ${
                  isBookmarked 
                    ? 'bg-gradient-to-r from-red-500 via-pink-500 to-red-600 text-white shadow-2xl' 
                    : 'bg-gradient-to-br from-white via-slate-50 to-white text-slate-600 hover:bg-gradient-to-br hover:from-red-50 hover:via-pink-50 hover:to-red-50'
                }`}
                title="Yêu thích"
              >
                <HeartIcon className={`h-6 w-6 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                )}
              </button>
              
              {/* 2. Note Button */}
              <button
                onClick={() => {
                  console.log('🔴 === NOTE BUTTON CLICKED ===');
                  
                  // Check if user is logged in
                  if (!user?.id) {
                    toast.error('Vui lòng đăng nhập để thêm ghi chú');
                    return;
                  }
                  
                  console.log('🔍 selectedTextData:', selectedTextData);
                  
                  // PRIORITIZE stored selectedTextData
                  if (selectedTextData && selectedTextData.text && selectedTextData.text.length > 3) {
                    console.log('🟢 Using valid stored selectedTextData:', {
                      text: selectedTextData.text.substring(0, 50) + '...',
                      length: selectedTextData.text.length,
                      source: selectedTextData.source
                    });
                    
                    setActiveHighlight({
                      text: selectedTextData.text,
                      note: '',
                      color: 'yellow',
                      isNew: true
                    });
                    setShowNoteModal(true);
                    return;
                  }
                  
                  // Fallback to current selection only if no stored data
                  console.log('🟡 No valid stored data, trying current selection...');
                  const currentSelection = window.getSelection();
                  const currentText = currentSelection.toString().trim();
                  
                  if (currentText && currentText.length > 3) {
                    console.log('� Using current selection as fallback:', currentText.substring(0, 50));
                    
                    setActiveHighlight({
                      text: currentText,
                      note: '',
                      color: 'yellow',
                      isNew: true
                    });
                    setShowNoteModal(true);
                  } else {
                    console.log('🔴 No valid text found');
                    toast.error('⚠️ Vui lòng bôi đen text trước khi thêm ghi chú!', {
                      duration: 3000,
                      icon: '✋',
                    });
                  }
                }}
                className={`relative p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 border border-white/50 ${
                  selectedTextData 
                    ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-purple-500 text-white shadow-2xl animate-pulse' 
                    : 'bg-gradient-to-br from-white via-slate-50 to-white text-slate-600 hover:bg-gradient-to-br hover:from-purple-50 hover:via-indigo-50 hover:to-purple-50'
                }`}
                title={selectedTextData ? "Text đã chọn - Bấm để thêm ghi chú!" : "Note"}
              >
                <ChatBubbleLeftIcon className="h-6 w-6" />
                {selectedTextData && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-400 rounded-full animate-bounce"></div>
                )}
              </button>

              {/* Settings Divider */}
              <div className="w-px h-8 bg-slate-300"></div>

              {/* 4. Search Button */}
              <button
                onClick={() => {
                  console.log('🔍 Search button clicked, current showSearch:', showSearch);
                  setShowSearch(!showSearch);
                  console.log('🔍 Setting showSearch to:', !showSearch);
                }}
                className={`relative p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 border border-white/50 ${
                  showSearch
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-600 to-emerald-500 text-white shadow-2xl' 
                    : 'bg-gradient-to-br from-white via-slate-50 to-white text-slate-600 hover:bg-gradient-to-br hover:from-emerald-50 hover:via-teal-50 hover:to-emerald-50'
                }`}
                title="Tìm kiếm"
              >
                <MagnifyingGlassIcon className="h-6 w-6" />
                {showSearch && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                )}
              </button>

              {/* 5. Font Settings Button */}
              <button
                onClick={() => setShowFontSettings(!showFontSettings)}
                className={`relative p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 border border-white/50 ${
                  showFontSettings
                    ? 'bg-gradient-to-r from-indigo-500 via-blue-600 to-indigo-500 text-white shadow-2xl' 
                    : 'bg-gradient-to-br from-white via-slate-50 to-white text-slate-600 hover:bg-gradient-to-br hover:from-indigo-50 hover:via-blue-50 hover:to-indigo-50'
                }`}
                title="Cài đặt phông chữ"
              >
                <AdjustmentsHorizontalIcon className="h-6 w-6" />
                {showFontSettings && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                )}
              </button>

              {/* 6. Dark Mode Toggle Button */}
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`relative p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 border border-white/50 ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-slate-700 via-gray-800 to-slate-700 text-yellow-300 shadow-2xl' 
                    : 'bg-gradient-to-br from-white via-slate-50 to-white text-slate-600 hover:bg-gradient-to-br hover:from-yellow-50 hover:via-amber-50 hover:to-yellow-50'
                }`}
                title={isDarkMode ? "Chế độ sáng" : "Chế độ tối"}
              >
                {isDarkMode ? (
                  <SunIcon className="h-6 w-6" />
                ) : (
                  <MoonIcon className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
        
        {/* Decorative gradient line */}
        <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="bg-white/95 backdrop-blur-sm border-b border-white/30 shadow-lg">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center space-x-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Tìm kiếm trong văn bản..."
                  value={searchQuery}
                  onChange={(e) => {
                    console.log('🔍 Search query changed to:', e.target.value);
                    setSearchQuery(e.target.value);
                    // Clear active search when input is cleared
                    if (e.target.value.trim() === '') {
                      setActiveSearchQuery('');
                      setSearchResults([]);
                      setTotalSearchResults(0);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleSearchIconClick();
                    }
                  }}
                  className="w-full px-4 py-3 pr-12 rounded-2xl bg-white/90 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all duration-300 text-slate-700 placeholder-slate-400"
                  autoFocus
                />
                <button
                  onClick={handleSearchIconClick}
                  className="absolute right-3 top-2.5 p-1 rounded-lg hover:bg-blue-100 transition-colors duration-200"
                  title="Tìm kiếm"
                >
                  <MagnifyingGlassIcon className="h-5 w-5 text-blue-600 hover:text-blue-700" />
                </button>
              </div>
              
              {/* Search Results Counter & Navigation */}
              {totalSearchResults > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-slate-600 bg-slate-100 px-3 py-2 rounded-lg">
                    {currentSearchIndex + 1}/{totalSearchResults}
                  </span>
                  <button
                    onClick={goToPreviousSearchResult}
                    className="p-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-600 transition-colors duration-200"
                    title="Kết quả trước"
                  >
                    ↑
                  </button>
                  <button
                    onClick={goToNextSearchResult}
                    className="p-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-600 transition-colors duration-200"
                    title="Kết quả tiếp theo"
                  >
                    ↓
                  </button>
                </div>
              )}
              
              {/* No Results Message */}
              {searchQuery.length >= 1 && activeSearchQuery && totalSearchResults === 0 && (
                <span className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  Không tìm thấy "{activeSearchQuery}" (Debug: query="{searchQuery}", active="{activeSearchQuery}")
                </span>
              )}
              
              <button
                onClick={() => {
                  setShowSearch(false);
                  setSearchQuery('');
                  setActiveSearchQuery(''); // Clear active search
                  setSearchResults([]);
                  setTotalSearchResults(0);
                  setCurrentSearchIndex(0);
                }}
                className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors duration-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Font Settings Panel */}
      {showFontSettings && (
        <div className="bg-white/95 backdrop-blur-sm border-b border-white/30 shadow-lg">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Font Family */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">Phông chữ</label>
                <select
                  value={fontFamily}
                  onChange={(e) => {
                    console.log('🎨 Font family changed to:', e.target.value);
                    setFontFamily(e.target.value);
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/90 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all duration-300 text-slate-700"
                >
                  <option value="Lora">Lora (Elegant Reading) ✨</option>
                  <option value="Playfair Display">Playfair Display (Luxury) 💎</option>
                  <option value="Source Serif 4">Source Serif 4 (Modern) 🎯</option>
                  <option value="Crimson Text">Crimson Text (Classic) 📚</option>
                  <option value="Inter">Inter (Clean) 🔥</option>
                  <option value="Georgia">Georgia (Traditional) 🏛️</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Arial">Arial</option>
                </select>
              </div>

              {/* Font Size */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">Cỡ chữ: {fontSize}px</label>
                <input
                  type="range"
                  min="12"
                  max="28"
                  value={fontSize}
                  onChange={(e) => {
                    console.log('📏 Font size changed to:', e.target.value + 'px');
                    setFontSize(parseInt(e.target.value));
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>Nhỏ</span>
                  <span>Lớn</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setFontFamily('Lora');
                    setFontSize(18);
                  }}
                  className="flex-1 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors duration-200 mr-2"
                >
                  Đặt lại
                </button>
                <button
                  onClick={() => setShowFontSettings(false)}
                  className="flex-1 px-4 py-3 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white transition-colors duration-200"
                >
                  Xong
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className={`w-80 backdrop-blur-sm min-h-screen p-6 border-r shadow-lg transition-colors duration-300 ${
          isDarkMode
            ? 'bg-slate-800/80 border-slate-700/50'
            : 'bg-white/80 border-white/50'
        }`}>
          {/* Chapter Navigation */}
          <div className="mb-8">
            <h3 className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-4 flex items-center">
              <BookOpenIcon className="h-6 w-6 mr-2 text-blue-500" />
              Chapters
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
              {chapters.map((chapter, index) => (
                <button
                  key={index}
                  disabled={isChangingChapter}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // Immediate visual feedback
                    console.log(`🖱️ Clicked Chapter ${index + 1}:`, chapter?.title || 'No title');
                    
                    // Call handler (it has its own validation)
                    handleChapterChange(index);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 transform hover:scale-105 cursor-pointer ${
                    currentChapter === index
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-xl border-transparent'
                      : 'bg-white/80 hover:bg-slate-50 shadow-md hover:shadow-lg border-slate-200'
                  }`}
                  style={{ 
                    pointerEvents: 'auto',
                    zIndex: 10,
                    position: 'relative'
                  }}
                >
                  <div className="font-bold text-sm">Chapter {index + 1}</div>
                  <div className={`text-xs mt-1 truncate ${
                    currentChapter === index ? 'text-white/80' : 'text-slate-500'
                  }`}>
                    {chapter.title || 'Untitled Chapter'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Highlights & Notes */}
          <div>
            {(() => {
              // Show all highlights, even if no note (user can add note later)
              const highlightsToShow = highlights;
              
              console.log('📝 Total highlights:', highlights.length);
              console.log('📝 Highlights to show:', highlightsToShow.length);
              
              return (
                <>
                  {/* Selected Text Display - IMPROVED VALIDATION */}
                  {selectedTextData && selectedTextData.text && selectedTextData.text.length > 3 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-3 flex items-center">
                        <CheckCircleIcon className="h-5 w-5 mr-2 text-emerald-500" />
                        Text đã chọn ({selectedTextData.text.length} ký tự)
                      </h3>
                      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4">
                        <p className="text-sm text-slate-700 italic leading-relaxed mb-2">
                          "{selectedTextData.text}"
                        </p>
                        <div className="text-xs text-slate-500 mb-3">
                          Nguồn: {book?.title || 'Sách hiện tại'} | 
                          Thời gian: {new Date().toLocaleString('vi-VN', { 
                            year: 'numeric', 
                            month: '2-digit', 
                            day: '2-digit',
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => createHighlightWithColor('yellow')}
                            className="px-3 py-1 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 rounded-lg text-xs font-medium transition-colors"
                          >
                            💛 Highlight
                          </button>
                          <button
                            onClick={() => {
                              if (!user?.id) {
                                toast.error('Vui lòng đăng nhập để thêm ghi chú');
                                return;
                              }
                              // Set activeHighlight with selected text data
                              // Use null color to indicate note-only (no highlight)
                              setActiveHighlight({
                                text: selectedTextData.text,
                                note: '',
                                color: null, // No highlight color, just note
                                isNew: true,
                                noteOnly: true // Flag to indicate this is note-only
                              });
                              setShowNoteModal(true);
                            }}
                            className="px-3 py-1 bg-blue-200 hover:bg-blue-300 text-blue-800 rounded-lg text-xs font-medium transition-colors"
                          >
                            📝 Add Note
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <h3 className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-4 flex items-center">
                    <BookmarkIcon className="h-6 w-6 mr-2 text-purple-500" />
                    Highlights ({highlightsToShow.length})
                  </h3>
                  <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                    {highlightsToShow.length === 0 ? (
                      <div className="text-center text-slate-500 py-8">
                        <div className="bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl p-6 border border-slate-200">
                          <BookmarkIcon className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                          <p className="text-sm font-medium text-slate-600 mb-1">No highlights yet</p>
                          <p className="text-xs text-slate-500">Create highlights and add notes</p>
                        </div>
                      </div>
                    ) : (
                      highlightsToShow.map(highlight => (
                    <div key={highlight.id} className="bg-white/90 backdrop-blur-sm p-4 rounded-2xl border border-white/50 hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                      {/* Show the note (only if exists) */}
                      {highlight.note && highlight.note.trim() && (
                        <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-xl text-sm mb-3 border border-blue-100">
                          <div className="flex items-start">
                            <ChatBubbleLeftIcon className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-slate-700 font-medium">{highlight.note}</span>
                          </div>
                        </div>
                      )}
                      
                      {/* Show highlighted text as context (smaller) */}
                      <div 
                        className="text-xs mb-3 p-2 rounded-lg cursor-pointer text-slate-600 border-l-3 transition-all duration-300 hover:shadow-sm"
                        style={{
                          backgroundColor: `${highlight.highlight_color || highlight.color_code || '#FFFF00'}15`,
                          borderLeftColor: highlight.highlight_color || highlight.color_code || '#FFFF00'
                        }}
                        onClick={() => handleHighlightClick(highlight)}
                        title="Click to view highlight in text"
                      >
                        "{(highlight.selected_text || highlight.text || highlight.highlighted_text)?.substring(0, 60)}{((highlight.selected_text || highlight.text || highlight.highlighted_text)?.length > 60) ? '...' : ''}"
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500 font-medium">
                          {new Date(highlight.created_at).toLocaleDateString('vi-VN')}
                        </span>
                        <div className="flex space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveHighlight(highlight);
                              setShowNoteModal(true);
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-300 text-xs font-medium shadow-md hover:shadow-lg transform hover:scale-105"
                            title={highlight.note ? 'Edit note' : 'Add note'}
                          >
                            <PencilIcon className="h-3 w-3" />
                            Note
                          </button>
                          
                          {/* Delete Note button - only show if note exists */}
                          {highlight.note && highlight.note.trim() && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteNote(highlight.id);
                              }}
                              className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-300 text-xs font-medium shadow-md hover:shadow-lg transform hover:scale-105"
                              title="Xóa ghi chú (giữ lại highlight)"
                            >
                              <XMarkIcon className="h-3 w-3" />
                              Xóa Note
                            </button>
                          )}
                          
                          {/* Delete entire highlight button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteHighlight(highlight.id);
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-300 text-xs font-medium shadow-md hover:shadow-lg transform hover:scale-105"
                            title="Xóa toàn bộ highlight"
                          >
                            <TrashIcon className="h-3 w-3" />
                            Xóa Highlight
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          <div className="max-w-4xl mx-auto">
            {/* Reading Progress */}
            <div className="mb-8 bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-semibold text-slate-600">
                  Chapter {currentChapter + 1} of {chapters.length}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-slate-600">
                    {(() => {
                      // Calculate progress based on completed chapters + current page progress
                      const completedChapters = currentChapter; // 0-based, so this is number of completed chapters
                      const currentPageProgress = currentPage / totalPages; // Progress in current chapter (0-1)
                      const totalProgress = (completedChapters + currentPageProgress) / chapters.length;
                      return Math.round(totalProgress * 100);
                    })()}% Complete
                  </span>

                </div>
              </div>
              <div className="relative">
                <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500 ease-out shadow-lg"
                    style={{ 
                      width: `${(() => {
                        // Calculate progress based on completed chapters + current page progress
                        const completedChapters = currentChapter; // 0-based, so this is number of completed chapters
                        const currentPageProgress = currentPage / totalPages; // Progress in current chapter (0-1)
                        const totalProgress = (completedChapters + currentPageProgress) / chapters.length;
                        return Math.round(totalProgress * 100);
                      })()}%` 
                    }}
                  ></div>
                </div>
                <div className="absolute inset-0 h-3 bg-gradient-to-r from-blue-400/20 via-purple-400/20 to-pink-400/20 rounded-full animate-pulse"></div>
              </div>
            </div>

            {/* Chapter Content */}
            <div 
              className={`backdrop-blur-sm rounded-3xl p-8 shadow-xl border mb-8 transition-colors duration-300 ${
                isDarkMode
                  ? 'bg-slate-800/90 border-slate-700/50'
                  : 'bg-white/90 border-white/50'
              }`}
              data-reading="true"
              style={{
                fontFamily: `${fontFamily} !important`,
                fontSize: `${fontSize}px !important`,
                lineHeight: '1.7'
              }}
            >
              <h2 className={`reading-title text-4xl font-bold mb-8 transition-colors duration-300 text-center ${
                isDarkMode
                  ? 'text-slate-100'
                  : 'bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 bg-clip-text text-transparent'
              }`} style={{ fontFamily: 'Playfair Display, serif' }}>
                {chapters[currentChapter]?.title || `Chapter ${currentChapter + 1}`}
              </h2>
              <div 
                style={{
                  '--custom-font-family': fontFamily,
                  '--custom-font-size': `${fontSize}px`,
                  '--reader-font-family': fontFamily,
                  '--reader-font-size': `${fontSize}px`,
                  fontFamily: `${fontFamily} !important`,
                  fontSize: `${fontSize}px !important`,
                  lineHeight: '1.7',
                  color: isDarkMode ? '#e2e8f0' : '#374151'
                }}
                className={`transition-colors duration-300`}
              >
                <HighlightRenderer
                  text={currentPageContent || 'Nội dung trang sẽ hiển thị ngay...'}
                  highlights={(() => {
                    const filtered = highlights.filter(h => {
                      // Show highlights for current page
                      // Use page_number to match current page
                      if (h.page_number) {
                        const match = h.page_number === currentPage;
                        console.log(`🎨 Highlight filter: page_number=${h.page_number}, currentPage=${currentPage}, match=${match}, text="${h.selected_text?.substring(0, 30)}", chapter_id=${h.chapter_id}`);
                        return match;
                      }
                      // Fallback: if no page_number, check if it's in current chapter
                      const currentChapterNum = currentChapter + 1;
                      if (h.chapter_id) {
                        const match = h.chapter_id === currentChapterNum;
                        console.log(`🎨 Highlight filter fallback: chapter_id=${h.chapter_id}, currentChapterNum=${currentChapterNum}, match=${match}`);
                        return match;
                      }
                      console.log(`🎨 Highlight filter: no page_number or chapter_id for "${h.selected_text?.substring(0, 30)}"`);
                      return false;
                    });
                    console.log(`🎨 === PASSING TO HIGHLIGHTRENDERER ===`, {
                      highlightsAfterFilter: filtered.length,
                      currentPage,
                      currentChapter,
                      textLength: currentPageContent?.length,
                      highlights: filtered.map(h => ({
                        id: h.id,
                        text: h.selected_text?.substring(0, 30),
                        page_number: h.page_number,
                        chapter_id: h.chapter_id,
                        color: h.color_code || h.highlight_color
                      }))
                    });
                    return filtered;
                  })()}
                  onHighlightClick={handleHighlightClick}
                  onTextSelect={handleTextSelect}
                  searchQuery={activeSearchQuery}
                  activeSearchResultIndex={currentSearchIndex}
                  fontFamily={fontFamily}
                  fontSize={fontSize}
                  isDarkMode={isDarkMode}
                  className={`chapter-content reading-content transition-colors duration-300`}
                  style={{
                    fontFamily: `${fontFamily} !important`,
                    fontSize: `${fontSize}px !important`,
                    lineHeight: '1.7 !important',
                    color: isDarkMode ? '#e2e8f0 !important' : '#374151 !important'
                  }}
                />
              </div>
            </div>

            {/* Chapter Navigation */}
            <div className="flex justify-between items-center bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50">
              <button
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                  currentPage === 1
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-purple-700'
                }`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
                Previous Page
              </button>
              
              <div className="flex items-center gap-4">
                <span className="text-lg font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  {currentPage} / {totalPages}
                </span>
                <span className="text-sm text-slate-500 font-medium">
                  Chapter {currentChapter + 1}/{chapters.length}
                </span>
                

              </div>
              
              <button
                onClick={() => {
                  if (currentPage < totalPages) {
                    goToNextPage();
                  } else if (currentChapter < chapters.length - 1) {
                    // Nếu đã hết trang nhưng còn chapters, chuyển sang chapter tiếp theo
                    handleChapterChange(currentChapter + 1);
                  }
                }}
                disabled={currentPage === totalPages && currentChapter === chapters.length - 1}
                className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                  currentPage === totalPages && currentChapter === chapters.length - 1
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg hover:shadow-xl hover:from-purple-600 hover:to-pink-700'
                }`}
              >
                {currentPage < totalPages ? 'Next Page' : 
                 currentChapter < chapters.length - 1 ? 'Next Chapter' : 'Next Page'}
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Highlight Popover */}
      {showHighlightPopover && popoverPosition && (
        <HighlightPopover
          position={popoverPosition}
          selectedText={selectedTextData?.text}
          onHighlight={handleCreateHighlight}
          onClose={() => {
            setShowHighlightPopover(false);
            setSelectedTextData(null);
            setPopoverPosition(null);
            window.getSelection().removeAllRanges();
          }}
        />
      )}

      {/* Note Modal */}
      <NoteModal
        isOpen={showNoteModal}
        onClose={() => {
          setShowNoteModal(false);
          setActiveHighlight(null);
          // Don't clear selectedTextData immediately - user might want to try again
        }}
        highlight={activeHighlight}
        onSave={handleUpdateHighlight}
        onDelete={handleDeleteHighlight}
        onCreateHighlight={handleCreateHighlightWithNote}
        readOnly={false}
      />

      {/* Floating Color Palette */}
      {showColorPalette && (
        <div className="fixed top-20 right-4 z-50 color-palette-container animate-in fade-in slide-in-from-right-5 duration-200">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-4 w-64">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-800 flex items-center">
                <PaintBrushIcon className="h-4 w-4 mr-2 text-blue-500" />
                Bảng màu Highlight
              </h3>
              <button
                onClick={() => setShowColorPalette(false)}
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-1 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { name: 'Yellow', value: 'yellow', bg: 'bg-yellow-200' },
                { name: 'Blue', value: 'blue', bg: 'bg-blue-200' },
                { name: 'Green', value: 'green', bg: 'bg-green-200' },
                { name: 'Pink', value: 'pink', bg: 'bg-pink-200' },
                { name: 'Purple', value: 'purple', bg: 'bg-purple-200' },
                { name: 'Orange', value: 'orange', bg: 'bg-orange-200' }
              ].map((color) => (
                <button
                  key={color.name}
                  onClick={() => {
                    setSelectedColor(color.value);
                    createHighlightWithColor(color.value);
                  }}
                  className={`relative group p-3 rounded-lg border-2 transition-all duration-200 hover:scale-105 hover:shadow-md ${
                    selectedColor === color.value 
                      ? 'border-blue-500 ring-2 ring-blue-200 shadow-md' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  title={`Màu ${color.name}`}
                >
                  <div className={`w-full h-6 rounded-md shadow-sm ${color.bg}`} />
                  <span className="text-xs text-gray-600 mt-1 block font-medium">{color.name}</span>
                  
                  {/* Selected indicator */}
                  {selectedColor === color.value && (
                    <div className="absolute top-1 right-1 text-blue-500 bg-white rounded-full p-0.5 shadow-sm">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>
            
            <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
              <div className="flex items-start space-x-2">
                <span className="text-lg">💡</span>
                <div className="text-xs text-gray-600">
                  <p className="font-medium text-gray-700 mb-1">Cách sử dụng:</p>
                  {selectedTextData ? (
                    <div>
                      <p className="text-green-700 font-semibold mb-1">✅ Text đã được chọn!</p>
                      <p>Bấm vào màu để tạo highlight</p>
                    </div>
                  ) : (
                    <p>1. Bôi đen văn bản trong sách<br/>2. Bấm vào màu để tạo highlight</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reader;