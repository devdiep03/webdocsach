import React, { useState, useEffect } from "react";
import {
  BarChart3,
  BookOpen,
  Users,
  Bookmark,
  MessageSquare,
  Star,
  Calendar,
  Activity,
  Clock,
  Edit,
  Trash2,
  Settings,
  Bell,
  Plus,
  Book,
  X,
  Save,
  PieChart,
  Target,
  Shield,
  Download,
  Search,
  FileText,
  ArrowUp,
  Tags,
  Eye,
  UserPlus
} from "lucide-react";
import { useAuthStore } from "../../store";
import { useBooksStore } from "../../store";
import { useNavigate } from "react-router-dom";
import AdminPanel from "../../components/AdminPanel";
import ReportsAnalytics from "./ReportsAnalytics";
import SystemSettings from "./SystemSettings";
import SimpleAddUserModal from "../../components/SimpleAddUserModal";
import "./Dashboard.css";

// Helper function to handle image loading with fallback
const handleImageError = (e, bookTitle, imageUrl) => {
  console.log(`Image failed to load for "${bookTitle}":`, imageUrl);
  e.target.style.display = 'none';
  if (e.target.nextSibling) {
    e.target.nextSibling.style.display = 'flex';
  }
};

const Dashboard = () => {
  const { user } = useAuthStore();
  const { fetchBooks, categories, fetchCategories } = useBooksStore();
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalUsers: 0,
    totalChapters: 0,
    totalPages: 0,
    totalComments: 0
  });
  const [books, setBooks] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }
    
    console.log('Dashboard loading, fetching stats...');
    fetchDashboardStats();
    fetchBooks();
    fetchCategories();
  }, [user, navigate]);

  const fetchDashboardStats = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/system/frontend-data.php?endpoint=dashboard_stats', {
        method: 'GET',
        headers: {
          'Origin': 'http://localhost:5177'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Dashboard stats data:', data); // Debug log
        if (data.success) {
          console.log('Setting stats:', data.data.stats);
          setStats(data.data.stats); // Sửa từ data.data thành data.data.stats
        } else {
          console.error('API returned success=false:', data);
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/books/delete.php', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({ book_id: bookId })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setBooks(books.filter(book => book.id !== bookId));
          fetchDashboardStats();
        }
      }
    } catch (error) {
      console.error('Error deleting book:', error);
    }
  };

  // Function to render content based on active menu
  const renderContent = () => {
    switch (activeMenu) {
      case 'dashboard':
        return renderDashboardContent();
      case 'books':
        return <BooksManagement />;
      case 'categories':
        return <CategoriesManagement />;
      case 'users':
        return <UsersManagement />;
      case 'comments':
        return <CommentsManagement />;
      case 'reviews':
        return <ReviewsManagement />;
      case 'analytics':
        return renderAnalyticsContent();
      case 'settings':
        return renderSettingsContent();
      default:
        return renderDashboardContent();
    }
  };

  // Render dashboard content (main stats page)
  const renderDashboardContent = () => {
    return (
      <>
        {/* Stats Overview */}
        <div className="stats-overview" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.5rem',
          padding: '2rem',
          marginTop: '1rem',
          maxWidth: '1200px',
          margin: '1rem auto 0 auto'
        }}>
          {/* Stats cards */}
          <div className="stat-card primary" style={{
            background: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-8px)';
            e.target.style.boxShadow = `
              0 25px 50px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 15px 35px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #48cae4 0%, #0077b6 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(72, 202, 228, 0.4)',
              position: 'relative'
            }}>
              <BookOpen size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{stats.totalBooks?.toLocaleString() || 0}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Tổng số sách</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>+12% từ tháng trước</span>
              </div>
            </div>
          </div>

          <div className="stat-card success" style={{
            background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(102, 126, 234, 0.4)',
              position: 'relative'
            }}>
              <Users size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{stats.totalUsers?.toLocaleString() || 0}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Người dùng</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>+8% từ tháng trước</span>
              </div>
            </div>
          </div>

          <div className="stat-card warning" style={{
            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(251, 191, 36, 0.4)',
              position: 'relative'
            }}>
              <Star size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{stats.totalChapters?.toLocaleString() || 0}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Số chương</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>+15% từ tháng trước</span>
              </div>
            </div>
          </div>

          <div className="stat-card info" style={{
            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(6, 182, 212, 0.4)',
              position: 'relative'
            }}>
              <MessageSquare size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{stats.totalComments?.toLocaleString() || 0}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Bình luận</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>+5% từ tháng trước</span>
              </div>
            </div>
          </div>

          {/* Average Rating Card */}
          <div className="stat-card rating" style={{
            background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(245, 158, 11, 0.4)',
              position: 'relative'
            }}>
              <Star size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{stats.totalPages?.toLocaleString() || 0}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Số trang sách</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>Tuyệt vời</span>
              </div>
            </div>
          </div>

          {/* Today Activity Card */}
          <div className="stat-card today" style={{
            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
              position: 'relative'
            }}>
              <Clock size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{((stats.today?.books || 0) + (stats.today?.users || 0) + (stats.today?.comments || 0))?.toLocaleString()}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Hoạt động hôm nay</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <Activity size={14} />
                <span>{stats.today?.books || 0} sách • {stats.today?.users || 0} người dùng</span>
              </div>
            </div>
          </div>

          {/* This Month Activity Card */}
          <div className="stat-card month" style={{
            background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = `
              0 20px 40px rgba(46, 83, 152, 0.35),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.25)
            `;
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0px)';
            e.target.style.boxShadow = `
              0 12px 28px rgba(46, 83, 152, 0.25),
              inset 0 1px 0 rgba(255,255,255,0.2),
              0 0 0 1px rgba(255,255,255,0.15)
            `;
          }}>
            <div className="stat-icon" style={{
              width: '60px',
              height: '60px',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.2rem',
              boxShadow: '0 8px 24px rgba(139, 92, 246, 0.4)',
              position: 'relative'
            }}>
              <Calendar size={24} style={{
                color: 'white',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }} />
            </div>
            <div className="stat-content" style={{
              textAlign: 'left'
            }}>
              <div className="stat-number" style={{
                fontSize: '2.2rem',
                fontWeight: '800',
                color: 'white',
                marginBottom: '0.4rem',
                background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 10px rgba(255,255,255,0.3)',
                letterSpacing: '-0.02em'
              }}>{((stats.month?.books || 0) + (stats.month?.users || 0) + (stats.month?.comments || 0))?.toLocaleString()}</div>
              <div className="stat-label" style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                fontWeight: '600',
                margin: '0 0 1rem 0',
                letterSpacing: '0.5px',
                textShadow: '0 2px 4px rgba(0,0,0,0.8)'
              }}>Hoạt động tháng này</div>
              <div className="stat-trend positive" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                color: '#4ade80',
                fontWeight: '600'
              }}>
                <ArrowUp size={14} />
                <span>{stats.month?.books || 0} sách • {stats.month?.users || 0} người dùng</span>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  };

  // Books Management Component
  const BooksManagement = () => {
    const [books, setBooksLocal] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingBook, setEditingBook] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch books khi component mount
    useEffect(() => {
      fetchAllBooks();
    }, []);

    const fetchAllBooks = async () => {
      setLoading(true);
      try {
        // Add cache busting parameter and force no-cache
        const cacheBuster = new Date().getTime();
        const response = await fetch(`http://localhost/webdocsach/backend/api/system/frontend-data.php?endpoint=books&cb=${cacheBuster}`, {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          },
          cache: 'no-cache'
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            const books = data.data.books || [];
            setBooksLocal(books);
          }
        }
      } catch (error) {
        console.error('Error fetching books:', error);
      } finally {
        setLoading(false);
      }
    };

    const handleDeleteBook = async (bookId) => {
      if (!confirm('Bạn có chắc chắn muốn xóa sách này?')) return;
      
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/books/delete.php', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ id: bookId })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setBooksLocal(books.filter(book => book.id !== bookId));
            fetchDashboardStats(); // Cập nhật stats
          }
        }
      } catch (error) {
        console.error('Error deleting book:', error);
      }
    };

    const filteredBooks = books.filter(book => 
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #3b82f6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }}></div>
          <p style={{ color: '#6b7280' }}>Đang tải danh mục...</p>
        </div>
      );
    }

    return (
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem' 
        }}>
          <div>
            <h2 style={{ 
              color: '#1f2937', 
              margin: '0 0 0.5rem 0',
              fontSize: '2rem',
              fontWeight: '700'
            }}>Quản lý Sách</h2>
            <p style={{ 
              color: '#6b7280', 
              margin: 0,
              fontSize: '1.1rem'
            }}>Quản lý toàn bộ kho sách trong hệ thống</p>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '12px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 20px rgba(16, 185, 129, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0px)';
              e.target.style.boxShadow = 'none';
            }}
          >
            <Plus size={16} />
            Thêm sách mới
          </button>
        </div>

        {/* Search Bar */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            position: 'relative'
          }}>
            <Search 
              size={20} 
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#6b7280'
              }}
            />
            <input
              type="text"
              placeholder="Tìm kiếm sách theo tên hoặc tác giả..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 12px 12px 44px',
                background: '#f9fafb',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                color: '#1f2937',
                fontSize: '1rem',
                fontWeight: '500'
              }}
            />
          </div>
        </div>

        {/* Books Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {filteredBooks.length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tổng số sách
            </p>
          </div>
          
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {filteredBooks.filter(book => !book.title.includes('[DELETED]')).length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Sách hoạt động
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {filteredBooks.reduce((sum, book) => sum + (parseInt(book.chapter_count) || 0), 0).toLocaleString()}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tổng số chương
            </p>
          </div>
        </div>

        {/* Books List */}
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '400px',
            color: '#1f2937'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #e5e7eb',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ marginLeft: '1rem' }}>Đang tải danh sách sách...</span>
          </div>
        ) : (
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            {/* Table Header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '80px 1fr 200px 120px 120px 120px 100px',
              gap: '1rem',
              padding: '1rem',
              background: '#f3f4f6',
              borderBottom: '1px solid #e5e7eb',
              fontWeight: '700',
              color: '#374151'
            }}>
              <div>Ảnh</div>
              <div>Tên sách</div>
              <div>Tác giả</div>
              <div>Thể loại</div>
              <div>Số chương</div>
              <div>Số trang</div>
              <div>Thao tác</div>
            </div>

            {/* Table Body */}
            {filteredBooks.length === 0 ? (
              <div style={{
                padding: '2rem',
                textAlign: 'center',
                color: '#6b7280',
                fontWeight: '600'
              }}>
                {searchTerm ? 'Không tìm thấy sách nào phù hợp' : 'Chưa có sách nào trong hệ thống'}
              </div>
            ) : (
              filteredBooks.map((book, index) => (
                <div key={`book-${book.id}-${index}`} style={{
                  display: 'grid',
                  gridTemplateColumns: '80px 1fr 200px 120px 120px 120px 100px',
                  gap: '1rem',
                  padding: '1rem',
                  borderBottom: index < filteredBooks.length - 1 ? '1px solid #e5e7eb' : 'none',
                  alignItems: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f9fafb';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}>
                  {/* Book Cover */}
                  <div style={{
                    width: '60px',
                    height: '80px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                  }}>
                    {book.cover_image_url ? (
                      <img 
                        src={book.cover_image_url} 
                        alt={book.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          position: 'absolute',
                          top: 0,
                          left: 0
                        }}
                        onError={(e) => {
                          handleImageError(e, book.title, book.cover_image_url);
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div style={{
                      display: book.cover_image_url ? 'none' : 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%',
                      height: '100%',
                      color: 'white',
                      gap: '4px'
                    }}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {book.title ? book.title.charAt(0).toUpperCase() : '📚'}
                      </div>
                      <div style={{ fontSize: '1rem', opacity: 0.8 }}>
                        📖
                      </div>
                    </div>
                  </div>

                  {/* Book Title */}
                  <div>
                    <h4 style={{
                      color: '#1f2937',
                      margin: '0 0 0.25rem 0',
                      fontSize: '1rem',
                      fontWeight: '700'
                    }}>{book.title}</h4>
                    <p style={{
                      color: '#6b7280',
                      margin: 0,
                      fontSize: '0.8rem',
                      fontWeight: '500'
                    }}>ID: {book.id}</p>
                  </div>

                  {/* Author */}
                  <div style={{
                    color: '#374151',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>{book.author}</div>

                  {/* Categories */}
                  <div style={{
                    color: '#374151',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>{book.categories || 'Chưa phân loại'}</div>

                  {/* Views */}
                  <div style={{
                    color: '#374151',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>
                    {(book.chapter_count || 0).toLocaleString()} chương
                  </div>

                  {/* Pages */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: '#374151',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>
                    <FileText size={14} style={{ color: '#6b7280' }} />
                    {book.page_count || 0} trang
                  </div>

                  {/* Actions */}
                  <div style={{
                    display: 'flex',
                    gap: '0.5rem'
                  }}>
                    <button
                      onClick={() => {
                        setEditingBook(book);
                        setShowEditModal(true);
                      }}
                      style={{
                        background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      <Edit size={14} />
                    </button>
                    
                    <button
                      onClick={() => handleDeleteBook(book.id)}
                      style={{
                        background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Add/Edit Book Modals */}
        {showAddModal && (
          <AddBookModal 
            onClose={() => setShowAddModal(false)}
            onBookAdded={() => {
              fetchAllBooks();
              fetchDashboardStats();
              
              // 🎯 TRIGGER REFRESH cho CategoriesManagement
              window.dispatchEvent(new CustomEvent('refreshCategories'));
              localStorage.setItem('categoriesNeedRefresh', Date.now().toString());
              
              setShowAddModal(false);
            }}
          />
        )}

        {showEditModal && editingBook && (
          <EditBookModal 
            book={editingBook}
            onClose={() => {
              setShowEditModal(false);
              setEditingBook(null);
            }}
            onBookUpdated={() => {
              fetchAllBooks();
              fetchDashboardStats();
              setShowEditModal(false);
              setEditingBook(null);
            }}
            setBooks={setBooksLocal}
          />
        )}
      </div>
    );
  };

  // Add Book Modal Component
  const AddBookModal = ({ onClose, onBookAdded }) => {
    const [formData, setFormData] = useState({
      title: '',
      author: '',
      description: '',
      categories: '',
      cover_image_url: '',
      file_path: '',
      chapter_count: '',
      page_count: '',
      coverMode: 'choose',
      cover_file: null
    });
    const [isLoading, setIsLoading] = useState(false);
    const [chapters, setChapters] = useState([]);
    const [showChapters, setShowChapters] = useState(false);

    // Utility function to count words and calculate pages - each chapter separate
    const calculateTotalPages = (chaptersArray) => {
      const WORDS_PER_PAGE = 400;
      let totalPages = 0;
      
      chaptersArray.forEach(chapter => {
        if (chapter.content) {
          // Count words in Vietnamese and English text
          const words = chapter.content.trim().split(/\s+/).filter(word => word.length > 0);
          // Each chapter gets its own pages - no mixing content
          const pagesInChapter = Math.ceil(words.length / WORDS_PER_PAGE) || 1;
          totalPages += pagesInChapter;
        } else {
          // Empty chapter still takes 1 page
          totalPages += 1;
        }
      });
      
      return totalPages || 1; // Minimum 1 page
    };

    // Auto update page count when chapters change
    const updatePageCount = (chaptersArray) => {
      const totalPages = calculateTotalPages(chaptersArray);
      setFormData(prev => ({
        ...prev,
        page_count: totalPages.toString()
      }));
    };

    // Add new chapter
    const addNewChapter = () => {
      // Validate chapter count limit
      const maxChapters = parseInt(formData.chapter_count) || 0;
      if (chapters.length >= maxChapters) {
        alert(`Bạn chỉ có thể thêm tối đa ${maxChapters} chương như đã nhập trong "Số chương".`);
        return;
      }
      
      const newChapter = {
        id: Date.now(), // temporary ID
        chapter_number: chapters.length + 1,
        title: '',
        content: ''
      };
      const updatedChapters = [...chapters, newChapter];
      setChapters(updatedChapters);
      updatePageCount(updatedChapters);
    };

    // Remove chapter
    const removeChapter = (chapterId) => {
      // Reorder chapter numbers
      const reorderedChapters = chapters
        .filter(ch => ch.id !== chapterId)
        .map((ch, index) => ({ ...ch, chapter_number: index + 1 }));
      setChapters(reorderedChapters);
      updatePageCount(reorderedChapters);
    };

    // Update chapter
    const updateChapter = (chapterId, field, value) => {
      const updatedChapters = chapters.map(ch => 
        ch.id === chapterId ? { ...ch, [field]: value } : ch
      );
      setChapters(updatedChapters);
      
      // Auto update page count if content changed
      if (field === 'content') {
        updatePageCount(updatedChapters);
      }
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      setIsLoading(true);
      
      try {
        let coverUrl = formData.cover_image_url;
        
        // Upload cover image nếu user chọn file
        if (formData.cover_file) {
          console.log('📤 Uploading cover image:', formData.cover_file.name);
          const uploadFormData = new FormData();
          uploadFormData.append('coverImage', formData.cover_file);
          
          const uploadResponse = await fetch('http://localhost/webdocsach/backend/api/upload/book-cover.php', {
            method: 'POST',
            body: uploadFormData
          });
          
          const uploadData = await uploadResponse.json();
          console.log('📥 Upload response:', uploadData);
          
          if (uploadData.success) {
            coverUrl = uploadData.data.url;
            console.log('✅ Cover uploaded successfully:', coverUrl);
          } else {
            console.error('❌ Upload failed:', uploadData.message);
            alert('Lỗi upload ảnh bìa: ' + uploadData.message);
            setIsLoading(false);
            return;
          }
        }
        
        console.log('📤 Sending book data with cover URL:', coverUrl);
        
        // First, add the book
        const bookData = {
          ...formData,
          cover_image_url: coverUrl,
          cover_file: undefined, // Không gửi file object
          chapter_count: chapters.length || formData.chapter_count,
          chapters: chapters.length > 0 ? chapters : undefined
        };

        const response = await fetch('http://localhost/webdocsach/api/admin-add-book.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify(bookData)
        });

        if (response.ok) {
          const responseText = await response.text();
          console.log('API Response:', responseText);
          
          let data;
          try {
            data = JSON.parse(responseText);
          } catch (parseError) {
            console.error('JSON Parse Error:', parseError);
            alert('Lỗi: API trả về dữ liệu không hợp lệ');
            return;
          }
          
          if (data.success) {
            alert('Thêm sách thành công!' + (chapters.length > 0 ? ` Đã tạo ${chapters.length} chapters.` : ''));
            onBookAdded();
          } else {
            alert('Lỗi: ' + (data.message || 'Không thể thêm sách'));
          }
        } else {
          const errorText = await response.text();
          console.error('HTTP Error:', response.status, errorText);
          alert('Lỗi HTTP: ' + response.status);
        }
      } catch (error) {
        console.error('Error adding book:', error);
        alert('Lỗi kết nối!');
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '2rem',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflowY: 'auto',
          border: '1px solid #e5e7eb',
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2rem'
          }}>
            <h3 style={{ color: '#1f2937', margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>
              Thêm sách mới
            </h3>
            <button 
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#6b7280',
                cursor: 'pointer',
                padding: '0.5rem'
              }}
            >
              <X size={24} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tên sách *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập tên sách"
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tác giả *
                </label>
                <input
                  type="text"
                  required
                  value={formData.author}
                  onChange={(e) => setFormData({...formData, author: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập tên tác giả"
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Mô tả
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                  placeholder="Nhập mô tả sách"
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Thể loại
                </label>
                <select
                  value={formData.categories}
                  onChange={(e) => setFormData({...formData, categories: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Chọn thể loại</option>
                  {categories && categories.length > 0 ? (
                    categories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))
                  ) : (
                    // Fallback với danh sách mặc định nếu API chưa load
                    <>
                      <option value="Phát triển bản thân">Phát triển bản thân</option>
                      <option value="Kinh doanh – tài chính">Kinh doanh – tài chính</option>
                      <option value="Khoa học – công nghệ">Khoa học – công nghệ</option>
                      <option value="Khoa học">Khoa học</option>
                      <option value="Lịch sử">Lịch sử</option>
                      <option value="Triết học">Triết học</option>
                      <option value="Thiếu nhi">Thiếu nhi</option>
                      <option value="Văn học">Văn học</option>
                      <option value="Kinh tế">Kinh tế</option>
                      <option value="Kỹ năng sống">Kỹ năng sống</option>
                      <option value="Đầu tư">Đầu tư</option>
                      <option value="Tiểu thuyết">Tiểu thuyết</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  📷 Ảnh bìa
                </label>
                
                {/* Tab chọn: Upload hay Chọn từ danh sách */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, coverMode: 'upload'})}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: formData.coverMode === 'upload' ? '#3b82f6' : '#e5e7eb',
                      color: formData.coverMode === 'upload' ? 'white' : '#1f2937',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    📤 Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, coverMode: 'choose'})}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: formData.coverMode === 'choose' ? '#3b82f6' : '#e5e7eb',
                      color: formData.coverMode === 'choose' ? 'white' : '#1f2937',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    📁 Chọn từ danh sách
                  </button>
                </div>

                {/* Upload file */}
                {formData.coverMode === 'upload' && (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          setFormData({
                            ...formData,
                            cover_file: e.target.files[0],
                            cover_image_url: ''
                          });
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '2px dashed #3b82f6',
                        background: 'white',
                        color: '#1f2937',
                        fontSize: '1rem',
                        cursor: 'pointer'
                      }}
                    />
                    {formData.cover_file && (
                      <p style={{ color: '#10b981', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        ✅ Đã chọn: {formData.cover_file.name}
                      </p>
                    )}
                  </div>
                )}

                {/* Chọn từ danh sách ảnh có sẵn */}
                {formData.coverMode === 'choose' && (
                  <select
                    value={formData.cover_image_url}
                    onChange={(e) => setFormData({...formData, cover_image_url: e.target.value, cover_file: null})}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: 'white',
                      color: '#1f2937',
                      fontSize: '1rem'
                    }}
                  >
                    <option value="">-- Chọn ảnh --</option>
                    <option value="https://24hstore.vn/upload_images/images/hinh-nen-anime/hinh-nen-anime-ngau-nam-5.jpg">📚 Anime 1</option>
                    <option value="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS3yGqJq1_hqV5hB2w_gq8j3EqKGRn_rUZq_A&s">📚 Bookshelf</option>
                    <option value="https://i.pinimg.com/736x/8e/0c/cb/8e0ccbd8c01f47f7f68dddb71dc2b81d.jpg">📚 Fantasy Cover</option>
                    <option value="https://i.pinimg.com/736x/9a/7f/e5/9a7fe5d7c4c89e4c8f8c8e6c5d4c3b2a.jpg">📚 Classic Book</option>
                    <option value="https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400">📚 Reading</option>
                  </select>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Số chương
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.chapter_count || ''}
                    onChange={(e) => setFormData({...formData, chapter_count: e.target.value})}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: 'white',
                      color: '#1f2937',
                      fontSize: '1rem'
                    }}
                    placeholder="Nhập số chương"
                  />
                </div>

                <div>
                  <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Số trang
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.page_count || '1'}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: '#f9fafb',
                      color: '#6b7280',
                      fontSize: '1rem',
                      cursor: 'not-allowed'
                    }}
                    placeholder="Tự động tính từ nội dung"
                  />
                </div>
              </div>

              {/* Chapters Section */}
              <div style={{ marginTop: '1.5rem' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  padding: '1rem',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0'
                }}>
                  <div>
                    <h4 style={{ 
                      color: '#1f2937', 
                      margin: '0 0 0.25rem 0', 
                      fontSize: '1.1rem', 
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <BookOpen size={18} />
                      Thêm Chapters (Tùy chọn)
                    </h4>
                    <p style={{ 
                      color: '#6b7280', 
                      margin: 0, 
                      fontSize: '0.9rem' 
                    }}>
                      Tạo nội dung chi tiết cho từng chương của sách
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowChapters(!showChapters)}
                    style={{
                      background: showChapters ? '#ef4444' : '#3b82f6',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '500'
                    }}
                  >
                    {showChapters ? 'Ẩn chapters' : 'Thêm chapters'}
                  </button>
                </div>

                {/* Chapters List */}
                {showChapters && (
                  <div style={{
                    background: '#fefefe',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '1rem'
                  }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '1rem'
                    }}>
                      <span style={{ fontWeight: '500', color: '#374151' }}>
                        Chapters ({chapters.length})
                      </span>
                      <button
                        type="button"
                        onClick={addNewChapter}
                        style={{
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <Plus size={14} />
                        Thêm Chapter
                      </button>
                    </div>

                    {chapters.length === 0 ? (
                      <div style={{
                        padding: '2rem',
                        textAlign: 'center',
                        color: '#6b7280'
                      }}>
                        <BookOpen size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: '500' }}>
                          Chưa có chapters
                        </p>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem' }}>
                          Click "Thêm Chapter" để tạo chapter đầu tiên
                        </p>
                      </div>
                    ) : (
                      <div>
                        {/* Summary thống kê */}
                        <div style={{
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '8px',
                          padding: '1rem',
                          marginBottom: '1rem'
                        }}>
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '1rem',
                            fontSize: '0.9rem'
                          }}>
                            <div>
                              <span style={{ fontWeight: '500', color: '#1e40af' }}>Tổng chapters:</span>
                              <span style={{ marginLeft: '0.5rem', color: '#374151' }}>{chapters.length}</span>
                            </div>
                            <div>
                              <span style={{ fontWeight: '500', color: '#1e40af' }}>Tổng từ:</span>
                              <span style={{ marginLeft: '0.5rem', color: '#374151' }}>
                                {chapters.reduce((total, ch) => {
                                  return total + (ch.content ? ch.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0);
                                }, 0).toLocaleString()} từ
                              </span>
                            </div>
                            <div>
                              <span style={{ fontWeight: '500', color: '#1e40af' }}>Tổng trang:</span>
                              <span style={{ marginLeft: '0.5rem', color: '#374151' }}>
                                {formData.page_count || 1} trang
                                <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: '0.25rem' }}>
                                  (Mỗi chapter riêng biệt, 400 từ/trang)
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {chapters.map((chapter, index) => (
                          <div key={chapter.id} style={{
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            padding: '1rem',
                            marginBottom: '1rem',
                            background: '#f9fafb'
                          }}>
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '0.75rem'
                            }}>
                              <span style={{
                                background: '#3b82f6',
                                color: 'white',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '0.8rem',
                                fontWeight: '600'
                              }}>
                                Chapter {chapter.chapter_number}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeChapter(chapter.id)}
                                style={{
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '0.8rem'
                                }}
                              >
                                <X size={12} />
                              </button>
                            </div>

                            <div style={{ marginBottom: '0.75rem' }}>
                              <label style={{
                                display: 'block',
                                fontSize: '0.9rem',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '0.25rem'
                              }}>
                                Tiêu đề chapter:
                              </label>
                              <input
                                type="text"
                                placeholder="VD: Chương 1: Giới thiệu"
                                value={chapter.title}
                                onChange={(e) => updateChapter(chapter.id, 'title', e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '4px',
                                  fontSize: '0.9rem'
                                }}
                              />
                            </div>

                            <div>
                              <label style={{
                                display: 'block',
                                fontSize: '0.9rem',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '0.25rem'
                              }}>
                                Nội dung chapter:
                                {chapter.content && (
                                  <span style={{ 
                                    fontSize: '0.8rem', 
                                    fontWeight: 'normal', 
                                    color: '#6b7280',
                                    marginLeft: '0.5rem'
                                  }}>
                                    ({chapter.content.trim().split(/\s+/).filter(w => w.length > 0).length} từ - 
                                    {Math.ceil((chapter.content.trim().split(/\s+/).filter(w => w.length > 0).length) / 400) || 1} trang)
                                  </span>
                                )}
                              </label>
                              <textarea
                                placeholder="Nhập nội dung chi tiết của chapter... (Mỗi 400 từ = 1 trang riêng của chapter này)"
                                value={chapter.content}
                                onChange={(e) => updateChapter(chapter.id, 'content', e.target.value)}
                                rows={4}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '4px',
                                  fontSize: '0.9rem',
                                  resize: 'vertical',
                                  fontFamily: 'inherit'
                                }}
                              />
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div style={{
              display: 'flex',
              gap: '1rem',
              marginTop: '2rem',
              justifyContent: 'flex-end'
            }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'white',
                  color: '#6b7280',
                  border: '1px solid #d1d5db',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: isLoading ? '#9ca3af' : '#3b82f6',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: '500'
                }}
              >
                {isLoading ? 'Đang thêm...' : (
                  <>
                    <Save size={16} />
                    Thêm sách
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Edit Book Modal Component  
  const EditBookModal = ({ book: initialBook, onClose, onBookUpdated, setBooks }) => {
    // Local state to track current book data
    const [book, setBook] = useState(initialBook);
    
    const [formData, setFormData] = useState({
      title: book.title || '',
      author: book.author || '',
      description: book.description || '',
      categories: book.categories || '',
      cover_image_url: book.cover_image_url || '',
      file_path: book.ai_summary || book.file_path || '',
      chapter_count: book.chapter_count || '',
      page_count: book.page_count || '',
      average_rating: book.average_rating || '',
      total_views: book.total_views || '',
      coverMode: book.cover_image_url ? 'url' : 'upload',
      cover_file: null
    });
    const [isLoading, setIsLoading] = useState(false);
    const [chapters, setChapters] = useState([]);
    const [showChapters, setShowChapters] = useState(false);
    const [chaptersLoading, setChaptersLoading] = useState(false);
    const [editingChapterId, setEditingChapterId] = useState(null);
    const [editChapterData, setEditChapterData] = useState({});
    const [showAddChapter, setShowAddChapter] = useState(false);
    const [newChapterData, setNewChapterData] = useState({
      title: '',
      content: ''
    });
    const [originalChapterCount, setOriginalChapterCount] = useState(book.chapter_count || '');

    // Update formData when book props change (only on book ID change)
    useEffect(() => {
      console.log('=== EditBookModal useEffect triggered ===');
      console.log('Book object:', book);
      console.log('Book keys:', Object.keys(book));
      console.log('ai_summary value:', book.ai_summary);
      console.log('ai_summary type:', typeof book.ai_summary);
      console.log('file_path value:', book.file_path);
      
      const contentValue = book.ai_summary || book.file_path || '';
      console.log('Final content value:', contentValue);
      console.log('Content length:', contentValue.length);
      
      setOriginalChapterCount(book.chapter_count || '');
      setFormData({
        title: book.title || '',
        author: book.author || '',
        description: book.description || '',
        categories: book.categories || '',
        cover_image_url: book.cover_image_url || '',
        file_path: contentValue,
        chapter_count: book.chapter_count || '',
        page_count: book.page_count || '',
        average_rating: book.average_rating || '',
        total_views: book.total_views || '',
        coverMode: book.cover_image_url ? 'url' : 'upload',
        cover_file: null
      });
      
      // Only reset chapters when book ID changes (switching to different book)
      setChapters([]);
      setShowChapters(false);
      
      console.log('=== FormData updated ===');
    }, [book.id]); // Only trigger when book ID changes, not when book object updates

    // Fetch chapters function
    const fetchChapters = async () => {
      setChaptersLoading(true);
      console.log('=== Fetching chapters for book ID:', book.id);
      try {
        // Add cache busting parameter
        const cacheBuster = new Date().getTime();
        const response = await fetch(`http://localhost/webdocsach/backend/api/books/index.php?book_id=${book.id}&include_chapters=true&cb=${cacheBuster}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-cache'
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('=== API Response:', data);
          if (data.success && data.books && data.books[0]) {
            console.log('=== Chapters received:', data.books[0].chapters);
            setChapters(data.books[0].chapters || []);
          }
        }
      } catch (error) {
        console.error('Error fetching chapters:', error);
      } finally {
        setChaptersLoading(false);
      }
    };

    // Toggle chapters view
    const toggleChapters = () => {
      console.log('=== Toggle chapters clicked ===');
      console.log('Current book object:', book);
      console.log('Book ID:', book.id);
      console.log('Book Title:', book.title);
      if (!showChapters && chapters.length === 0) {
        fetchChapters();
      }
      setShowChapters(!showChapters);
    };

    // Check if chapter count has changed
    const hasChapterCountChanged = () => {
      return formData.chapter_count != originalChapterCount;
    };

    // Start editing a chapter
    const startEditChapter = (chapter) => {
      setEditingChapterId(chapter.id);
      setEditChapterData({
        title: chapter.title,
        content: chapter.content,
        word_count: chapter.content ? chapter.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0
      });
    };

    // Cancel editing
    const cancelEditChapter = () => {
      setEditingChapterId(null);
      setEditChapterData({});
    };

    // Save chapter changes
    const saveChapterChanges = async (chapterId) => {
      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/chapters/update.php?cb=${Date.now()}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            chapter_id: chapterId,
            title: editChapterData.title,
            content: editChapterData.content
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Refresh data FIRST
            await fetchChapters();
            await refreshBookStats();
            
            // Then reset editing state
            setEditingChapterId(null);
            setEditChapterData({});
            
            setTimeout(() => {
              alert(`Cập nhật chapter thành công!`);
            }, 100);
          } else {
            alert('Lỗi: ' + (data.message || 'Không thể cập nhật chapter'));
          }
        }
      } catch (error) {
        console.error('Error updating chapter:', error);
        alert('Lỗi kết nối khi cập nhật chapter');
      }
    };

    // Add new chapter
    const addNewChapter = async () => {
      if (!newChapterData.title.trim()) {
        alert('Vui lòng nhập tiêu đề chapter');
        return;
      }
      
      if (!newChapterData.content.trim()) {
        alert('Vui lòng nhập nội dung chapter');
        return;
      }

      // Auto-calculate pages based on content (400 words per page - must match backend)
      const wordCount = newChapterData.content.trim().split(/\s+/).length;
      const estimatedPages = Math.max(1, Math.ceil(wordCount / 400));

      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/chapters/add.php?cb=${Date.now()}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            book_id: book.id,
            title: newChapterData.title,
            content: newChapterData.content,
            pages_count: estimatedPages
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Refresh data FIRST
            await fetchChapters();
            await refreshBookStats();
            
            // Then reset form and show success
            setNewChapterData({
              title: '',
              content: ''
            });
            setShowAddChapter(false);
            
            setTimeout(() => {
              alert(`Thêm chapter "${data.chapter.title}" thành công!`);
            }, 100);
          } else {
            alert('Lỗi: ' + (data.error || 'Không thể thêm chapter'));
          }
        }
      } catch (error) {
        console.error('Error adding chapter:', error);
        alert('Lỗi kết nối khi thêm chapter');
      }
    };

    // Delete chapter
    const deleteChapter = async (chapterId, chapterTitle) => {
      if (!confirm(`Bạn có chắc muốn xóa chapter "${chapterTitle}"?\n\nHành động này không thể hoàn tác và sẽ tự động sắp xếp lại thứ tự các chapter còn lại.`)) {
        return;
      }

      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/chapters/delete.php?cb=${Date.now()}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            chapter_id: chapterId
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Refresh chapters and book stats FIRST (backend đã tự động tính total_pages)
            await fetchChapters();
            await refreshBookStats();
            
            // Small delay to ensure UI updates before alert
            setTimeout(() => {
              alert(`Xóa chapter "${chapterTitle}" thành công!`);
            }, 100);
          } else {
            alert('Lỗi: ' + (data.error || 'Không thể xóa chapter'));
          }
        }
      } catch (error) {
        console.error('Error deleting chapter:', error);
        alert('Lỗi kết nối khi xóa chapter');
      }
    };

    // Refresh book stats after chapter changes
    const refreshBookStats = async () => {
      try {
        const bookResponse = await fetch(`http://localhost/webdocsach/backend/api/books/index.php?id=${book.id}&cb=${Date.now()}`, {
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (bookResponse.ok) {
          const bookData = await bookResponse.json();
          if (bookData.success && bookData.books?.[0]) {
            const updatedBook = bookData.books[0];
            
            // Update ONLY formData without triggering useEffect
            // This prevents modal from jumping/resetting
            setFormData(prev => ({
              ...prev,
              chapter_count: updatedBook.chapter_count || 0,
              page_count: updatedBook.total_pages || 0,
              title: updatedBook.title || prev.title,
              author: updatedBook.author || prev.author
            }));
            
            // Update book state without triggering full reset
            setBook(prev => ({
              ...prev,
              chapter_count: updatedBook.chapter_count,
              total_pages: updatedBook.total_pages,
              page_count: updatedBook.total_pages
            }));
            
            console.log('📊 Book stats refreshed:', {
              total_pages: updatedBook.total_pages,
              chapter_count: updatedBook.chapter_count
            });
          }
        }
      } catch (error) {
        console.error('Error refreshing book stats:', error);
      }
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      setIsLoading(true);
      
      try {
        let coverUrl = formData.cover_image_url;
        
        // Upload cover image nếu user chọn file
        if (formData.cover_file) {
          console.log('📤 Uploading cover image:', formData.cover_file.name);
          const uploadFormData = new FormData();
          uploadFormData.append('coverImage', formData.cover_file);
          
          const uploadResponse = await fetch('http://localhost/webdocsach/backend/api/upload/book-cover.php', {
            method: 'POST',
            body: uploadFormData
          });
          
          const uploadData = await uploadResponse.json();
          console.log('📥 Upload response:', uploadData);
          
          if (uploadData.success) {
            coverUrl = uploadData.data.url;
            console.log('✅ Cover uploaded successfully:', coverUrl);
          } else {
            console.error('❌ Upload failed:', uploadData.message);
            alert('Lỗi upload ảnh bìa: ' + uploadData.message);
            setIsLoading(false);
            return;
          }
        }
        
        console.log('📤 Updating book with cover URL:', coverUrl);
        
        const submitData = {
          book_id: book.id,
          ...formData,
          cover_image_url: coverUrl,
          cover_file: undefined // Không gửi file object
        };
      
        console.log('Sending update data:', submitData);
      
        const response = await fetch('http://localhost/webdocsach/backend/api/books/update.php', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify(submitData)
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            alert('Cập nhật sách thành công!');
            onBookUpdated();
            onClose();
          } else {
            alert('Lỗi: ' + (data.message || 'Không thể cập nhật sách'));
          }
        } else {
          const errorData = await response.json().catch(() => ({}));
          alert('Lỗi HTTP ' + response.status + ': ' + (errorData.message || 'Không thể kết nối đến server'));
        }
      } catch (error) {
        console.error('Error updating book:', error);
        alert('Lỗi kết nối: ' + error.message + '\nVui lòng kiểm tra:\n- XAMPP có đang chạy không?\n- Database có tồn tại không?');
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '2rem',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflowY: 'auto',
          border: '1px solid #e5e7eb',
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h3 style={{ color: '#1f2937', margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>
              Chỉnh sửa sách: {book.title}
            </h3>
            <button 
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#6b7280',
                cursor: 'pointer',
                padding: '0.5rem'
              }}
            >
              <X size={24} />
            </button>
          </div>

          {/* Book metadata */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            padding: '0.75rem 0',
            marginBottom: '1.5rem',
            color: '#6b7280',
            fontSize: '0.9rem',
            borderBottom: '1px solid #e5e7eb'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ color: '#10b981', fontSize: '0.6rem' }}>●</span>
              {book.chapter_count || 0} chương
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ color: '#10b981', fontSize: '0.6rem' }}>●</span>
              ⏱️ {book.reading_time_minutes || Math.ceil((book.page_count || 0) * 2)} phút đọc
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ color: '#10b981', fontSize: '0.6rem' }}>●</span>
              📄 {book.page_count || 0} trang
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tên sách *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tác giả *
                </label>
                <input
                  type="text"
                  required
                  value={formData.author}
                  onChange={(e) => setFormData({...formData, author: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Mô tả
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Thể loại
                </label>
                <select
                  value={formData.categories}
                  onChange={(e) => setFormData({...formData, categories: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Chọn thể loại</option>
                  {categories && categories.length > 0 ? (
                    categories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))
                  ) : (
                    // Fallback với danh sách mặc định nếu API chưa load
                    <>
                      <option value="Phát triển bản thân">Phát triển bản thân</option>
                      <option value="Kinh doanh – tài chính">Kinh doanh – tài chính</option>
                      <option value="Khoa học – công nghệ">Khoa học – công nghệ</option>
                      <option value="Khoa học">Khoa học</option>
                      <option value="Lịch sử">Lịch sử</option>
                      <option value="Triết học">Triết học</option>
                      <option value="Thiếu nhi">Thiếu nhi</option>
                      <option value="Văn học">Văn học</option>
                      <option value="Kinh tế">Kinh tế</option>
                      <option value="Kỹ năng sống">Kỹ năng sống</option>
                      <option value="Đầu tư">Đầu tư</option>
                      <option value="Tiểu thuyết">Tiểu thuyết</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  📷 Ảnh bìa
                </label>
                
                {/* Tab chọn: Upload hay Chọn từ danh sách */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, coverMode: 'upload'})}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: formData.coverMode === 'upload' ? '#3b82f6' : '#e5e7eb',
                      color: formData.coverMode === 'upload' ? 'white' : '#1f2937',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    📤 Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, coverMode: 'choose'})}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: formData.coverMode === 'choose' ? '#3b82f6' : '#e5e7eb',
                      color: formData.coverMode === 'choose' ? 'white' : '#1f2937',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    📁 Chọn từ danh sách
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, coverMode: 'url'})}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: formData.coverMode === 'url' ? '#3b82f6' : '#e5e7eb',
                      color: formData.coverMode === 'url' ? 'white' : '#1f2937',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    🔗 URL
                  </button>
                </div>

                {/* Upload file */}
                {formData.coverMode === 'upload' && (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          setFormData({
                            ...formData,
                            cover_file: e.target.files[0],
                            cover_image_url: ''
                          });
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '2px dashed #3b82f6',
                        background: 'white',
                        color: '#1f2937',
                        fontSize: '1rem',
                        cursor: 'pointer'
                      }}
                    />
                    {formData.cover_file && (
                      <p style={{ color: '#10b981', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        ✅ Đã chọn: {formData.cover_file.name}
                      </p>
                    )}
                  </div>
                )}

                {/* Chọn từ danh sách ảnh có sẵn */}
                {formData.coverMode === 'choose' && (
                  <select
                    value={formData.cover_image_url}
                    onChange={(e) => setFormData({...formData, cover_image_url: e.target.value, cover_file: null})}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: 'white',
                      color: '#1f2937',
                      fontSize: '1rem'
                    }}
                  >
                    <option value="">-- Chọn ảnh --</option>
                    <option value="https://24hstore.vn/upload_images/images/hinh-nen-anime/hinh-nen-anime-ngau-nam-5.jpg">📚 Anime 1</option>
                    <option value="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS3yGqJq1_hqV5hB2w_gq8j3EqKGRn_rUZq_A&s">📚 Bookshelf</option>
                    <option value="https://i.pinimg.com/736x/8e/0c/cb/8e0ccbd8c01f47f7f68dddb71dc2b81d.jpg">📚 Fantasy Cover</option>
                    <option value="https://i.pinimg.com/736x/9a/7f/e5/9a7fe5d7c4c89e4c8f8c8e6c5d4c3b2a.jpg">📚 Classic Book</option>
                    <option value="https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400">📚 Reading</option>
                  </select>
                )}

                {/* Nhập URL thủ công */}
                {formData.coverMode === 'url' && (
                  <input
                    type="url"
                    value={formData.cover_image_url}
                    onChange={(e) => setFormData({...formData, cover_image_url: e.target.value, cover_file: null})}
                    placeholder="Nhập URL ảnh bìa..."
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: 'white',
                      color: '#1f2937',
                      fontSize: '1rem'
                    }}
                  />
                )}
              </div>

              {/* Số chương và số trang */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Số chương <span style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 'normal' }}>(có thể chỉnh để thêm)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.chapter_count || ''}
                    onChange={(e) => setFormData({ ...formData, chapter_count: e.target.value })}
                    placeholder="Nhập số chương muốn thêm"
                    title="Tăng số này để thêm chapter mới"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: '#ffffff',
                      color: '#1f2937',
                      fontSize: '1rem',
                      cursor: 'text'
                    }}
                  />
                </div>
                
                <div>
                  <label style={{ color: '#1f2937', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Số trang <span style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 'normal' }}>(tự động tính)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.page_count || ''}
                    readOnly
                    placeholder="Tự động tính từ các chương"
                    title="Số trang được tự động tính dựa trên số từ của các chương (400 từ = 1 trang)"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      background: '#f9fafb',
                      color: '#6b7280',
                      fontSize: '1rem',
                      cursor: 'not-allowed'
                    }}
                  />
                </div>
              </div>

              {/* Hiển thị nội dung chapters */}
              <div style={{ marginTop: '1.5rem' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  padding: '1rem',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0'
                }}>
                  <div>
                    <h4 style={{ 
                      color: '#1f2937', 
                      margin: '0 0 0.25rem 0', 
                      fontSize: '1.1rem', 
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <BookOpen size={18} />
                      Quản lý chapters
                    </h4>
                    <p style={{ 
                      color: '#6b7280', 
                      margin: 0, 
                      fontSize: '0.9rem' 
                    }}>
                      Xem, thêm, sửa, xóa nội dung chi tiết từng chương của sách
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={toggleChapters}
                      style={{
                        background: showChapters ? '#ef4444' : '#3b82f6',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: '500',
                        transition: 'background 0.3s ease'
                      }}
                    >
                      {showChapters ? 'Ẩn chapters' : 'Xem chapters'}
                    </button>
                  </div>
                </div>

                {/* Chapters Content */}
                {showChapters && (
                  <div style={{
                    background: '#fefefe',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}>
                    {/* Add Chapter Button - chỉ hiện khi số chương tăng */}
                    {hasChapterCountChanged() && parseInt(formData.chapter_count) > parseInt(originalChapterCount) && (
                      <div style={{
                        padding: '1rem',
                        borderBottom: '1px solid #e5e7eb',
                        background: '#f9fafb'
                      }}>
                      <button
                        type="button"
                        onClick={() => setShowAddChapter(!showAddChapter)}
                        style={{
                          background: showAddChapter ? '#6b7280' : '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        {showAddChapter ? (
                          <>
                            <X size={16} />
                            Hủy thêm chapter
                          </>
                        ) : (
                          <>
                            <Plus size={16} />
                            Thêm chapter mới
                          </>
                        )}
                      </button>
                      </div>
                    )}

                    {/* Add Chapter Form - chỉ hiện khi số chương tăng */}
                    {hasChapterCountChanged() && parseInt(formData.chapter_count) > parseInt(originalChapterCount) && showAddChapter && (
                      <div style={{
                        padding: '1.5rem',
                        borderBottom: '1px solid #e5e7eb',
                        background: '#f0f9ff'
                      }}>
                        <h5 style={{
                          color: '#1f2937',
                          margin: '0 0 1rem 0',
                          fontSize: '1rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <Plus size={16} />
                          Thêm chapter mới
                        </h5>
                        
                        <div style={{ display: 'grid', gap: '1rem' }}>
                          <div>
                            <label style={{
                              display: 'block',
                              fontSize: '0.9rem',
                              fontWeight: '500',
                              color: '#374151',
                              marginBottom: '0.5rem'
                            }}>
                              Tiêu đề chapter *
                            </label>
                            <input
                              type="text"
                              value={newChapterData.title}
                              onChange={(e) => setNewChapterData({
                                ...newChapterData,
                                title: e.target.value
                              })}
                              placeholder="VD: Chương 1: Giới thiệu"
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '0.95rem'
                              }}
                            />
                          </div>
                          
                          <div>
                            <label style={{
                              display: 'block',
                              fontSize: '0.9rem',
                              fontWeight: '500',
                              color: '#374151',
                              marginBottom: '0.5rem'
                            }}>
                              Nội dung chapter *
                            </label>
                            <textarea
                              value={newChapterData.content}
                              onChange={(e) => setNewChapterData({
                                ...newChapterData,
                                content: e.target.value
                              })}
                              placeholder="Nhập nội dung chapter..."
                              rows={6}
                              style={{
                                width: '100%',
                                padding: '12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '0.95rem',
                                lineHeight: '1.6',
                                resize: 'vertical',
                                fontFamily: 'inherit'
                              }}
                            />
                          </div>
                          
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddChapter(false);
                                setNewChapterData({
                                  title: '',
                                  content: ''
                                });
                              }}
                              style={{
                                background: '#6b7280',
                                color: 'white',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '0.9rem'
                              }}
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={addNewChapter}
                              style={{
                                background: '#10b981',
                                color: 'white',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                              }}
                            >
                              <Save size={14} />
                              Thêm chapter
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Chapters List */}
                    <div style={{
                      maxHeight: '400px',
                      overflowY: 'auto'
                    }}>
                      {chaptersLoading ? (
                      <div style={{
                        padding: '2rem',
                        textAlign: 'center',
                        color: '#6b7280'
                      }}>
                        <div style={{
                          width: '30px',
                          height: '30px',
                          border: '3px solid #e5e7eb',
                          borderTop: '3px solid #3b82f6',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite',
                          margin: '0 auto 1rem'
                        }}></div>
                        Đang tải chapters...
                      </div>
                    ) : chapters.length === 0 ? (
                      <div style={{
                        padding: '2rem',
                        textAlign: 'center',
                        color: '#6b7280'
                      }}>
                        <BookOpen size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: '500' }}>
                          Chưa có nội dung chapters
                        </p>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem' }}>
                          Sách này chưa có nội dung chapters chi tiết
                        </p>
                      </div>
                    ) : (
                      <div>
                        {chapters.map((chapter, index) => (
                          <div key={chapter.id || index} style={{
                            padding: '1.5rem',
                            borderBottom: index < chapters.length - 1 ? '1px solid #e5e7eb' : 'none'
                          }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: '1rem'
                            }}>
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem'
                              }}>
                                <div style={{
                                  background: '#10b981',
                                  color: 'white',
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.9rem',
                                  fontWeight: '600'
                                }}>
                                  {index + 1}
                                </div>
                                <div>
                                  <h5 style={{
                                    color: '#1f2937',
                                    margin: '0 0 0.25rem 0',
                                    fontSize: '1rem',
                                    fontWeight: '600'
                                  }}>
                                    {chapter.title}
                                  </h5>
                                  <div style={{
                                    display: 'flex',
                                    gap: '1rem',
                                    fontSize: '0.8rem',
                                    color: '#6b7280'
                                  }}>
                                    <span>📝 {chapter.word_count || 0} từ</span>
                                    <span>📄 {Math.max(1, Math.ceil((chapter.word_count || 0) / 400))} trang</span>
                                    <span>⏱️ {chapter.reading_time_minutes || 5} phút đọc</span>
                                  </div>
                                </div>
                              </div>
                              
                              {/* Action Buttons */}
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                {editingChapterId === chapter.id ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => saveChapterChanges(chapter.id)}
                                      style={{
                                        background: '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                    >
                                      <Save size={14} />
                                      Lưu
                                    </button>
                                    <button
                                      type="button"
                                      onClick={cancelEditChapter}
                                      style={{
                                        background: '#6b7280',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                    >
                                      <X size={14} />
                                      Hủy
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => startEditChapter(chapter)}
                                      style={{
                                        background: '#f59e0b',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                    >
                                      <Edit size={14} />
                                      Sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteChapter(chapter.id, chapter.title)}
                                      style={{
                                        background: '#ef4444',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                    >
                                      <Trash2 size={14} />
                                      Xóa
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Chapter Title & Pages - Editable */}
                            {editingChapterId === chapter.id && (
                              <div style={{ marginBottom: '1rem', display: 'grid', gap: '1rem' }}>
                                <div>
                                  <label style={{ 
                                    display: 'block', 
                                    fontSize: '0.9rem', 
                                    fontWeight: '500', 
                                    color: '#374151',
                                    marginBottom: '0.5rem'
                                  }}>
                                    Tiêu đề chapter:
                                  </label>
                                  <input
                                    type="text"
                                    value={editChapterData.title || ''}
                                    onChange={(e) => setEditChapterData({
                                      ...editChapterData,
                                      title: e.target.value
                                    })}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid #d1d5db',
                                      borderRadius: '4px',
                                      fontSize: '0.95rem'
                                    }}
                                  />
                                </div>
                                <div>
                                  <label style={{ 
                                    display: 'block', 
                                    fontSize: '0.9rem', 
                                    fontWeight: '500', 
                                    color: '#374151',
                                    marginBottom: '0.5rem'
                                  }}>
                                    Số trang:
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={Math.max(1, Math.ceil((editChapterData.content ? editChapterData.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0) / 400))}
                                    readOnly
                                    style={{
                                      width: '120px',
                                      padding: '8px 12px',
                                      border: '1px solid #d1d5db',
                                      borderRadius: '4px',
                                      fontSize: '0.95rem',
                                      backgroundColor: '#f9fafb',
                                      color: '#6b7280'
                                    }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Chapter Content - Editable */}
                            <div>
                              {editingChapterId === chapter.id ? (
                                <div>
                                  <label style={{ 
                                    display: 'block', 
                                    fontSize: '0.9rem', 
                                    fontWeight: '500', 
                                    color: '#374151',
                                    marginBottom: '0.5rem'
                                  }}>
                                    Nội dung chapter:
                                  </label>
                                  <textarea
                                    value={editChapterData.content || ''}
                                    onChange={(e) => setEditChapterData({
                                      ...editChapterData,
                                      content: e.target.value
                                    })}
                                    rows={8}
                                    style={{
                                      width: '100%',
                                      padding: '12px',
                                      border: '1px solid #d1d5db',
                                      borderRadius: '6px',
                                      fontSize: '0.95rem',
                                      lineHeight: '1.6',
                                      resize: 'vertical',
                                      fontFamily: 'inherit'
                                    }}
                                  />
                                </div>
                              ) : (
                                <div style={{
                                  color: '#374151',
                                  fontSize: '0.95rem',
                                  lineHeight: '1.6',
                                  background: '#f9fafb',
                                  padding: '1rem',
                                  borderRadius: '6px',
                                  border: '1px solid #e5e7eb',
                                  whiteSpace: 'pre-wrap'
                                }}>
                                  {chapter.content || 'Không có nội dung'}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

            <div style={{
              display: 'flex',
              gap: '1rem',
              marginTop: '2rem',
              justifyContent: 'flex-end'
            }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'white',
                  color: '#6b7280',
                  border: '1px solid #d1d5db',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: isLoading ? '#9ca3af' : '#3b82f6',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: '500'
                }}
              >
                {isLoading ? 'Đang cập nhật...' : (
                  <>
                    <Save size={16} />
                    Cập nhật
                  </>
                )}
              </button>
            </div>
          </div>
          </div>
          </form>
        </div>
      </div>
    );
  };

  // Categories Management Component
  const CategoriesManagement = () => {
    const [categories, setCategoriesLocal] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showBooksModal, setShowBooksModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [viewingCategory, setViewingCategory] = useState(null);
    const [categoryBooks, setCategoryBooks] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch categories khi component mount
    useEffect(() => {
      fetchAllCategories();

      // 🎯 LISTEN cho refresh event từ AdminDashboard
      const handleRefreshCategories = () => {
        console.log('📝 Categories refresh triggered from AdminDashboard');
        fetchAllCategories();
      };

      // Listen for custom event
      window.addEventListener('refreshCategories', handleRefreshCategories);

      // Also check localStorage for refresh trigger
      const checkForRefresh = () => {
        const refreshTrigger = localStorage.getItem('categoriesNeedRefresh');
        if (refreshTrigger) {
          const triggerTime = parseInt(refreshTrigger);
          const now = Date.now();
          // If refresh was triggered in last 5 seconds, refresh
          if (now - triggerTime < 5000) {
            console.log('📝 Categories refresh triggered from localStorage');
            fetchAllCategories();
            localStorage.removeItem('categoriesNeedRefresh');
          }
        }
      };

      const interval = setInterval(checkForRefresh, 1000);

      return () => {
        window.removeEventListener('refreshCategories', handleRefreshCategories);
        clearInterval(interval);
      };
    }, []);

    const fetchAllCategories = async () => {
      setLoading(true);
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/categories/index.php', {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data && Array.isArray(data.data)) {
            setCategoriesLocal(data.data);
          } else {
            console.error('Invalid categories data format:', data);
            setCategoriesLocal([]);
          }
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        setCategoriesLocal([]);
      } finally {
        setLoading(false);
      }
    };



    const handleDeleteCategory = async (categoryId, categoryName) => {
      if (!window.confirm(`Bạn có chắc chắn muốn xóa danh mục "${categoryName}"?`)) {
        return;
      }

      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/categories/delete.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ id: categoryId })
        });

        const data = await response.json();
        if (data.success) {
          setCategoriesLocal(categories.filter(cat => cat.id !== categoryId));
          alert('Xóa danh mục thành công!');
        } else {
          alert(data.message || 'Không thể xóa danh mục');
        }
      } catch (error) {
        console.error('Error deleting category:', error);
        alert('Lỗi khi xóa danh mục');
      }
    };

    const handleEditCategory = (category) => {
      setEditingCategory(category);
      setShowEditModal(true);
    };

    const handleViewBooks = async (category) => {
      setViewingCategory(category);
      setShowBooksModal(true);
      
      try {
        // Try multiple API endpoints to get books
        let booksArray = [];
        
        // First try the standard books API
        try {
          const response1 = await fetch('http://localhost/webdocsach/backend/api/books/index.php', {
            method: 'GET',
            headers: { 'Origin': 'http://localhost:5177' }
          });
          
          if (response1.ok) {
            const data1 = await response1.json();
            if (data1.success && data1.data && Array.isArray(data1.data)) {
              booksArray = data1.data;
            }
          }
        } catch (e) {
          console.log('Books API failed, trying frontend-data');
        }
        
        // If that fails, try frontend-data API
        if (booksArray.length === 0) {
          try {
            const response2 = await fetch('http://localhost/webdocsach/backend/api/system/frontend-data.php?endpoint=books', {
              method: 'GET',
              headers: { 'Origin': 'http://localhost:5177' }
            });
            
            if (response2.ok) {
              const data2 = await response2.json();
              if (data2.success && data2.data && data2.data.books && Array.isArray(data2.data.books)) {
                booksArray = data2.data.books;
              }
            }
          } catch (e) {
            console.log('Frontend-data API also failed');
          }
        }
        
        console.log('Final books array:', booksArray);
        console.log('Looking for category:', category.name);
        
        if (booksArray.length > 0) {
          // Filter books by category name with flexible matching
          const filteredBooks = booksArray.filter(book => {
            if (!book.categories) {
              return false;
            }
            
            // Split categories by comma and check if any matches
            const bookCategories = book.categories.split(',').map(cat => cat.trim().toLowerCase());
            const categoryName = category.name.toLowerCase().trim();
            
            // Create exact matching for categories
            const isMatch = (() => {
              // Special handling for "Phát triển bản thân"
              if (category.name === 'Phát triển bản thân') {
                const personalDevVariants = [
                  'phát triển bản thân',
                  'phát tri?n b?n thân'
                ];
                return bookCategories.some(cat => 
                  personalDevVariants.includes(cat) ||
                  cat.includes('phát tri')
                );
              }
              
              // Special handling for "Khoa học – công nghệ"
              if (category.name === 'Khoa học – công nghệ') {
                const scienceTechVariants = [
                  'khoa học – công nghệ',
                  'khoa h?c ? công ngh?',
                  'khoa học - công nghệ'
                ];
                return bookCategories.some(cat => scienceTechVariants.includes(cat));
              }
              
              // For other categories, check if any book category matches exactly
              return bookCategories.includes(categoryName);
            })();
            
            if (isMatch) {
              console.log('MATCH:', book.title, 'with categories:', book.categories);
            }
            
            return isMatch;
          });
          
          console.log('Filtered books count:', filteredBooks.length);
          setCategoryBooks(filteredBooks);
        } else {
          console.log('No books found in API response');
          setCategoryBooks([]);
        }
        
      } catch (error) {
        console.error('Error fetching books for category:', error);
        setCategoryBooks([]);
      }
    };

    const handleToggleCategoryStatus = async (categoryId, currentStatus) => {
      try {
        // Find the category to get its current data
        const category = categories.find(cat => cat.id === categoryId);
        if (!category) return;

        const response = await fetch('http://localhost/webdocsach/backend/api/categories/update.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ 
            id: categoryId,
            name: category.name,
            description: category.description,
            is_active: currentStatus === 1 ? 0 : 1
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Update local state
            setCategoriesLocal(categories.map(cat =>
              cat.id === categoryId
                ? { ...cat, is_active: currentStatus === 1 ? 0 : 1 }
                : cat
            ));
          }
        }
      } catch (error) {
        console.error('Error toggling category status:', error);
      }
    };

    // Filter categories dựa trên search term
    const filteredCategories = categories.filter(category =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (category.description && category.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );



    return (
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem' 
        }}>
          <div>
            <h2 style={{ 
              color: '#1f2937', 
              margin: '0 0 0.5rem 0',
              fontSize: '2rem',
              fontWeight: '700'
            }}>Quản lý Danh mục</h2>
            <p style={{ 
              color: '#6b7280', 
              margin: 0,
              fontSize: '1rem'
            }}>Quản lý các thể loại sách trong hệ thống</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '1rem',
              fontWeight: '500',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}
          >
            <Plus size={20} />
            Thêm danh mục
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ position: 'relative', maxWidth: '400px' }}>
            <Search 
              size={20} 
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#6b7280'
              }}
            />
            <input
              type="text"
              placeholder="Tìm kiếm danh mục..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 12px 12px 44px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>
        </div>

        {/* Stats */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {categories.length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tổng danh mục
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {stats.totalBooks?.toLocaleString() || 0}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tổng sách
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {categories.filter(cat => cat.is_active === 1).length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Đang hoạt động
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {categories.filter(cat => cat.is_active === 0).length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tạm dừng
            </p>
          </div>
        </div>

        {/* Categories Table */}
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          {filteredCategories.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}>
              <Tags size={48} style={{ color: '#9ca3af', margin: '0 auto 1rem' }} />
              <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>
                {searchTerm ? 'Không tìm thấy danh mục nào' : 'Chưa có danh mục nào'}
              </p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#374151' }}>
                    Tên danh mục
                  </th>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#374151' }}>
                    Mô tả
                  </th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600', color: '#374151' }}>
                    Số sách
                  </th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600', color: '#374151' }}>
                    Trạng thái
                  </th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600', color: '#374151' }}>
                    Ngày tạo
                  </th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600', color: '#374151' }}>
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category, index) => (
                  <tr 
                    key={category.id} 
                    style={{ 
                      borderBottom: '1px solid #e5e7eb',
                      backgroundColor: index % 2 === 0 ? 'white' : '#f9fafb'
                    }}
                  >
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: '500', color: '#1f2937' }}>
                        {category.name}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        ID: {category.id}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ color: '#374151', maxWidth: '300px' }}>
                        {category.description || 'Chưa có mô tả'}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        background: '#f3f4f6',
                        color: '#374151',
                        fontSize: '0.875rem',
                        fontWeight: '500'
                      }}>
                        <BookOpen size={14} />
                        {category.book_count || 0}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => handleToggleCategoryStatus(category.id, category.is_active)}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '20px',
                          border: 'none',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          background: category.is_active === 1 ? '#dcfce7' : '#fef2f2',
                          color: category.is_active === 1 ? '#16a34a' : '#dc2626'
                        }}
                      >
                        {category.is_active === 1 ? 'Hoạt động' : 'Tạm dừng'}
                      </button>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
                      {category.created_at_formatted || new Date(category.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button
                          onClick={() => handleViewBooks(category)}
                          style={{
                            background: '#10b981',
                            color: 'white',
                            border: 'none',
                            padding: '8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Xem sách"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleEditCategory(category)}
                          style={{
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            padding: '8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Chỉnh sửa"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id, category.name)}
                          style={{
                            background: '#dc2626',
                            color: 'white',
                            border: 'none',
                            padding: '8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Xóa"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Add Category Modal */}
        <CategoryFormModal
          show={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={(newCategory) => {
            setCategoriesLocal([newCategory, ...categories]);
            setShowAddModal(false);
          }}
        />

        {/* Edit Category Modal */}
        <CategoryFormModal
          show={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingCategory(null);
          }}
          editingCategory={editingCategory}
          onSuccess={(updatedCategory) => {
            setCategoriesLocal(categories.map(cat =>
              cat.id === updatedCategory.id ? updatedCategory : cat
            ));
            setShowEditModal(false);
            setEditingCategory(null);
          }}
        />

        {/* View Books Modal */}
        <CategoryBooksModal
          show={showBooksModal}
          onClose={() => {
            setShowBooksModal(false);
            setViewingCategory(null);
            setCategoryBooks([]);
          }}
          category={viewingCategory}
          books={categoryBooks}
        />
      </div>
    );
  };

  // Users Management Component
  const UsersManagement = () => {
    const [users, setUsersLocal] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch users khi component mount
    useEffect(() => {
      fetchAllUsers();
    }, []);

    const fetchAllUsers = async () => {
      setLoading(true);
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/system/frontend-data.php?endpoint=users', {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data && Array.isArray(data.data.users)) {
            setUsersLocal(data.data.users);
          } else {
            console.error('Invalid users data format:', data);
            setUsersLocal([]);
          }
        }
      } catch (error) {
        console.error('Error fetching users:', error);
        setUsersLocal([]);
      } finally {
        setLoading(false);
      }
    };

    const handleToggleUserStatus = async (userId, currentStatus) => {
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/users/toggle-status.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ user_id: userId })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Thông báo thành công
            const statusText = data.new_status === 'active' ? 'kích hoạt' : 'khóa';
            alert(`Đã ${statusText} người dùng ${data.user} thành công!`);
            
            fetchAllUsers(); // Reload users
            fetchDashboardStats(); // Update stats
          } else {
            alert('Lỗi: ' + (data.error || 'Không thể cập nhật trạng thái'));
          }
        } else {
          alert('Lỗi kết nối với server!');
        }
      } catch (error) {
        console.error('Error toggling user status:', error);
        alert('Lỗi kết nối!');
      }
    };

    const handleUserAdded = () => {
      fetchAllUsers(); // Reload users list
      fetchDashboardStats(); // Update stats
      setShowAddUserModal(false); // Close modal
    };

    const handleDeleteUser = async (userId) => {
      if (!confirm('Bạn có chắc chắn muốn xóa người dùng này?')) return;
      
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/users/delete.php', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ user_id: userId })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            alert(`Đã xóa người dùng ${data.deleted_user} thành công!`);
            setUsersLocal(safeUsers.filter(user => user.id !== userId));
            fetchDashboardStats(); // Update stats
          } else {
            alert('Lỗi: ' + (data.error || 'Không thể xóa người dùng'));
          }
        } else {
          alert('Lỗi kết nối với server!');
        }
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Lỗi kết nối!');
      }
    };

    // Đảm bảo users luôn là array trước khi filter
    const safeUsers = Array.isArray(users) ? users : [];
    const filteredUsers = safeUsers.filter(user => 
      (user.username && user.username.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.full_name && user.full_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const getRoleColor = (role) => {
      switch(role) {
        case 'admin': return '#dc2626';
        case 'user': return '#059669';
        default: return '#6b7280';
      }
    };

    const getRoleText = (role) => {
      switch(role) {
        case 'admin': return 'Quản trị viên';
        case 'user': return 'Người dùng';
        default: return role;
      }
    };

    return (
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem' 
        }}>
          <div>
            <h2 style={{ 
              color: '#1f2937', 
              margin: '0 0 0.5rem 0',
              fontSize: '2rem',
              fontWeight: '700'
            }}>Quản lý Người dùng</h2>
            <p style={{ 
              color: '#6b7280', 
              margin: 0,
              fontSize: '1.1rem',
              fontWeight: '500'
            }}>Quản lý tài khoản và phân quyền người dùng</p>
          </div>
          <button
            onClick={() => setShowAddUserModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              fontSize: '14px',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
            }}
          >
            <UserPlus size={16} />
            Thêm người dùng
          </button>
        </div>

        {/* Search Bar */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            position: 'relative'
          }}>
            <Search 
              size={20} 
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#6b7280'
              }}
            />
            <input
              type="text"
              placeholder="Tìm kiếm người dùng theo tên, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 12px 12px 44px',
                background: '#f9fafb',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                color: '#1f2937',
                fontSize: '1rem',
                fontWeight: '500'
              }}
            />
          </div>
        </div>

        {/* Users Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {filteredUsers.length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Tổng số người dùng
            </p>
          </div>
          
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {safeUsers.filter(user => user.is_active == 1).length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Đang hoạt động
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {safeUsers.filter(user => user.role === 'admin').length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Quản trị viên
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1f2937', margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: '700' }}>
              {safeUsers.filter(user => user.is_active == 0).length}
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontWeight: '500' }}>
              Bị khóa
            </p>
          </div>
        </div>

        {/* Users List */}
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '400px',
            color: '#6b7280'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #d1d5db',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ marginLeft: '1rem', fontWeight: '500' }}>Đang tải danh sách người dùng...</span>
          </div>
        ) : (
          <div style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            {/* Table Header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '80px 1fr 200px 150px 120px 120px 150px',
              gap: '1rem',
              padding: '1rem',
              background: '#f9fafb',
              borderBottom: '1px solid #e5e7eb',
              fontWeight: '700',
              color: '#1f2937'
            }}>
              <div>Avatar</div>
              <div>Tên người dùng</div>
              <div>Email</div>
              <div>Vai trò</div>
              <div>Trạng thái</div>
              <div>Ngày tham gia</div>
              <div>Thao tác</div>
            </div>

            {/* Table Body */}
            {filteredUsers.length === 0 ? (
              <div style={{
                padding: '2rem',
                textAlign: 'center',
                color: '#6b7280',
                fontWeight: '600'
              }}>
                {searchTerm ? 'Không tìm thấy người dùng nào phù hợp' : 'Chưa có người dùng nào trong hệ thống'}
              </div>
            ) : (
              filteredUsers.map((user, index) => (
                <div key={`user-${user.id}-${index}`} style={{
                  display: 'grid',
                  gridTemplateColumns: '80px 1fr 200px 150px 120px 120px 150px',
                  gap: '1rem',
                  padding: '1rem',
                  borderBottom: index < filteredUsers.length - 1 ? '1px solid #e5e7eb' : 'none',
                  alignItems: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f9fafb';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}>
                  {/* Avatar */}
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '1.5rem',
                    fontWeight: '700'
                  }}>
                    {user.username ? user.username.charAt(0).toUpperCase() : '?'}
                  </div>

                  {/* User Info */}
                  <div>
                    <h4 style={{
                      color: '#1f2937',
                      margin: '0 0 0.25rem 0',
                      fontSize: '1rem',
                      fontWeight: '700'
                    }}>{user.full_name || user.username}</h4>
                    <p style={{
                      color: '#6b7280',
                      margin: 0,
                      fontSize: '0.8rem',
                      fontWeight: '500'
                    }}>@{user.username}</p>
                  </div>

                  {/* Email */}
                  <div style={{
                    color: '#1f2937',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>{user.email}</div>

                  {/* Role */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center'
                  }}>
                    <span style={{
                      background: getRoleColor(user.role),
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: '600'
                    }}>
                      {getRoleText(user.role)}
                    </span>
                  </div>

                  {/* Status */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: user.is_active == 1 ? '#10b981' : '#ef4444'
                    }}></div>
                    <span style={{
                      color: '#1f2937',
                      fontSize: '0.9rem',
                      fontWeight: '500'
                    }}>
                      {user.is_active == 1 ? 'Hoạt động' : 'Bị khóa'}
                    </span>
                  </div>

                  {/* Join Date */}
                  <div style={{
                    color: '#1f2937',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}>
                    {user.created_at ? new Date(user.created_at).toLocaleDateString('vi-VN') : 'N/A'}
                  </div>

                  {/* Actions */}
                  <div style={{
                    display: 'flex',
                    gap: '0.5rem'
                  }}>
                    <button
                      onClick={() => {
                        setEditingUser(user);
                        setShowEditModal(true);
                      }}
                      style={{
                        background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      <Edit size={14} />
                    </button>
                    
                    <button
                      onClick={() => handleToggleUserStatus(user.id, user.is_active)}
                      style={{
                        background: user.is_active 
                          ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                          : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      {user.is_active == 1 ? <Shield size={14} /> : <Users size={14} />}
                    </button>
                    
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      style={{
                        background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Add/Edit User Modals */}
        {/* Modal thêm người dùng */}
        {showAddUserModal && (
          <SimpleAddUserModal 
            onClose={() => setShowAddUserModal(false)} 
            onUserAdded={handleUserAdded}
          />
        )}
        
        {showEditModal && editingUser && (
          <EditUserModal 
            user={editingUser}
            onClose={() => {
              setShowEditModal(false);
              setEditingUser(null);
            }}
            onUserUpdated={() => {
              fetchAllUsers();
              fetchDashboardStats();
              setShowEditModal(false);
              setEditingUser(null);
            }}
          />
        )}
      </div>
    );
  };  // Comments Management Component
  const CommentsManagement = () => {
    const [booksWithComments, setBooksWithComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedBook, setSelectedBook] = useState(null);
    const [bookComments, setBookComments] = useState([]);
    const [commentsLoading, setCommentsLoading] = useState(false);
    const [showCommentsModal, setShowCommentsModal] = useState(false);
    const [lastRefresh, setLastRefresh] = useState(Date.now());

    // Fetch books with comments when component mounts
    useEffect(() => {
      fetchBooksWithComments();
    }, []);

    // Auto-refresh every 15 seconds to get new comments
    useEffect(() => {
      const interval = setInterval(() => {
        fetchBooksWithComments(true); // Silent refresh
      }, 15000); // 15 seconds

      return () => clearInterval(interval);
    }, []);

    // Refresh when user focuses on window (in case they commented from another tab)
    useEffect(() => {
      const handleFocus = () => {
        fetchBooksWithComments(true); // Silent refresh
      };

      window.addEventListener('focus', handleFocus);
      return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const fetchBooksWithComments = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/books/with-comments.php', {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data && Array.isArray(data.data.books)) {
            setBooksWithComments(data.data.books);
            setLastRefresh(Date.now());
          } else {
            console.error('Invalid books data format:', data);
            if (!silent) setBooksWithComments([]);
          }
        }
      } catch (error) {
        console.error('Error fetching books with comments:', error);
        if (!silent) setBooksWithComments([]);
      } finally {
        if (!silent) setLoading(false);
      }
    };

    const fetchBookComments = async (bookId) => {
      setCommentsLoading(true);
      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/books/comments.php?book_id=${bookId}&admin=1`, {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setBookComments(data.data.comments);
            setSelectedBook(data.data.book);
            setShowCommentsModal(true);
          } else {
            console.error('Invalid comments data format:', data);
            alert('Lỗi: ' + (data.error || 'Không thể tải bình luận'));
          }
        }
      } catch (error) {
        console.error('Error fetching book comments:', error);
        alert('Lỗi kết nối!');
      } finally {
        setCommentsLoading(false);
      }
    };

    // Approve comment function
    const handleApproveComment = async (commentId) => {
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/admin/comments.php', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ id: commentId, status: 'approved' })
        });

        const result = await response.json();
        if (result.success) {
          alert('Đã duyệt thành công!');
          // Refresh both lists
          await fetchBooksWithComments();
          if (selectedBook) {
            await fetchBookComments(selectedBook.id);
          }
        } else {
          alert('Lỗi: ' + result.message);
        }
      } catch (error) {
        console.error('Error approving comment:', error);
        alert('Lỗi kết nối!');
      }
    };

    // Reject comment function  
    const handleRejectComment = async (commentId) => {
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/admin/comments.php', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ id: commentId, status: 'rejected' })
        });

        const result = await response.json();
        if (result.success) {
          alert('Đã từ chối thành công!');
          // Refresh both lists
          await fetchBooksWithComments();
          if (selectedBook) {
            await fetchBookComments(selectedBook.id);
          }
        } else {
          alert('Lỗi: ' + result.message);
        }
      } catch (error) {
        console.error('Error rejecting comment:', error);
        alert('Lỗi kết nối!');
      }
    };

    const handleDeleteComment = async (commentId) => {
      if (!confirm('Bạn có chắc chắn muốn xóa bình luận này?')) return;
      
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/comments/delete.php', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ comment_id: commentId })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            alert('Đã xóa bình luận thành công!');
            // Refresh both lists
            await fetchBooksWithComments();
            if (selectedBook) {
              await fetchBookComments(selectedBook.id);
            }
            fetchDashboardStats(); // Update stats
          } else {
            alert('Lỗi: ' + (data.error || 'Không thể xóa bình luận'));
          }
        } else {
          alert('Lỗi kết nối với server!');
        }
      } catch (error) {
        console.error('Error deleting comment:', error);
        alert('Lỗi kết nối!');
      }
    };

    // Filter books based on search term
    const filteredBooks = booksWithComments.filter(book => {
      return book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
             book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
             (book.categories && book.categories.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    const getStatusColor = (status) => {
      switch(status) {
        case 'approved': return '#10b981';
        case 'pending': return '#f59e0b';
        case 'rejected': return '#ef4444';
        default: return '#6b7280';
      }
    };

    const getStatusText = (status) => {
      switch(status) {
        case 'approved': return 'Đã duyệt';
        case 'pending': return 'Chờ duyệt';
        case 'rejected': return 'Từ chối';
        default: return status;
      }
    };

    return (
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem' 
        }}>
          <div>
            <h2 style={{ 
              color: '#1f2937', 
              margin: '0 0 0.5rem 0',
              fontSize: '2rem',
              fontWeight: '700'
            }}>Quản lý Bình luận</h2>
            <p style={{ 
              color: '#6b7280', 
              margin: 0,
              fontSize: '1.1rem',
              fontWeight: '500'
            }}>Xem sách có bình luận và quản lý bình luận</p>
          </div>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '8px 12px',
            background: '#f0f9ff',
            borderRadius: '8px',
            border: '1px solid #0ea5e9'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }}></div>
            <span style={{
              color: '#0369a1',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              Cập nhật: {new Date(lastRefresh).toLocaleTimeString('vi-VN')}
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{
              position: 'relative',
              flex: 1
            }}>
              <Search 
                size={20} 
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#6b7280'
                }}
              />
              <input
                type="text"
                placeholder="Tìm kiếm sách theo tên, tác giả, thể loại..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 12px 12px 44px',
                  background: '#f9fafb',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  color: '#1f2937',
                  fontSize: '1rem',
                  fontWeight: '500'
                }}
              />
            </div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '8px 12px',
              background: '#f0f9ff',
              borderRadius: '8px',
              border: '1px solid #0ea5e9'
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }}></div>
              <span style={{
                color: '#0369a1',
                fontSize: '0.85rem',
                fontWeight: '500'
              }}>
                Tự động cập nhật mỗi 15s
              </span>
            </div>
          </div>
        </div>

        {/* Books List */}
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '400px',
            color: '#6b7280'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #d1d5db',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ marginLeft: '1rem', fontWeight: '500' }}>Đang tải danh sách sách có bình luận...</span>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
            gap: '1.5rem'
          }}>
            {filteredBooks.length === 0 ? (
              <div style={{
                gridColumn: '1 / -1',
                padding: '3rem',
                textAlign: 'center',
                color: '#6b7280',
                background: 'white',
                borderRadius: '12px',
                border: '1px solid #e5e7eb'
              }}>
                <BookOpen size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <h3 style={{ margin: '0 0 0.5rem 0' }}>
                  {searchTerm ? 'Không tìm thấy sách nào phù hợp' : 'Chưa có sách nào có bình luận'}
                </h3>
                <p style={{ margin: 0, opacity: 0.7 }}>
                  {searchTerm ? 'Thử tìm kiếm với từ khóa khác' : 'Các bình luận sẽ hiển thị ở đây khi có người dùng bình luận'}
                </p>
              </div>
            ) : (
              filteredBooks.map((book) => (
                <div key={book.id} style={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                }}>
                  {/* Book Header */}
                  <div style={{
                    padding: '1.5rem',
                    borderBottom: '1px solid #e5e7eb'
                  }}>
                    <div style={{
                      display: 'flex',
                      gap: '1rem',
                      alignItems: 'flex-start'
                    }}>
                      <div style={{
                        width: '60px',
                        height: '80px',
                        background: '#f3f4f6',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {book.cover_image ? (
                          <img 
                            src={book.cover_image} 
                            alt={book.title}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              borderRadius: '8px'
                            }}
                          />
                        ) : (
                          <BookOpen size={24} style={{ color: '#6b7280' }} />
                        )}
                      </div>
                      
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{
                          color: '#1f2937',
                          margin: '0 0 0.5rem 0',
                          fontSize: '1.1rem',
                          fontWeight: '600',
                          lineHeight: '1.4',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}>{book.title}</h3>
                        
                        <p style={{
                          color: '#6b7280',
                          margin: '0 0 0.5rem 0',
                          fontSize: '0.9rem'
                        }}>Tác giả: {book.author}</p>
                        
                        {book.categories && (
                          <p style={{
                            color: '#3b82f6',
                            margin: '0 0 0.5rem 0',
                            fontSize: '0.8rem',
                            fontWeight: '500'
                          }}>📚 {book.categories}</p>
                        )}
                        
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.5rem'
                        }}>
                          <span style={{
                            background: book.is_active ? '#dcfce7' : '#fef2f2',
                            color: book.is_active ? '#15803d' : '#dc2626',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: '500'
                          }}>
                            {book.is_active ? 'Hoạt động' : 'Tạm dừng'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Comments Stats */}
                  <div style={{
                    padding: '1rem 1.5rem',
                    background: '#f9fafb'
                  }}>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '0.5rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#1f2937',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.total_comments}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Tổng</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#f59e0b',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.pending_comments}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Chờ duyệt</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#10b981',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.approved_comments}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Đã duyệt</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#ef4444',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.rejected_comments}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Từ chối</div>
                      </div>
                    </div>

                    <button
                      onClick={() => fetchBookComments(book.id)}
                      disabled={commentsLoading}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: commentsLoading ? 'not-allowed' : 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        if (!commentsLoading) {
                          e.target.style.background = 'linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!commentsLoading) {
                          e.target.style.background = 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)';
                        }
                      }}
                    >
                      {commentsLoading ? (
                        <>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid rgba(255,255,255,0.3)',
                            borderTop: '2px solid white',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite'
                          }}></div>
                          Đang tải...
                        </>
                      ) : (
                        <>
                          <MessageSquare size={16} />
                          Xem bình luận ({book.total_comments})
                        </>
                      )}
                    </button>

                    {book.latest_comment_date && (
                      <p style={{
                        color: '#6b7280',
                        fontSize: '0.75rem',
                        margin: '0.5rem 0 0 0',
                        textAlign: 'center'
                      }}>
                        Bình luận mới nhất: {new Date(book.latest_comment_date).toLocaleDateString('vi-VN')}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Comments Modal */}
        {showCommentsModal && selectedBook && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '2rem',
              width: '90%',
              maxWidth: '900px',
              maxHeight: '85vh',
              overflow: 'hidden',
              boxShadow: '0 20px 25px rgba(0,0,0,0.15)',
              border: '1px solid rgba(0,0,0,0.1)'
            }}>
              {/* Modal Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '2rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid #e5e7eb'
              }}>
                <div>
                  <h2 style={{
                    color: '#1f2937',
                    margin: 0,
                    fontSize: '1.5rem',
                    fontWeight: '600'
                  }}>
                    Bình luận: {selectedBook.title}
                  </h2>
                  <p style={{
                    color: '#6b7280',
                    margin: '0.5rem 0 0 0',
                    fontSize: '0.9rem'
                  }}>
                    Tác giả: {selectedBook.author} • Tổng cộng: {bookComments.length} bình luận
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowCommentsModal(false);
                    setSelectedBook(null);
                    setBookComments([]);
                  }}
                  style={{
                    background: '#f3f4f6',
                    color: '#6b7280',
                    border: 'none',
                    borderRadius: '8px',
                    width: '40px',
                    height: '40px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Comments List */}
              <div style={{
                maxHeight: '65vh',
                overflowY: 'auto',
                padding: '0 0.5rem'
              }}>
                {bookComments.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '3rem',
                    color: '#9ca3af'
                  }}>
                    <MessageSquare size={48} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#d1d5db' }} />
                    <p style={{ fontSize: '1.1rem', margin: 0 }}>
                      Chưa có bình luận nào cho sách này
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {bookComments.map((comment, index) => (
                      <div
                        key={comment.id}
                        style={{
                          background: '#f9fafb',
                          borderRadius: '12px',
                          padding: '1.5rem',
                          border: '1px solid #e5e7eb',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f3f4f6';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                        }}
                      >
                        {/* Comment Header */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '1rem'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem'
                          }}>
                            <div style={{
                              background: '#3b82f6',
                              color: 'white',
                              borderRadius: '50%',
                              width: '40px',
                              height: '40px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '600',
                              fontSize: '0.9rem'
                            }}>
                              {comment.user_name ? comment.user_name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <h4 style={{
                                color: '#1f2937',
                                margin: '0 0 0.25rem 0',
                                fontSize: '1rem',
                                fontWeight: '600'
                              }}>
                                {comment.user_name || 'Người dùng ẩn danh'}
                              </h4>
                              <p style={{
                                color: '#6b7280',
                                margin: 0,
                                fontSize: '0.8rem'
                              }}>
                                {comment.created_at ? (() => {
                                  const date = new Date(comment.created_at);
                                  const dateStr = date.toLocaleDateString('vi-VN', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  });
                                  const timeStr = date.toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  });
                                  return `${timeStr} ${dateStr}`;
                                })() : 'N/A'} • ID: {comment.id}
                              </p>
                            </div>
                          </div>
                          
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}>
                            <span style={{
                              background: getStatusColor(comment.status),
                              color: 'white',
                              padding: '4px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '600'
                            }}>
                              {getStatusText(comment.status)}
                            </span>
                          </div>
                        </div>

                        {/* Comment Content */}
                        <div style={{
                          background: 'white',
                          borderRadius: '8px',
                          padding: '1rem',
                          marginBottom: '1rem',
                          border: '1px solid #e5e7eb'
                        }}>
                          <p style={{
                            color: '#1f2937',
                            margin: 0,
                            fontSize: '0.95rem',
                            lineHeight: '1.6'
                          }}>
                            {comment.comment_text || comment.content || 'Không có nội dung'}
                          </p>
                        </div>

                        {/* Comment Actions */}
                        <div style={{
                          display: 'flex',
                          gap: '0.5rem',
                          justifyContent: 'flex-end'
                        }}>
                          {comment.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApproveComment(comment.id)}
                                style={{
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                  color: 'white',
                                  border: 'none',
                                  padding: '8px 16px',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  transition: 'all 0.3s ease',
                                  fontSize: '0.85rem',
                                  fontWeight: '500',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem'
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = 'scale(1)';
                                }}
                              >
                                ✅ Duyệt
                              </button>
                              
                              <button
                                onClick={() => handleRejectComment(comment.id)}
                                style={{
                                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                                  color: 'white',
                                  border: 'none',
                                  padding: '8px 16px',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  transition: 'all 0.3s ease',
                                  fontSize: '0.85rem',
                                  fontWeight: '500',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem'
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = 'scale(1)';
                                }}
                              >
                                ❌ Từ chối
                              </button>
                            </>
                          )}
                          
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            style={{
                              background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                              color: 'white',
                              border: 'none',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.transform = 'scale(1.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.transform = 'scale(1)';
                            }}
                            title="Xóa bình luận"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Reviews Management Component
  const ReviewsManagement = () => {
    const [booksWithReviews, setBooksWithReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedBook, setSelectedBook] = useState(null);
    const [bookReviews, setBookReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [showReviewsModal, setShowReviewsModal] = useState(false);
    const [lastRefresh, setLastRefresh] = useState(Date.now());

    // Fetch books with reviews when component mounts
    useEffect(() => {
      fetchBooksWithReviews();
    }, []);

    // Auto-refresh every 15 seconds to get new reviews
    useEffect(() => {
      const interval = setInterval(() => {
        fetchBooksWithReviews(true); // Silent refresh
      }, 15000); // 15 seconds

      return () => clearInterval(interval);
    }, []);

    // Refresh when user focuses on window
    useEffect(() => {
      const handleFocus = () => {
        fetchBooksWithReviews(true); // Silent refresh
      };

      window.addEventListener('focus', handleFocus);
      return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const fetchBooksWithReviews = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/books/with-reviews.php', {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data && Array.isArray(data.data.books)) {
            setBooksWithReviews(data.data.books);
            setLastRefresh(Date.now());
          } else {
            console.error('Invalid books data format:', data);
            if (!silent) setBooksWithReviews([]);
          }
        }
      } catch (error) {
        console.error('Error fetching books with reviews:', error);
        if (!silent) setBooksWithReviews([]);
      } finally {
        if (!silent) setLoading(false);
      }
    };

    const fetchBookReviews = async (bookId) => {
      setReviewsLoading(true);
      try {
        const response = await fetch(`http://localhost/webdocsach/backend/api/books/reviews.php?book_id=${bookId}`, {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:5177'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setBookReviews(data.data.reviews);
            setSelectedBook(data.data.book);
            setShowReviewsModal(true);
          } else {
            console.error('Invalid reviews data format:', data);
            alert('Lỗi: ' + (data.error || 'Không thể tải đánh giá'));
          }
        }
      } catch (error) {
        console.error('Error fetching book reviews:', error);
        alert('Lỗi kết nối!');
      } finally {
        setReviewsLoading(false);
      }
    };

    // Delete review function
    const handleDeleteReview = async (reviewId) => {
      if (!confirm('Bạn có chắc chắn muốn xóa đánh giá này?')) return;
      
      try {
        const response = await fetch('http://localhost/webdocsach/backend/api/admin/reviews.php', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'http://localhost:5177'
          },
          body: JSON.stringify({ review_id: reviewId })
        });

        const data = await response.json();
        
        if (response.ok && data.success) {
          alert('Đánh giá đã được xóa thành công!');
          // Refresh both lists
          await fetchBooksWithReviews();
          if (selectedBook) {
            await fetchBookReviews(selectedBook.id);
          }
          fetchDashboardStats(); // Update stats
        } else {
          alert(data.message || 'Không thể xóa đánh giá');
        }
      } catch (error) {
        console.error('Error deleting review:', error);
        alert('Lỗi kết nối khi xóa đánh giá');
      }
    };

    // Filter books based on search term
    const filteredBooks = booksWithReviews.filter(book => {
      return book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
             book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
             (book.categories && book.categories.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    // Render stars
    const renderStars = (rating, size = 16) => {
      return [...Array(5)].map((_, i) => (
        <Star
          key={i}
          size={size}
          style={{
            color: i < rating ? '#fbbf24' : '#d1d5db',
            fill: i < rating ? '#fbbf24' : 'none'
          }}
        />
      ));
    };

    return (
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem' 
        }}>
          <div>
            <h2 style={{ 
              color: '#1f2937', 
              margin: '0 0 0.5rem 0',
              fontSize: '2rem',
              fontWeight: '700'
            }}>Quản lý Đánh giá</h2>
            <p style={{ 
              color: '#6b7280', 
              margin: 0,
              fontSize: '1.1rem',
              fontWeight: '500'
            }}>Xem sách có đánh giá và quản lý đánh giá</p>
          </div>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '8px 12px',
            background: '#f0f9ff',
            borderRadius: '8px',
            border: '1px solid #0ea5e9'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }}></div>
            <span style={{
              color: '#0369a1',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              Cập nhật: {new Date(lastRefresh).toLocaleTimeString('vi-VN')}
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{
              position: 'relative',
              flex: 1
            }}>
              <Search 
                size={20} 
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#6b7280'
                }}
              />
              <input
                type="text"
                placeholder="Tìm kiếm sách theo tên, tác giả, thể loại..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 12px 12px 44px',
                  background: '#f9fafb',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  color: '#1f2937',
                  fontSize: '1rem',
                  fontWeight: '500'
                }}
              />
            </div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '8px 12px',
              background: '#f0f9ff',
              borderRadius: '8px',
              border: '1px solid #0ea5e9'
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }}></div>
              <span style={{
                color: '#0369a1',
                fontSize: '0.85rem',
                fontWeight: '500'
              }}>
                Tự động cập nhật mỗi 15s
              </span>
            </div>
          </div>
        </div>

        {/* Books List */}
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '400px',
            color: '#6b7280'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #d1d5db',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ marginLeft: '1rem', fontWeight: '500' }}>Đang tải danh sách sách có đánh giá...</span>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
            gap: '1.5rem'
          }}>
            {filteredBooks.length === 0 ? (
              <div style={{
                gridColumn: '1 / -1',
                padding: '3rem',
                textAlign: 'center',
                color: '#6b7280',
                background: 'white',
                borderRadius: '12px',
                border: '1px solid #e5e7eb'
              }}>
                <Star size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <h3 style={{ margin: '0 0 0.5rem 0' }}>
                  {searchTerm ? 'Không tìm thấy sách nào phù hợp' : 'Chưa có sách nào có đánh giá'}
                </h3>
                <p style={{ margin: 0, opacity: 0.7 }}>
                  {searchTerm ? 'Thử tìm kiếm với từ khóa khác' : 'Các đánh giá sẽ hiển thị ở đây khi có người dùng đánh giá'}
                </p>
              </div>
            ) : (
              filteredBooks.map((book) => (
                <div key={book.id} style={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                }}>
                  {/* Book Header */}
                  <div style={{
                    padding: '1.5rem',
                    borderBottom: '1px solid #e5e7eb'
                  }}>
                    <div style={{
                      display: 'flex',
                      gap: '1rem',
                      alignItems: 'flex-start'
                    }}>
                      <div style={{
                        width: '60px',
                        height: '80px',
                        background: '#f3f4f6',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {book.cover_image ? (
                          <img 
                            src={book.cover_image} 
                            alt={book.title}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              borderRadius: '8px'
                            }}
                          />
                        ) : (
                          <BookOpen size={24} style={{ color: '#6b7280' }} />
                        )}
                      </div>
                      
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{
                          color: '#1f2937',
                          margin: '0 0 0.5rem 0',
                          fontSize: '1.1rem',
                          fontWeight: '600',
                          lineHeight: '1.4',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}>{book.title}</h3>
                        
                        <p style={{
                          color: '#6b7280',
                          margin: '0 0 0.5rem 0',
                          fontSize: '0.9rem'
                        }}>Tác giả: {book.author}</p>
                        
                        {book.categories && (
                          <p style={{
                            color: '#3b82f6',
                            margin: '0 0 0.5rem 0',
                            fontSize: '0.8rem',
                            fontWeight: '500'
                          }}>📚 {book.categories}</p>
                        )}
                        
                        {/* Rating Display */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.5rem'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            {renderStars(Math.round(book.calculated_avg_rating))}
                          </div>
                          <span style={{
                            color: '#1f2937',
                            fontSize: '0.9rem',
                            fontWeight: '600'
                          }}>
                            {book.calculated_avg_rating || 0}/5
                          </span>
                          <span style={{
                            color: '#6b7280',
                            fontSize: '0.8rem'
                          }}>
                            ({book.total_reviews} đánh giá)
                          </span>
                        </div>
                        
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.5rem'
                        }}>
                          <span style={{
                            background: book.is_active ? '#dcfce7' : '#fef2f2',
                            color: book.is_active ? '#15803d' : '#dc2626',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: '500'
                          }}>
                            {book.is_active ? 'Hoạt động' : 'Tạm dừng'}
                          </span>
                          <span style={{
                            color: '#6b7280',
                            fontSize: '0.75rem'
                          }}>👁️ {book.total_views} lượt xem</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Reviews Stats */}
                  <div style={{
                    padding: '1rem 1.5rem',
                    background: '#f9fafb'
                  }}>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '0.5rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#1f2937',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.total_reviews}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Tổng</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#059669',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.good_reviews}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Tốt (4-5⭐)</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#d97706',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.average_reviews}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Trung bình (3⭐)</div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          color: '#dc2626',
                          fontSize: '1.2rem',
                          fontWeight: '700'
                        }}>{book.poor_reviews}</div>
                        <div style={{
                          color: '#6b7280',
                          fontSize: '0.7rem'
                        }}>Kém (1-2⭐)</div>
                      </div>
                    </div>

                    <button
                      onClick={() => fetchBookReviews(book.id)}
                      disabled={reviewsLoading}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: reviewsLoading ? 'not-allowed' : 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        if (!reviewsLoading) {
                          e.target.style.background = 'linear-gradient(135deg, #d97706 0%, #b45309 100%)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!reviewsLoading) {
                          e.target.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
                        }
                      }}
                    >
                      {reviewsLoading ? (
                        <>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid rgba(255,255,255,0.3)',
                            borderTop: '2px solid white',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite'
                          }}></div>
                          Đang tải...
                        </>
                      ) : (
                        <>
                          <Star size={16} />
                          Xem đánh giá ({book.total_reviews})
                        </>
                      )}
                    </button>

                    {book.latest_review_date && (
                      <p style={{
                        color: '#6b7280',
                        fontSize: '0.75rem',
                        margin: '0.5rem 0 0 0',
                        textAlign: 'center'
                      }}>
                        Đánh giá mới nhất: {new Date(book.latest_review_date).toLocaleDateString('vi-VN')}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}



        {/* Reviews Modal */}
        {showReviewsModal && selectedBook && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '2rem',
              width: '90%',
              maxWidth: '900px',
              maxHeight: '85vh',
              overflow: 'hidden',
              boxShadow: '0 20px 25px rgba(0,0,0,0.15)',
              border: '1px solid rgba(0,0,0,0.1)'
            }}>
              {/* Modal Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '2rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid #e5e7eb'
              }}>
                <div>
                  <h2 style={{
                    color: '#1f2937',
                    margin: 0,
                    fontSize: '1.5rem',
                    fontWeight: '600'
                  }}>
                    Đánh giá: {selectedBook.title}
                  </h2>
                  <p style={{
                    color: '#6b7280',
                    margin: '0.5rem 0 0 0',
                    fontSize: '0.9rem'
                  }}>
                    Tác giả: {selectedBook.author} • Tổng cộng: {bookReviews.length} đánh giá
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowReviewsModal(false);
                    setSelectedBook(null);
                    setBookReviews([]);
                  }}
                  style={{
                    background: '#f3f4f6',
                    color: '#6b7280',
                    border: 'none',
                    borderRadius: '8px',
                    width: '40px',
                    height: '40px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Reviews List */}
              <div style={{
                maxHeight: '65vh',
                overflowY: 'auto',
                padding: '0 0.5rem'
              }}>
                {bookReviews.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '3rem',
                    color: '#9ca3af'
                  }}>
                    <Star size={48} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#d1d5db' }} />
                    <p style={{ fontSize: '1.1rem', margin: 0 }}>
                      Chưa có đánh giá nào cho sách này
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {bookReviews.map((review, index) => (
                      <div
                        key={review.id}
                        style={{
                          background: '#f9fafb',
                          borderRadius: '12px',
                          padding: '1.5rem',
                          border: '1px solid #e5e7eb',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f3f4f6';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                        }}
                      >
                        {/* Review Header */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '1rem'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem'
                          }}>
                            <div style={{
                              background: '#f59e0b',
                              color: 'white',
                              borderRadius: '50%',
                              width: '40px',
                              height: '40px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '600',
                              fontSize: '0.9rem'
                            }}>
                              {review.user_name ? review.user_name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <h4 style={{
                                color: '#1f2937',
                                margin: '0 0 0.25rem 0',
                                fontSize: '1rem',
                                fontWeight: '600'
                              }}>
                                {review.user_name || 'Người dùng ẩn danh'}
                              </h4>
                              <p style={{
                                color: '#6b7280',
                                margin: 0,
                                fontSize: '0.8rem'
                              }}>
                                {review.created_at ? (() => {
                                  const date = new Date(review.created_at);
                                  const dateStr = date.toLocaleDateString('vi-VN', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  });
                                  const timeStr = date.toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  });
                                  return `${timeStr} ${dateStr}`;
                                })() : 'N/A'} • ID: {review.id}
                              </p>
                            </div>
                          </div>
                          
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              {renderStars(review.rating)}
                            </div>
                            <span style={{
                              color: '#1f2937',
                              fontSize: '0.9rem',
                              fontWeight: '600'
                            }}>
                              {review.rating}/5
                            </span>
                          </div>
                        </div>

                        {/* Review Content */}
                        {review.review_text && (
                          <div style={{
                            background: 'white',
                            borderRadius: '8px',
                            padding: '1rem',
                            marginBottom: '1rem',
                            border: '1px solid #e5e7eb'
                          }}>
                            <p style={{
                              color: '#1f2937',
                              margin: 0,
                              fontSize: '0.95rem',
                              lineHeight: '1.6'
                            }}>
                              {review.review_text}
                            </p>
                          </div>
                        )}

                        {/* Review Actions */}
                        <div style={{
                          display: 'flex',
                          gap: '0.5rem',
                          justifyContent: 'flex-end'
                        }}>
                          <button
                            onClick={() => handleDeleteReview(review.id)}
                            style={{
                              background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                              color: 'white',
                              border: 'none',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.transform = 'scale(1.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.transform = 'scale(1)';
                            }}
                            title="Xóa đánh giá"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render analytics content
  const renderAnalyticsContent = () => {
    return <ReportsAnalytics />;
  };

  // Render settings content
  const renderSettingsContent = () => {
    return <SystemSettings />;
  };

  return (
    <div className="dashboard-container" style={{
      minHeight: '100vh',
      background: '#f8fafc',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background decoration */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        right: '-10%',
        width: '40%',
        height: '40%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none'
      }}></div>
      
      <div style={{
        position: 'absolute',
        bottom: '-10%',
        left: '-10%',
        width: '30%',
        height: '30%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none'
      }}></div>

      {/* Navigation Sidebar */}
      <nav className="sidebar" style={{
        position: 'fixed',
        left: 0,
        top: '64px', // Bắt đầu từ dưới header
        width: '280px',
        height: 'calc(100vh - 64px)', // Trừ đi chiều cao header
        background: '#2d3748',
        borderRight: '1px solid #e5e7eb',
        zIndex: 50, // Thấp hơn header (100)
        display: 'flex',
        flexDirection: 'column',
        padding: '2rem 0',
        overflowY: 'auto', // Thêm scroll cho sidebar
        overflowX: 'hidden' // Ẩn scroll ngang
      }}>
        {/* Logo/Brand */}
        <div style={{
          padding: '0 2rem 2rem 2rem',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          marginBottom: '2rem'
        }}>
          <h1 style={{
            color: 'white',
            fontSize: '1.5rem',
            fontWeight: '700',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <BookOpen size={28} />
            BookMind AI
          </h1>
          <p style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: '0.9rem',
            margin: '0.5rem 0 0 0'
          }}>Dashboard Admin</p>
        </div>

        {/* Navigation Menu */}
        <div style={{ flex: 1, padding: '0 1rem' }}>
          {[
            { id: 'dashboard', icon: BarChart3, label: 'Bảng điều khiển' },
            { id: 'books', icon: BookOpen, label: 'Quản lý Sách' },
            { id: 'categories', icon: Tags, label: 'Quản lý Danh mục' },
            { id: 'users', icon: Users, label: 'Quản lý Người dùng' },
            { id: 'comments', icon: MessageSquare, label: 'Quản lý Bình luận' },
            { id: 'reviews', icon: Star, label: 'Quản lý Đánh giá' },
            { id: 'analytics', icon: PieChart, label: 'Phân tích & Báo cáo' },
            { id: 'settings', icon: Settings, label: 'Cài đặt' }
          ].map((item, index) => (
            <div
              key={`nav-${item.id}-${index}`}
              className="nav-item"
              onClick={() => setActiveMenu(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                margin: '0.5rem 0',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: activeMenu === item.id 
                  ? 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)'
                  : 'transparent',
                border: activeMenu === item.id 
                  ? '1px solid rgba(255,255,255,0.3)'
                  : '1px solid transparent',
                color: 'white'
              }}
              onMouseEnter={(e) => {
                if (activeMenu !== item.id) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateX(5px)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeMenu !== item.id) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.transform = 'translateX(0px)';
                }
              }}
            >
              <item.icon size={20} />
              <span style={{ fontWeight: '500' }}>{item.label}</span>
            </div>
          ))}
        </div>

      </nav>

      {/* Main Content */}
      <div className="main-content" style={{
        marginLeft: '280px',
        minHeight: '100vh',
        position: 'relative'
      }}>
        {/* Header */}
        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '2rem 3rem',
          background: 'white',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderBottom: '1px solid #e5e7eb',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}>
          <div className="header-left">
            <h1 className="page-title" style={{
              fontSize: '2.5rem',
              fontWeight: '800',
              margin: '0 0 0.5rem 0',
              color: '#1f2937',
              letterSpacing: '-0.03em'
            }}>Dashboard</h1>
            <p className="page-subtitle" style={{
              fontSize: '1.1rem',
              color: '#6b7280',
              margin: '0.75rem 0 0 0',
              fontWeight: '500'
            }}>Home / Dashboard</p>
          </div>
        </div>

        {/* Dynamic Content Based on Active Menu */}
        {renderContent()}
      </div>
    </div>
  );
};

// Add User Modal Component
const AddUserModal = ({ onClose, onUserAdded }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'user',
    phone: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/users/add.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          onUserAdded();
        } else {
          alert('Lỗi: ' + (data.message || 'Không thể thêm người dùng'));
        }
      }
    } catch (error) {
      console.error('Error adding user:', error);
      alert('Lỗi kết nối!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '16px',
        padding: '2rem',
        width: '90%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <h3 style={{ color: 'white', margin: 0, fontSize: '1.5rem' }}>
            Thêm người dùng mới
          </h3>
          <button 
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              padding: '0.5rem'
            }}
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tên đăng nhập *
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'white', color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập tên đăng nhập"
                />
              </div>

              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Họ và tên
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'white', color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập họ và tên"
                />
              </div>
            </div>

            <div>
              <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'white', color: '#1f2937',
                  fontSize: '1rem'
                }}
                placeholder="Nhập địa chỉ email"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'white', color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập mật khẩu"
                />
              </div>

              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'white', color: '#1f2937',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập số điện thoại"
                />
              </div>
            </div>

            <div>
              <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Vai trò
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'white', color: '#1f2937',
                  fontSize: '1rem'
                }}
              >
                <option value="user" style={{ background: '#1f2937', color: 'white' }}>Người dùng</option>
                <option value="admin" style={{ background: '#1f2937', color: 'white' }}>Quản trị viên</option>
              </select>
            </div>
          </div>

          <div style={{
            display: 'flex',
            gap: '1rem',
            marginTop: '2rem',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'white', color: '#1f2937',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                background: isLoading ? 'rgba(255,255,255,0.3)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isLoading ? 'Đang thêm...' : (
                <>
                  <Save size={16} />
                  Thêm người dùng
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit User Modal Component  
const EditUserModal = ({ user, onClose, onUserUpdated }) => {
  const [formData, setFormData] = useState({
    username: user.username || '',
    email: user.email || '',
    full_name: user.full_name || '',
    role: user.role || 'user',
    phone: user.phone || ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/users/edit.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({
          user_id: user.id,
          ...formData
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          onUserUpdated();
        } else {
          alert('Lỗi: ' + (data.message || 'Không thể cập nhật người dùng'));
        }
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Lỗi kết nối!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '2rem',
        width: '90%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px rgba(0,0,0,0.3)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <h3 style={{ color: '#1f2937', margin: 0, fontSize: '1.5rem' }}>
            Chỉnh sửa: {user.username}
          </h3>
          <button 
            onClick={onClose}
            style={{
              background: '#f3f4f6',
              border: 'none',
              color: '#6b7280',
              cursor: 'pointer',
              padding: '0.5rem',
              borderRadius: '8px'
            }}
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Tên đăng nhập *
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Họ và tên
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: 'white',
                  color: '#374151',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ color: '#374151', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Vai trò
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#1f2937',
                    fontSize: '1rem',
                    fontWeight: '500'
                  }}
                >
                  <option value="user" style={{ background: 'white', color: '#1f2937' }}>Người dùng</option>
                  <option value="admin" style={{ background: 'white', color: '#1f2937' }}>Quản trị viên</option>
                </select>
              </div>
            </div>
          </div>

          <div style={{
            display: 'flex',
            gap: '1rem',
            marginTop: '2rem',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'white', color: '#1f2937',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                background: isLoading ? 'rgba(255,255,255,0.3)' : 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isLoading ? 'Đang cập nhật...' : (
                <>
                  <Save size={16} />
                  Cập nhật
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Category Books Modal Component
const CategoryBooksModal = ({ show, onClose, category, books }) => {
  if (!show || !category) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '2rem',
        width: '90%',
        maxWidth: '800px',
        maxHeight: '80vh',
        overflow: 'hidden',
        boxShadow: '0 20px 25px rgba(0,0,0,0.15)',
        border: '1px solid rgba(0,0,0,0.1)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <div>
            <h2 style={{
              color: '#1f2937',
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: '600'
            }}>
              Sách thuộc danh mục: {category.name}
            </h2>
            <p style={{
              color: '#6b7280',
              margin: '0.5rem 0 0 0',
              fontSize: '0.9rem'
            }}>
              Tổng cộng: {books.length} cuốn sách
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f3f4f6',
              color: '#6b7280',
              border: 'none',
              borderRadius: '8px',
              width: '40px',
              height: '40px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{
          background: '#f9fafb',
          borderRadius: '12px',
          padding: '1rem',
          maxHeight: '60vh',
          overflowY: 'auto',
          border: '1px solid #e5e7eb'
        }}>
          {books.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '3rem',
              color: '#9ca3af'
            }}>
              <BookOpen size={48} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#d1d5db' }} />
              <p style={{ fontSize: '1.1rem', margin: 0 }}>
                Chưa có sách nào trong danh mục này
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {books.map((book, index) => (
                <div
                  key={book.id}
                  style={{
                    background: 'white',
                    borderRadius: '8px',
                    padding: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                  }}
                >
                  <div style={{
                    background: '#3b82f6',
                    borderRadius: '8px',
                    padding: '0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '40px',
                    height: '40px'
                  }}>
                    <BookOpen size={20} style={{ color: 'white' }} />
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <h4 style={{
                      color: '#1f2937',
                      margin: '0 0 0.25rem 0',
                      fontSize: '1rem',
                      fontWeight: '600'
                    }}>
                      {book.title}
                    </h4>
                    <p style={{
                      color: '#6b7280',
                      margin: '0 0 0.25rem 0',
                      fontSize: '0.875rem'
                    }}>
                      Tác giả: {book.author}
                    </p>
                    <p style={{
                      color: '#9ca3af',
                      margin: 0,
                      fontSize: '0.75rem'
                    }}>
                      ID: {book.id} • Lượt xem: {book.total_views || 0}
                    </p>
                  </div>

                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: '0.5rem'
                  }}>
                    {book.categories && (
                      <div style={{
                        background: 'rgba(59, 130, 246, 0.2)',
                        color: '#60a5fa',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        border: '1px solid #60a5fa',
                        maxWidth: '150px',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {book.categories}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Category Form Modal Component
const CategoryFormModal = ({ show, onClose, editingCategory, onSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    is_active: 1
  });

  // Reset form when modal opens/closes or editing category changes
  useEffect(() => {
    if (show) {
      if (editingCategory) {
        setFormData({
          name: editingCategory.name || '',
          description: editingCategory.description || '',
          is_active: editingCategory.is_active
        });
      } else {
        setFormData({
          name: '',
          description: '',
          is_active: 1
        });
      }
    }
  }, [show, editingCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Vui lòng nhập tên danh mục');
      return;
    }

    setIsLoading(true);
    try {
      const url = editingCategory 
        ? 'http://localhost/webdocsach/backend/api/categories/update.php'
        : 'http://localhost/webdocsach/backend/api/categories/create.php';
      
      const payload = editingCategory 
        ? { ...formData, id: editingCategory.id }
        : formData;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (data.success) {
        alert(editingCategory ? 'Cập nhật danh mục thành công!' : 'Thêm danh mục thành công!');
        onSuccess(data.data);
      } else {
        alert(data.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Lỗi khi lưu danh mục');
    } finally {
      setIsLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '2rem',
        width: '90%',
        maxWidth: '500px',
        boxShadow: '0 20px 25px rgba(0,0,0,0.2)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem'
        }}>
          <h2 style={{
            color: '#1f2937',
            margin: 0,
            fontSize: '1.5rem',
            fontWeight: '600'
          }}>
            {editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: '#f3f4f6',
              color: '#6b7280',
              border: 'none',
              borderRadius: '8px',
              width: '40px',
              height: '40px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              color: '#374151',
              marginBottom: '0.5rem',
              fontWeight: '500'
            }}>
              Tên danh mục *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nhập tên danh mục"
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#374151',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              color: '#374151',
              marginBottom: '0.5rem',
              fontWeight: '500'
            }}>
              Mô tả
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Nhập mô tả danh mục (tùy chọn)"
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#374151',
                fontSize: '1rem',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <label style={{
              display: 'block',
              color: '#374151',
              marginBottom: '0.5rem',
              fontWeight: '500'
            }}>
              Trạng thái
            </label>
            <select
              value={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: parseInt(e.target.value) })}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#374151',
                fontSize: '1rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value={1} style={{ background: '#1f2937', color: 'white' }}>Hoạt động</option>
              <option value={0} style={{ background: '#1f2937', color: 'white' }}>Tạm dừng</option>
            </select>
          </div>

          <div style={{
            display: 'flex',
            gap: '1rem',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#f3f4f6',
                color: '#6b7280',
                border: '1px solid #d1d5db',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                background: isLoading ? 'rgba(255,255,255,0.3)' : 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isLoading ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {editingCategory ? 'Cập nhật' : 'Thêm mới'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// CSS Animation for spinner and pulse
const animationKeyframes = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: .5;
    }
  }
`;

// Inject CSS if not already present
if (typeof document !== 'undefined' && !document.querySelector('#dashboard-animations-css')) {
  const style = document.createElement('style');
  style.id = 'dashboard-animations-css';
  style.textContent = animationKeyframes;
  document.head.appendChild(style);
}

export default Dashboard;


