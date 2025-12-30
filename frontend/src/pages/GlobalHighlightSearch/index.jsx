import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  MagnifyingGlassIcon,
  BookOpenIcon,
  ArrowLeftIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';
import HighlightSearch from '../../components/Highlight/HighlightSearch';

export default function GlobalHighlightSearch() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Get initial search query from URL params
  const initialQuery = searchParams.get('q') || '';

  // Fetch books that user has highlights in
  useEffect(() => {
    const fetchBooksWithHighlights = async () => {
      try {
        setLoading(true);
        // This would be a new API endpoint that returns books with highlight counts
        const response = await fetch('http://localhost/webdocsach/backend/api/get-books-with-highlights.php?user_id=1');
        const data = await response.json();
        
        if (data.success) {
          setBooks(data.data || []);
        }
      } catch (error) {
        console.error('Error fetching books with highlights:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBooksWithHighlights();
  }, []);

  const handleHighlightSelect = (highlight) => {
    // Navigate to the specific book and chapter where this highlight is located
    navigate(`/reader/${highlight.book_id}?chapter=${highlight.chapter_id}&highlight=${highlight.id}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-white/20 sticky top-0 z-50 shadow-lg shadow-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-3 text-slate-700 hover:text-slate-900 transition-all duration-300 group"
              >
                <div className="relative p-3 rounded-2xl bg-gradient-to-r from-slate-100 to-slate-200 group-hover:from-blue-100 group-hover:to-purple-100 transition-all duration-300 shadow-lg group-hover:shadow-xl transform group-hover:scale-110">
                  <ArrowLeftIcon className="h-6 w-6 transform group-hover:-translate-x-1 transition-transform duration-300" />
                </div>
              </button>
              
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Tìm kiếm Highlights
                </h1>
                <p className="text-slate-600 mt-1">Tìm kiếm trong tất cả highlights và ghi chú của bạn</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <MagnifyingGlassIcon className="h-8 w-8 text-blue-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Books List */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <BookOpenIcon className="h-5 w-5 mr-2 text-blue-500" />
                Sách có Highlights
              </h3>
              
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : books.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <BookOpenIcon className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                  <p className="text-sm">Chưa có highlights nào</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {books.map((book) => (
                    <div
                      key={book.id}
                      className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                      onClick={() => navigate(`/highlights/${book.id}`)}
                    >
                      <h4 className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
                        {book.title}
                      </h4>
                      <p className="text-xs text-gray-500 mb-2">{book.author}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-blue-600 font-medium">
                          {book.highlight_count} highlights
                        </span>
                        <span className="text-gray-500">
                          {book.note_count} notes
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Main Content - Search */}
          <div className="lg:col-span-3">
            <HighlightSearch
              bookId={null} // Search across all books
              onHighlightSelect={handleHighlightSelect}
              showBookFilter={true}
              className="h-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}