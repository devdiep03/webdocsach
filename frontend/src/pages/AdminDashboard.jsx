import React, { useState, useEffect } from "react";
import {
  BarChart3,
  BookOpen,
  Users,
  Eye,
  MessageSquare,
  Star,
  TrendingUp,
  Calendar,
  Activity,
  Plus,
  Edit,
  Trash2,
  Settings,
  Upload,
  User,
  AlertCircle,
  CheckCircle,
  X,
  Bell,
  FileText,
  Bookmark,
} from "lucide-react";
import { useAuthStore } from "../store";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import NotificationAutomation from "../components/NotificationAutomation";

const AdminDashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // State management
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalUsers: 0,
    totalViews: 0,
    totalComments: 0,
    totalReviews: 0,
    averageRating: 0,
    totalChapters: 0,
    totalPages: 0,
    todayActivity: 0,
    totalFavorites: 0,
    libraryBooks: 0,
    readingSessions: 0,
    recentActivity: [],
    categoryDistribution: {},
  });
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    description: "",
    category: "",
    file: null,
    cover: null,
  });

  // Check if user is admin
  useEffect(() => {
    if (user !== null) {
      if (!user || user.role !== "admin") {
        toast.error("Bạn không có quyền truy cập trang này");
        navigate("/");
        return;
      }
      fetchDashboardStats();
    }
  }, [user, navigate]);

  const fetchDashboardStats = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/stats/dashboard.php",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch dashboard stats");
      }

      const data = await response.json();
      
      // Debug: Log API response
      console.log("🔍 Dashboard API Response:", data);
      console.log("📊 Category Distribution:", data.data?.categoryDistribution);
      console.log("📚 Total Books:", data.data?.stats?.totalBooks);

      if (data.success) {
        const categoryDist = data.data.categoryDistribution || {};
        console.log("🔧 AdminDashboard setting categoryDistribution:", categoryDist);
        console.log("🔧 Type:", Array.isArray(categoryDist) ? 'Array' : typeof categoryDist);
        console.log("🔧 Keys/Length:", Array.isArray(categoryDist) ? categoryDist.length : Object.keys(categoryDist).length);
        
        setStats({
          totalBooks: data.data.stats?.totalBooks || 0,
          totalUsers: data.data.stats?.totalUsers || 0,
          totalViews: data.data.stats?.totalViews || 0,
          totalComments: data.data.stats?.totalComments || 0,
          totalReviews: data.data.stats?.totalReviews || 0,
          averageRating: data.data.stats?.averageRating || 0,
          totalChapters: data.data.stats?.totalChapters || 0,
          totalPages: data.data.stats?.totalPages || 0,
          todayActivity: data.data.stats?.todayActivity || 0,
          totalFavorites: data.data.stats?.totalFavorites || 0,
          libraryBooks: data.data.stats?.libraryBooks || 0,
          readingSessions: data.data.stats?.readingSessions || 0,
          recentActivity: data.data.recentActivities || [],
          categoryDistribution: categoryDist,
        });
        
        // Debug: Log state after setting
        console.log("✅ Stats updated:", {
          totalBooks: data.data.stats?.totalBooks || 0,
          categoryDistribution: data.data.categoryDistribution || {}
        });
      } else {
        throw new Error(data.message || "Failed to load stats");
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      toast.error("Không thể tải thống kê dashboard");
      setStats({
        totalBooks: 0,
        totalUsers: 0,
        totalViews: 0,
        totalComments: 0,
        averageRating: 0,
        totalChapters: 0,
        totalPages: 0,
        recentActivity: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigateToBookUpload = () => {
    setShowAddBookModal(true);
  };

  const handleNavigateToUserManagement = () => {
    navigate("/admin/users");
  };

  const handleBookFormChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setBookForm((prev) => ({
        ...prev,
        [name]: files[0],
      }));
    } else {
      setBookForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // First upload files if they exist
      let fileUrl = "";
      let coverUrl = "";

      // Upload PDF file
      if (bookForm.file) {
        const fileFormData = new FormData();
        fileFormData.append("file", bookForm.file);
        fileFormData.append("file_type", "book_pdf");
        fileFormData.append("user_id", user?.id || 1);

        const fileResponse = await fetch(
          "http://localhost/webdocsach/api/file-upload.php",
          {
            method: "POST",
            body: fileFormData,
          }
        );

        const fileData = await fileResponse.json();
        if (fileData.success) {
          fileUrl = fileData.file_path;
        }
      }

      // Upload cover image
      if (bookForm.cover) {
        const coverFormData = new FormData();
        coverFormData.append("file", bookForm.cover);
        coverFormData.append("file_type", "book_cover");
        coverFormData.append("user_id", user?.id || 1);

        const coverResponse = await fetch(
          "http://localhost/webdocsach/api/file-upload.php",
          {
            method: "POST",
            body: coverFormData,
          }
        );

        const coverData = await coverResponse.json();
        if (coverData.success) {
          coverUrl = coverData.file_path;
        }
      }

      // Then add book with JSON data
      const bookData = {
        title: bookForm.title,
        author: bookForm.author,
        description: bookForm.description,
        category: bookForm.category,
        file_url: fileUrl,
        cover_image_url: coverUrl,
        publish_year: new Date().getFullYear(),
        language: "vi",
        difficulty_level: "beginner",
      };

      const response = await fetch(
        "http://localhost/webdocsach/api/admin-add-book.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(bookData),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success("Thêm sách thành công!");
        setShowAddBookModal(false);
        setBookForm({
          title: "",
          author: "",
          description: "",
          category: "",
          file: null,
          cover: null,
        });
        // Refresh stats
        fetchDashboardStats();
        
        // 🎯 TRIGGER REFRESH cho trang Categories Management
        window.dispatchEvent(new CustomEvent('refreshCategories'));
        localStorage.setItem('categoriesNeedRefresh', Date.now().toString());
      } else {
        toast.error(data.message || "Có lỗi xảy ra khi thêm sách");
      }
    } catch (error) {
      console.error("Error adding book:", error);
      toast.error("Có lỗi xảy ra khi thêm sách");
    } finally {
      setIsSubmitting(false);
    }
  };

  const StatCard = (props) => {
    const { icon: IconComponent, title, value, color, change } = props;
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            <p className="text-white/70 text-sm font-medium mb-2">{title}</p>
            <p className="text-3xl font-bold text-white">{value}</p>
            {change && (
              <div className="flex items-center mt-3">
                <TrendingUp className="w-4 h-4 text-green-400 mr-1" />
                <span className="text-green-400 text-sm font-medium">
                  {typeof change === 'number' ? `+${change}% từ tháng trước` : change}
                </span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
            <IconComponent className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>
    );
  };

  const QuickActionButton = (props) => {
    const { icon: IconComponent, title, description, onClick, color } = props;
    return (
      <button
        onClick={onClick}
        className="w-full p-4 rounded-xl border-2 border-dashed border-white/30 hover:border-white/50 hover:bg-white/5 transition-all group backdrop-blur-sm"
      >
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <IconComponent className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="text-white/70 text-sm">{description}</p>
          </div>
        </div>
      </button>
    );
  };

  const RecentActivityItem = ({ activity }) => (
    <div className="flex items-center space-x-3 p-3 hover:bg-white/5 rounded-lg backdrop-blur-sm transition-all">
      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center backdrop-blur-sm">
        <Activity className="w-4 h-4 text-blue-300" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-white">{activity.description}</p>
        <p className="text-xs text-white/60">{activity.time}</p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-gray-500 mt-4">Đang tải...</p>
        </div>
      </div>
    );
  }

  // Show user info if not admin
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow">
          <h2 className="text-xl font-bold text-red-600 mb-4">Không có quyền truy cập</h2>
          <p className="text-gray-600 mb-4">User: {user ? `${user.username} (${user.role})` : "Chưa đăng nhập"}</p>
          <button 
            onClick={() => navigate("/")} 
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-800">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div>
              <h1 className="text-2xl font-bold text-white">
                Admin Dashboard
              </h1>
              <p className="text-purple-100">
                Chào mừng trở lại, {user?.fullName || user?.username}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setActiveTab("overview")}
                className={`px-4 py-2 rounded-lg backdrop-blur-md transition-all ${
                  activeTab === "overview"
                    ? "bg-white/20 text-white border border-white/30"
                    : "text-purple-100 hover:bg-white/10"
                }`}
              >
                Tổng quan
              </button>
              <button
                onClick={() => setActiveTab("manage")}
                className={`px-4 py-2 rounded-lg backdrop-blur-md transition-all ${
                  activeTab === "manage"
                    ? "bg-white/20 text-white border border-white/30"
                    : "text-purple-100 hover:bg-white/10"
                }`}
              >
                Quản lý
              </button>
              <button
                onClick={() => setActiveTab("automation")}
                className={`px-4 py-2 rounded-lg flex items-center space-x-2 backdrop-blur-md transition-all ${
                  activeTab === "automation"
                    ? "bg-white/20 text-white border border-white/30"
                    : "text-purple-100 hover:bg-white/10"
                }`}
              >
                <Bell className="w-4 h-4" />
                <span>Automation</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                icon={BookOpen}
                title="Tổng số sách"
                value={stats.totalBooks}
                color="bg-blue-500"
                change={`${stats.totalBooks} sách hoạt động`}
              />
              <StatCard
                icon={Users}
                title="Người dùng"
                value={stats.totalUsers}
                color="bg-green-500"
                change={`${stats.totalUsers} người dùng hoạt động`}
              />
              <StatCard
                icon={Bookmark}
                title="Số chương"
                value={stats.totalChapters || 0}
                color="bg-purple-500"
                change={`${stats.totalChapters} chương`}
              />
              <StatCard
                icon={FileText}
                title="Số trang sách"
                value={stats.totalPages || 0}
                color="bg-yellow-500"
                change={`${stats.totalPages} trang`}
              />
            </div>

            {/* Stats Grid Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                icon={Star}
                title="Đánh giá trung bình"
                value={stats.averageRating ? stats.averageRating.toFixed(1) : '0.0'}
                color="bg-orange-500"
                change={`${stats.totalReviews} đánh giá`}
              />
              <StatCard
                icon={Activity}
                title="Hoạt động hôm nay"
                value={stats.todayActivity}
                color="bg-teal-500"
                change="Bình luận & đánh giá mới"
              />
              <StatCard
                icon={Calendar}
                title="Bình luận"
                value={stats.totalComments}
                color="bg-indigo-500"
                change={`${stats.totalComments} bình luận`}
              />
              <StatCard
                icon={Bookmark}
                title="Yêu thích"
                value={stats.totalFavorites}
                color="bg-pink-500"
                change={`${stats.totalFavorites} lượt yêu thích`}
              />
            </div>

            {/* Stats Grid Row 3 - Additional Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                icon={FileText}
                title="Thư viện cá nhân"
                value={stats.libraryBooks}
                color="bg-cyan-500"
                change={`${stats.libraryBooks} sách trong thư viện`}
              />
              <StatCard
                icon={Activity}
                title="Phiên đọc"
                value={stats.readingSessions}
                color="bg-violet-500"
                change={`${stats.readingSessions} phiên đọc`}
              />
              <StatCard
                icon={BookOpen}
                title="Lượt xem"
                value={stats.totalViews}
                color="bg-emerald-500"
                change={`${stats.totalViews} lượt xem sách`}
              />
            </div>

            {/* Quick Actions */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-xl font-bold text-white mb-6">
                Thao tác nhanh
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <QuickActionButton
                  icon={Plus}
                  title="Thêm sách mới"
                  description="Upload và thêm sách vào thư viện"
                  onClick={handleNavigateToBookUpload}
                  color="border-blue-300 hover:border-blue-400"
                />
                <QuickActionButton
                  icon={Users}
                  title="Quản lý người dùng"
                  description="Xem và quản lý tài khoản người dùng"
                  onClick={handleNavigateToUserManagement}
                  color="border-green-300 hover:border-green-400"
                />
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">
                  Hoạt động gần đây
                </h2>
                <button className="text-blue-300 hover:text-blue-200 text-sm font-medium">
                  Xem tất cả
                </button>
              </div>
              <div className="space-y-2">
                {stats.recentActivity.length > 0 ? (
                  stats.recentActivity.map((activity, index) => (
                    <RecentActivityItem key={index} activity={activity} />
                  ))
                ) : (
                  <div className="text-center py-8 text-white/60">
                    <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Chưa có hoạt động nào</p>
                  </div>
                )}
              </div>
            </div>

            {/* Debug Panel - Temporary */}
            <div className="bg-red-500/20 backdrop-blur-md rounded-2xl p-6 border border-red-400/50 mb-6">
              <h3 className="text-lg font-bold text-white mb-4">🔍 DEBUG INFO</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-white"><strong>Total Books:</strong> {stats.totalBooks}</p>
                  <p className="text-white"><strong>Category Count:</strong> {Object.keys(stats.categoryDistribution).length}</p>
                </div>
                <div>
                  <p className="text-white"><strong>Raw Categories:</strong></p>
                  <pre className="text-xs text-white bg-black/30 p-2 rounded mt-2">
                    {JSON.stringify(stats.categoryDistribution, null, 2)}
                  </pre>
                </div>
              </div>
            </div>

            {/* Detailed Reports Section */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">
                  Báo cáo chi tiết về sách
                </h2>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => {
                      console.log("🔄 Force refresh dashboard data...");
                      fetchDashboardStats();
                    }}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                  >
                    🔄 Reload Data
                  </button>
                  <BarChart3 className="w-6 h-6 text-white/70" />
                </div>
                
                {/* DEBUG PANEL */}
                <div className="mt-4 p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
                  <div className="text-red-300 text-sm mb-2">🐛 DEBUG INFO:</div>
                  <div className="text-white text-xs space-y-1">
                    <div>Total Books: {stats.totalBooks}</div>
                    <div>CategoryDistribution Type: {Array.isArray(stats.categoryDistribution) ? 'Array' : typeof stats.categoryDistribution}</div>
                    <div>CategoryDistribution Keys: {Object.keys(stats.categoryDistribution || {}).length}</div>
                    <div>Raw Data: {JSON.stringify(stats.categoryDistribution, null, 2)}</div>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Simple Pie Chart với Canvas */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">
                    📊 Biểu đồ hình tròn
                  </h3>
                  <div className="bg-white/5 rounded-lg p-6">
                    {stats.categoryDistribution && Object.keys(stats.categoryDistribution).length > 0 ? (
                      <div className="space-y-3">
                        {Object.entries(stats.categoryDistribution).map(([category, count], index) => {
                          const colors = [
                            'bg-blue-500', 'bg-cyan-500', 'bg-orange-500', 'bg-red-500', 
                            'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 
                            'bg-indigo-500'
                          ];
                          const totalBooks = stats.totalBooks > 0 ? stats.totalBooks : 18;
                          const percentage = totalBooks > 0 ? Math.round((count / totalBooks) * 100 * 10) / 10 : 0;
                          
                          // DEBUG: Log percentage calculation
                          console.log(`📊 ${category}: ${count}/${totalBooks} = ${percentage}%`);
                          
                          return (
                            <div key={category} className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className={`w-6 h-6 ${colors[index % colors.length]} rounded-full border-2 border-white shadow-lg`}></div>
                                <span className="text-white font-medium">{category}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-white font-bold">{count}</span>
                                <span className="text-blue-300 bg-blue-500/20 px-2 py-1 rounded-full text-xs font-semibold">
                                  {percentage}%
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-white/60">
                        <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>Chưa có dữ liệu</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Enhanced Bar Chart */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">
                    📈 Phân bố chi tiết
                  </h3>
                  <div className="space-y-4">
                    {stats.categoryDistribution && Object.keys(stats.categoryDistribution).length > 0 ? 
                      Object.entries(stats.categoryDistribution).map(([category, count], index) => {
                        const colors = [
                          'bg-blue-500', 'bg-cyan-500', 'bg-orange-500', 'bg-red-500', 
                          'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 
                          'bg-indigo-500'
                        ];
                        const gradients = [
                          'from-blue-500 to-blue-600', 'from-cyan-500 to-cyan-600', 'from-orange-500 to-orange-600', 
                          'from-red-500 to-red-600', 'from-green-500 to-green-600', 'from-purple-500 to-purple-600', 
                          'from-yellow-500 to-yellow-600', 'from-pink-500 to-pink-600', 'from-indigo-500 to-indigo-600'
                        ];
                        const percentage = stats.totalBooks > 0 ? 
                          Math.round((count / stats.totalBooks) * 100 * 10) / 10 : 0;
                        
                        // DEBUG: Log bar chart percentage
                        console.log(`📈 Bar ${category}: ${count}/${stats.totalBooks} = ${percentage}%`);
                        
                        return (
                          <div key={category} className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <div className={`w-5 h-5 ${colors[index % colors.length]} rounded-lg shadow-lg`}></div>
                                <span className="text-white font-semibold text-lg">{category}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-white font-bold text-2xl">{count}</span>
                                <span className="text-white/70 text-sm ml-1">cuốn</span>
                              </div>
                            </div>
                            
                            <div className="mb-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-white/60 text-sm">Tỷ lệ</span>
                                <span className="text-white font-bold text-lg">{percentage}%</span>
                              </div>
                              <div className="w-full bg-white/20 rounded-full h-4 overflow-hidden shadow-inner">
                                <div 
                                  className={`h-full bg-gradient-to-r ${gradients[index % gradients.length]} rounded-full transition-all duration-2000 ease-out shadow-md`}
                                  style={{
                                    width: stats.totalBooks > 0 ? `${Math.max(percentage, 3)}%` : '0%'
                                  }}
                                ></div>
                              </div>
                            </div>
                            
                            <div className="text-white/50 text-xs">
                              📖 {count} trong tổng số {stats.totalBooks} cuốn sách
                            </div>
                          </div>
                        );
                      }) : (
                        <div className="text-center py-8 text-white/60 bg-white/5 rounded-lg">
                          <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                          <p>Chưa có dữ liệu phân bố thể loại</p>
                        </div>
                      )
                    }
                  </div>
                </div>
              </div>

                {Object.keys(stats.categoryDistribution).length === 0 && (
                  <div className="text-center py-8 text-white/60">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Chưa có dữ liệu phân bố thể loại</p>
                  </div>
                )}
              
              {/* Legend for Pie Chart */}
              {Object.keys(stats.categoryDistribution).length > 0 && (
                <div className="mt-6">
                  <div className="flex flex-wrap gap-4 text-sm justify-center">
                    {Object.entries(stats.categoryDistribution).map(([category, count], index) => {
                      const colors = [
                        'bg-blue-500', 'bg-cyan-500', 'bg-orange-500', 'bg-red-500', 
                        'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 
                        'bg-indigo-500'
                      ];
                      const percentage = stats.totalBooks > 0 ? 
                        Math.round((count / stats.totalBooks) * 100 * 10) / 10 : 0;
                      
                      return (
                        <div key={category} className="flex items-center space-x-2 bg-white/5 px-3 py-1 rounded-full">
                          <div className={`w-3 h-3 ${colors[index % colors.length]} rounded-full`}></div>
                          <span className="text-white/90 text-xs">{category}</span>
                          <span className="text-white/70 text-xs">({percentage}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "manage" && (
          <div className="space-y-8">
            {/* Management Tools */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Quản lý sách
                  </h3>
                  <BookOpen className="w-6 h-6 text-blue-500" />
                </div>
                <p className="text-gray-600 mb-4">
                  Thêm, sửa, xóa sách trong thư viện
                </p>
                <div className="space-y-2">
                  <button
                    onClick={handleNavigateToBookUpload}
                    className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Thêm sách mới
                  </button>
                  <button className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors">
                    Quản lý sách hiện có
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Quản lý người dùng
                  </h3>
                  <Users className="w-6 h-6 text-green-500" />
                </div>
                <p className="text-gray-600 mb-4">
                  Xem và quản lý tài khoản người dùng
                </p>
                <div className="space-y-2">
                  <button
                    onClick={handleNavigateToUserManagement}
                    className="w-full bg-green-500 text-white py-2 px-4 rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Xem danh sách
                  </button>
                  <button className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors">
                    Phân quyền
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Cài đặt hệ thống
                  </h3>
                  <Settings className="w-6 h-6 text-purple-500" />
                </div>
                <p className="text-gray-600 mb-4">
                  Cấu hình và tùy chỉnh hệ thống
                </p>
                <div className="space-y-2">
                  <button className="w-full bg-purple-500 text-white py-2 px-4 rounded-lg hover:bg-purple-600 transition-colors">
                    Cài đặt chung
                  </button>
                  <button className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors">
                    Sao lưu dữ liệu
                  </button>
                </div>
              </div>
            </div>

            {/* System Status */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                Trạng thái hệ thống
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                  <div>
                    <p className="font-semibold text-gray-900">Cơ sở dữ liệu</p>
                    <p className="text-green-600 text-sm">
                      Hoạt động bình thường
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                  <div>
                    <p className="font-semibold text-gray-900">API Server</p>
                    <p className="text-green-600 text-sm">
                      Hoạt động bình thường
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <AlertCircle className="w-6 h-6 text-yellow-500" />
                  <div>
                    <p className="font-semibold text-gray-900">File Storage</p>
                    <p className="text-yellow-600 text-sm">Cần kiểm tra</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "automation" && (
          <div className="space-y-6">
            <NotificationAutomation />
          </div>
        )}
      </div>

      {/* Add Book Modal */}
      {showAddBookModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold text-gray-900">
                Thêm sách mới
              </h3>
              <button
                onClick={() => setShowAddBookModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBook} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tên sách *
                </label>
                <input
                  type="text"
                  name="title"
                  value={bookForm.title}
                  onChange={handleBookFormChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nhập tên sách"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tác giả *
                </label>
                <input
                  type="text"
                  name="author"
                  value={bookForm.author}
                  onChange={handleBookFormChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nhập tên tác giả"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Thể loại *
                </label>
                <select
                  name="category"
                  value={bookForm.category}
                  onChange={handleBookFormChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Chọn thể loại</option>
                  <option value="Văn học">Văn học</option>
                  <option value="Kinh tế">Kinh tế</option>
                  <option value="Khoa học">Khoa học</option>
                  <option value="Lịch sử">Lịch sử</option>
                  <option value="Kỹ năng sống">Kỹ năng sống</option>
                  <option value="Tiểu thuyết">Tiểu thuyết</option>
                  <option value="Tâm lý học">Tâm lý học</option>
                  <option value="Công nghệ">Công nghệ</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mô tả
                </label>
                <textarea
                  name="description"
                  value={bookForm.description}
                  onChange={handleBookFormChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nhập mô tả sách"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  File sách (PDF) *
                </label>
                <input
                  type="file"
                  name="file"
                  onChange={handleBookFormChange}
                  accept=".pdf"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ảnh bìa
                </label>
                <input
                  type="file"
                  name="cover"
                  onChange={handleBookFormChange}
                  accept="image/*"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? "Đang thêm..." : "Thêm sách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
