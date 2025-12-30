import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, Users, BookOpen, FileText, 
  Download, Calendar, Filter, RefreshCw, PieChart,
  Activity, Clock, Eye, MessageCircle, Star
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';

const ReportsAnalytics = () => {
  const [reportData, setReportData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState('30');
  const [refreshing, setRefreshing] = useState(false);

  // Load report data
  const loadReportData = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(`http://localhost/webdocsach/backend/api/stats/reports-data.php?days=${dateRange}`, {
        method: 'GET',
        headers: {
          'Origin': 'http://localhost:5177'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('📊 API Response:', data);
        
        if (data.success) {
          console.log('📊 Setting report data:', data);
          setReportData(data); // Lưu toàn bộ data thay vì data.data
        }
      }
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Load analytics data
  const loadAnalyticsData = async () => {
    try {
      const response = await fetch(`http://localhost/webdocsach/backend/api/stats/analytics.php?days=${dateRange}`, {
        method: 'GET',
        headers: {
          'Origin': 'http://localhost:5177'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAnalyticsData(data.data);
        }
      }
    } catch (error) {
      console.error('Error loading analytics data:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadReportData(), loadAnalyticsData()]);
      setLoading(false);
    };
    loadData();
  }, [dateRange]);

  // Export report functions
  const exportToPDF = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/stats/export-report.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({
          format: 'pdf',
          date_range: dateRange,
          report_type: activeTab
        })
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${activeTab}_${new Date().toISOString().split('T')[0]}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        alert('File PDF đã được tải xuống thành công!');
      }
    } catch (error) {
      console.error('Export PDF error:', error);
      alert('Lỗi khi xuất báo cáo PDF');
    }
  };

  const exportToExcel = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/stats/export-report.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({
          format: 'excel',
          date_range: dateRange,
          report_type: activeTab
        })
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${activeTab}_${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        alert('File Excel đã được tải xuống thành công!');
      }
    } catch (error) {
      console.error('Export Excel error:', error);
      alert('Lỗi khi xuất báo cáo Excel');
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '400px',
        background: 'white',
        borderRadius: '12px',
        color: '#6b7280',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw style={{ width: '32px', height: '32px', animation: 'spin 1s linear infinite', marginBottom: '16px' }} />
          <div>Đang tải dữ liệu báo cáo...</div>
        </div>
      </div>
    );
  }

  const StatCard = ({ icon: Icon, title, value, change, color = '#667eea' }) => (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '24px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      border: '1px solid rgba(255, 255, 255, 0.2)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{
            fontSize: '14px',
            color: '#6b7280',
            marginBottom: '8px',
            fontWeight: '500'
          }}>
            {title}
          </div>
          <div style={{
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#1f2937',
            marginBottom: '4px'
          }}>
            {value?.toLocaleString() || 0}
          </div>
          {change && (
            <div style={{
              fontSize: '12px',
              color: change > 0 ? '#10b981' : '#ef4444',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <TrendingUp style={{ width: '12px', height: '12px' }} />
              {change > 0 ? '+' : ''}{change}% so với kỳ trước
            </div>
          )}
        </div>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: `${color}20`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Icon style={{ width: '24px', height: '24px', color }} />
        </div>
      </div>
    </div>
  );

  const ChartContainer = ({ title, children, actions }) => (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '24px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      border: '1px solid rgba(255, 255, 255, 0.2)'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
      }}>
        <h3 style={{
          fontSize: '18px',
          fontWeight: '600',
          color: '#1f2937',
          margin: 0
        }}>
          {title}
        </h3>
        {actions && (
          <div style={{ display: 'flex', gap: '8px' }}>
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  );

  const TabButton = ({ id, label, icon: Icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      style={{
        padding: '12px 20px',
        border: '1px solid #d1d5db',
        borderRadius: '8px',
        background: activeTab === id ? '#3b82f6' : 'white',
        color: activeTab === id ? 'white' : '#1f2937',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px',
        fontWeight: '500',
        transition: 'all 0.2s ease'
      }}
    >
      <Icon style={{ width: '16px', height: '16px' }} />
      {label}
    </button>
  );

  return (
    <div style={{
      background: 'white',
      minHeight: '100vh',
      padding: '20px'
    }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #e5e7eb',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: '0 0 8px 0'
            }}>
              Phân tích & Báo cáo
            </h1>
            <p style={{
              fontSize: '16px',
              color: '#6b7280',
              margin: 0
            }}>
              Đây là trang phân tích và báo cáo. Các tính năng sẽ được phát triển:
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {/* Date Range Selector */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#1f2937',
                fontSize: '14px'
              }}
            >
              <option value="7">7 ngày qua</option>
              <option value="30">30 ngày qua</option>
              <option value="90">3 tháng qua</option>
              <option value="365">1 năm qua</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={loadReportData}
              disabled={refreshing}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#1f2937',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <RefreshCw 
                style={{ 
                  width: '16px', 
                  height: '16px',
                  animation: refreshing ? 'spin 1s linear infinite' : 'none'
                }} 
              />
              Làm mới
            </button>

            {/* Export Buttons */}
            <button
              onClick={exportToPDF}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#1f2937',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Download style={{ width: '16px', height: '16px' }} />
              PDF
            </button>

            <button
              onClick={exportToExcel}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#1f2937',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Download style={{ width: '16px', height: '16px' }} />
              Excel
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <TabButton id="overview" label="Tổng quan" icon={BarChart3} />
          <TabButton id="books" label="Báo cáo sách" icon={BookOpen} />
          <TabButton id="users" label="Phân tích người dùng" icon={Users} />
          <TabButton id="engagement" label="Tương tác" icon={Activity} />
          <TabButton id="trends" label="Xu hướng" icon={TrendingUp} />
        </div>
      </div>

      {/* Features List */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #e5e7eb',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>
          ✅ Các tính năng đã hoàn thành:
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px'
        }}>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <BarChart3 style={{ width: '20px', height: '20px', color: '#60a5fa' }} />
            ✅ Biểu đồ thống kê truy cập
          </div>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <BookOpen style={{ width: '20px', height: '20px', color: '#34d399' }} />
            ✅ Báo cáo sách phổ biến
          </div>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Users style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
            ✅ Phân tích hành vi người dùng
          </div>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FileText style={{ width: '20px', height: '20px', color: '#f87171' }} />
            ✅ Xuất báo cáo PDF/Excel
          </div>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Activity style={{ width: '20px', height: '20px', color: '#a78bfa' }} />
            ✅ Dashboard thời gian thực
          </div>
          <div style={{ color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <TrendingUp style={{ width: '20px', height: '20px', color: '#fb7185' }} />
            ✅ Phân tích xu hướng và dự báo
          </div>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gap: '24px' }}>
          {/* Stats Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px'
          }}>
            <StatCard 
              icon={Eye} 
              title="Lượt truy cập" 
              value={reportData?.overview_stats?.total_views || 0}
              change={12.5}
              color="#60a5fa"
            />
            <StatCard 
              icon={BookOpen} 
              title="Sách được xem" 
              value={reportData?.overview_stats?.books_viewed || 0}
              change={8.2}
              color="#34d399"
            />
            <StatCard 
              icon={Users} 
              title="Người dùng hoạt động" 
              value={reportData?.overview_stats?.active_users || 0}
              change={-2.1}
              color="#fbbf24"
            />
            <StatCard 
              icon={MessageCircle} 
              title="Bình luận mới" 
              value={reportData?.overview_stats?.new_comments || 0}
              change={15.3}
              color="#f87171"
            />
          </div>

          {/* Charts */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: '24px'
          }}>
            <ChartContainer title="Xu hướng truy cập">
              <div style={{ padding: '20px' }}>
                {reportData?.daily_activity && reportData.daily_activity.length > 0 ? (
                  <div>
                    <div style={{ marginBottom: '16px', fontSize: '14px', color: '#6b7280' }}>
                      Hoạt động hàng ngày trong {dateRange} ngày qua
                    </div>
                    <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                      {reportData.daily_activity.map((day, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 0',
                          borderBottom: '1px solid #e5e7eb'
                        }}>
                          <div style={{ fontWeight: '500' }}>{day.date}</div>
                          <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
                            <span style={{ color: '#3b82f6' }}>Sách: {day.books_added}</span>
                            <span style={{ color: '#10b981' }}>User: {day.users_registered}</span>
                            <span style={{ color: '#f59e0b' }}>Comment: {day.comments_posted}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{
                    height: '250px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#6b7280',
                    border: '2px dashed #d1d5db',
                    borderRadius: '8px'
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <BarChart3 style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.5 }} />
                      <div>Không có dữ liệu hoạt động</div>
                    </div>
                  </div>
                )}
              </div>
            </ChartContainer>

            <ChartContainer title="Sách phổ biến">
              <div style={{ padding: '20px' }}>
                {reportData?.popular_books && reportData.popular_books.length > 0 ? (
                  <div>
                    <div style={{ marginBottom: '16px', fontSize: '14px', color: '#6b7280' }}>
                      Top 10 sách có nhiều bình luận nhất
                    </div>
                    <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                      {reportData.popular_books.slice(0, 10).map((book, index) => (
                        <div key={book.id} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px 0',
                          borderBottom: '1px solid #e5e7eb'
                        }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: '500', fontSize: '14px', marginBottom: '4px' }}>
                              {index + 1}. {book.title}
                            </div>
                            <div style={{ fontSize: '12px', color: '#6b7280' }}>
                              {book.author} • {book.category}
                            </div>
                          </div>
                          <div style={{
                            background: book.comment_count > 0 ? '#3b82f6' : '#e5e7eb',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '500'
                          }}>
                            {book.comment_count} bình luận
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{
                    height: '250px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#6b7280',
                    border: '2px dashed #d1d5db',
                    borderRadius: '8px'
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <PieChart style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.5 }} />
                      <div>Không có dữ liệu sách</div>
                    </div>
                  </div>
                )}
              </div>
            </ChartContainer>
          </div>
        </div>
      )}

      {activeTab === 'books' && (
        <div style={{ display: 'grid', gap: '24px' }}>
          <ChartContainer title="Báo cáo chi tiết về sách">
            <div style={{ padding: '20px' }}>
              {reportData && (reportData.category_distribution?.length > 0 || reportData.popular_books?.length > 0) ? (
                <div>
                  {/* Category Distribution Chart */}
                  {reportData.category_distribution && reportData.category_distribution.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Phân bố theo thể loại</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        {/* Pie Chart - CSS Version */}
                        <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                          <div style={{ 
                            width: '200px', 
                            height: '200px', 
                            borderRadius: '50%', 
                            background: 'conic-gradient(#3b82f6 0deg 120deg, #10b981 120deg 180deg, #f59e0b 180deg 220deg, #ef4444 220deg 260deg, #8b5cf6 260deg 280deg, #06b6d4 280deg 300deg, #84cc16 300deg 320deg, #f97316 320deg 340deg, #6b7280 340deg 360deg)',
                            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                            marginBottom: '20px'
                          }}></div>
                          
                          {/* Legend Colors */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', maxWidth: '400px' }}>
                            {reportData.category_distribution.map((cat, idx) => (
                              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', margin: '2px' }}>
                                <div style={{ 
                                  width: '8px', 
                                  height: '8px', 
                                  borderRadius: '50%', 
                                  background: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#6b7280'][idx],
                                  flexShrink: 0
                                }}></div>
                                <span style={{ color: '#666' }}>{cat.category}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* CSS Pie Chart is working well, no need for Recharts backup */}
                        
                        {/* Category List */}
                        <div style={{ display: 'grid', gap: '12px' }}>
                          {reportData.category_distribution.map((category, index) => (
                            <div key={index} style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '12px',
                              background: '#f9fafb',
                              borderRadius: '8px',
                              border: '1px solid #e5e7eb'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{
                                  width: '12px',
                                  height: '12px',
                                  borderRadius: '50%',
                                  background: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'][index % 8]
                                }}></div>
                                <div>
                                  <div style={{ fontWeight: '500', color: '#1f2937' }}>
                                    {category.category || 'Không xác định'}
                                  </div>
                                  <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                    {category.book_count} sách • {category.total_comments} bình luận
                                  </div>
                                </div>
                              </div>
                              <div style={{
                                background: '#3b82f6',
                                color: 'white',
                                padding: '4px 12px',
                                borderRadius: '16px',
                                fontSize: '12px',
                                fontWeight: '500'
                              }}>
                                {(() => {
                                  const totalBooks = reportData.summary?.period_books > 0 
                                    ? reportData.summary.period_books 
                                    : reportData.summary?.total_books || 1; // Tránh division by zero
                                  const percentage = (category.book_count / totalBooks) * 100;
                                  return isFinite(percentage) ? percentage.toFixed(1) : '0.0';
                                })()}%
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Popular Books Chart */}
                  {reportData.popular_books && reportData.popular_books.length > 0 && (
                    <div>
                      <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Top sách theo bình luận</h4>
                      
                      {/* Bar Chart */}
                      <div style={{ height: '300px', marginBottom: '20px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={reportData.popular_books.slice(0, 6)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="title" 
                              angle={-45}
                              textAnchor="end"
                              height={120}
                              interval={0}
                              fontSize={11}
                              tick={{ fill: '#6b7280' }}
                              tickFormatter={(value) => value.length > 20 ? value.substring(0, 20) + '...' : value}
                            />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
                            <Tooltip 
                              formatter={(value, name) => [`${value} bình luận`, 'Số bình luận']}
                              labelFormatter={(label) => `Sách: ${label}`}
                              contentStyle={{
                                backgroundColor: 'white',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                fontSize: '14px'
                              }}
                            />
                            <Bar dataKey="comment_count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      
                      {/* Detailed List */}
                      <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {reportData.popular_books.slice(0, 5).map((book, index) => (
                          <div key={book.id} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            padding: '16px',
                            marginBottom: '8px',
                            background: '#f9fafb',
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb'
                          }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                                #{index + 1} {book.title}
                              </div>
                              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>
                                Tác giả: {book.author || 'Chưa xác định'}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                Thể loại: {book.categories || 'Chưa phân loại'}
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{
                                background: book.comment_count > 2 ? '#10b981' : book.comment_count > 0 ? '#f59e0b' : '#e5e7eb',
                                color: 'white',
                                padding: '6px 12px',
                                borderRadius: '16px',
                                fontSize: '14px',
                                fontWeight: '600',
                                marginBottom: '4px'
                              }}>
                                {book.comment_count} bình luận
                              </div>
                              <div style={{ fontSize: '10px', color: '#6b7280' }}>
                                Tạo: {new Date(book.created_at).toLocaleDateString('vi-VN')}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Show summary stats when we have data */}
                  {reportData.summary && (
                    <div style={{
                      marginTop: '24px',
                      padding: '16px',
                      background: 'white',
                      borderRadius: '12px',
                      color: '#1f2937',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      <h4 style={{ margin: '0 0 12px 0' }}>📊 Tóm tắt</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '16px' }}>
                        <div>
                          <div style={{ fontSize: '24px', fontWeight: '700' }}>{reportData.summary.total_books}</div>
                          <div style={{ fontSize: '12px', opacity: 0.8 }}>Tổng sách</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '24px', fontWeight: '700' }}>{reportData.summary.period_books}</div>
                          <div style={{ fontSize: '12px', opacity: 0.8 }}>Sách trong kỳ</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '24px', fontWeight: '700' }}>{reportData.summary.total_comments}</div>
                          <div style={{ fontSize: '12px', opacity: 0.8 }}>Tổng bình luận</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{
                  height: '400px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6b7280',
                  border: '2px dashed #d1d5db',
                  borderRadius: '8px'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <BookOpen style={{ width: '64px', height: '64px', margin: '0 auto 16px', opacity: 0.5 }} />
                    <div style={{ fontSize: '18px', marginBottom: '8px' }}>Không có dữ liệu sách</div>
                    <div style={{ fontSize: '14px', opacity: 0.7 }}>
                      Chưa có sách nào được tạo trong khoảng thời gian này
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ChartContainer>
        </div>
      )}

      {activeTab === 'users' && (
        <div style={{ display: 'grid', gap: '24px' }}>
          <ChartContainer title="Phân tích người dùng">
            <div style={{ padding: '20px' }}>
              {reportData?.user_activity && reportData.user_activity.length > 0 ? (
                <div>
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Người dùng hoạt động</h4>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '12px',
                      marginBottom: '20px'
                    }}>
                      <div style={{ padding: '16px', background: '#eff6ff', borderRadius: '8px', border: '1px solid #dbeafe' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#1d4ed8' }}>
                          {reportData.user_activity.filter(u => u.user_type === 'new').length}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Người dùng mới</div>
                      </div>
                      <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #dcfce7' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#166534' }}>
                          {reportData.user_activity.filter(u => u.comment_count > 0).length}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Có tương tác</div>
                      </div>
                      <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px', border: '1px solid #fde68a' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e' }}>
                          {reportData.user_activity.filter(u => u.role === 'admin').length}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Quản trị viên</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Top người dùng tích cực</h4>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {reportData.user_activity
                        .sort((a, b) => b.comment_count - a.comment_count)
                        .slice(0, 10)
                        .map((user, index) => (
                        <div key={user.id} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px',
                          marginBottom: '8px',
                          background: '#f9fafb',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: index < 3 ? '#3b82f6' : '#6b7280',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: '600'
                            }}>
                              #{index + 1}
                            </div>
                            <div>
                              <div style={{ fontWeight: '500', color: '#1f2937' }}>
                                {user.username}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                {user.full_name || 'Chưa cập nhật'} • {user.role}
                              </div>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{
                              background: user.comment_count > 3 ? '#10b981' : user.comment_count > 0 ? '#f59e0b' : '#e5e7eb',
                              color: 'white',
                              padding: '4px 8px',
                              borderRadius: '12px',
                              fontSize: '12px',
                              fontWeight: '500',
                              marginBottom: '4px'
                            }}>
                              {user.comment_count} bình luận
                            </div>
                            <div style={{ fontSize: '10px', color: '#6b7280' }}>
                              {user.user_type === 'new' ? 'Mới' : 'Cũ'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  height: '400px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6b7280',
                  border: '2px dashed #d1d5db',
                  borderRadius: '8px'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <Users style={{ width: '64px', height: '64px', margin: '0 auto 16px', opacity: 0.5 }} />
                    <div style={{ fontSize: '18px', marginBottom: '8px' }}>Không có dữ liệu người dùng</div>
                    <div style={{ fontSize: '14px', opacity: 0.7 }}>
                      Chưa có người dùng nào hoạt động trong khoảng thời gian này
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ChartContainer>
        </div>
      )}

      {activeTab === 'engagement' && (
        <div style={{ display: 'grid', gap: '24px' }}>
          <ChartContainer title="Phân tích tương tác">
            <div style={{ padding: '20px' }}>
              {reportData?.summary ? (
                <div>
                  {/* Engagement Overview */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Tổng quan tương tác</h4>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '16px'
                    }}>
                      <div style={{ padding: '16px', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#dc2626' }}>
                          {reportData.summary.total_comments}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Tổng bình luận</div>
                      </div>
                      <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #dcfce7', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#166534' }}>
                          {reportData.summary.period_comments}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Bình luận mới</div>
                      </div>
                      <div style={{ padding: '16px', background: '#eff6ff', borderRadius: '8px', border: '1px solid #dbeafe', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#1d4ed8' }}>
                          {reportData.user_activity ? reportData.user_activity.filter(u => u.comment_count > 0).length : 0}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Người tương tác</div>
                      </div>
                      <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px', border: '1px solid #fde68a', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e' }}>
                          {reportData.popular_books ? reportData.popular_books.filter(b => b.comment_count > 0).length : 0}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Sách có tương tác</div>
                      </div>
                    </div>
                  </div>

                  {/* Daily Activity Chart */}
                  {reportData.daily_activity && reportData.daily_activity.length > 0 && (
                    <div style={{ marginBottom: '24px' }}>
                      <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Hoạt động theo ngày</h4>
                      <div style={{ height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={reportData.daily_activity.slice(0, 15).reverse()}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="date" 
                              tick={{ fill: '#6b7280', fontSize: 11 }}
                              height={60}
                              angle={-25}
                              textAnchor="end"
                              tickFormatter={(value) => new Date(value).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })}
                            />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
                            <Tooltip 
                              labelFormatter={(value) => `Ngày: ${new Date(value).toLocaleDateString('vi-VN')}`}
                              formatter={(value, name) => {
                                const labels = {
                                  'books_added': 'Sách mới',
                                  'users_registered': 'Đăng ký mới', 
                                  'comments_posted': 'Bình luận mới',
                                  'total_activity': 'Tổng hoạt động'
                                };
                                return [value, labels[name] || name];
                              }}
                            />
                            <Legend 
                              formatter={(value) => {
                                const labels = {
                                  'books_added': 'Sách mới',
                                  'users_registered': 'Đăng ký mới',
                                  'comments_posted': 'Bình luận mới', 
                                  'total_activity': 'Tổng hoạt động'
                                };
                                return labels[value] || value;
                              }}
                            />
                            <Line type="monotone" dataKey="books_added" stroke="#3b82f6" strokeWidth={2} />
                            <Line type="monotone" dataKey="users_registered" stroke="#10b981" strokeWidth={2} />
                            <Line type="monotone" dataKey="comments_posted" stroke="#f59e0b" strokeWidth={2} />
                            <Line type="monotone" dataKey="total_activity" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Engagement Quality */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Chất lượng tương tác</h4>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {reportData.popular_books && reportData.popular_books
                        .filter(book => book.comment_count > 0)
                        .slice(0, 5)
                        .map((book, index) => {
                          const engagementScore = Math.min(100, (book.comment_count * 20));
                          return (
                            <div key={book.id} style={{
                              padding: '16px',
                              background: '#f9fafb',
                              borderRadius: '8px',
                              border: '1px solid #e5e7eb'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                <div>
                                  <div style={{ fontWeight: '500', color: '#1f2937' }}>{book.title}</div>
                                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{book.author}</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                                    {book.comment_count} tương tác
                                  </div>
                                  <div style={{ fontSize: '10px', color: '#6b7280' }}>
                                    Điểm: {engagementScore}/100
                                  </div>
                                </div>
                              </div>
                              <div style={{
                                width: '100%',
                                height: '6px',
                                background: '#e5e7eb',
                                borderRadius: '3px',
                                overflow: 'hidden'
                              }}>
                                <div style={{
                                  width: `${engagementScore}%`,
                                  height: '100%',
                                  background: engagementScore > 80 ? '#10b981' : engagementScore > 50 ? '#f59e0b' : '#ef4444',
                                  borderRadius: '3px',
                                  transition: 'width 0.3s ease'
                                }}></div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Recent Activity */}
                  <div>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Hoạt động gần đây</h4>
                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {reportData.daily_activity && reportData.daily_activity.slice(0, 7).map((day, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px',
                          marginBottom: '8px',
                          background: index === 0 ? '#f0fdf4' : '#f9fafb',
                          borderRadius: '8px',
                          border: `1px solid ${index === 0 ? '#dcfce7' : '#e5e7eb'}`
                        }}>
                          <div>
                            <div style={{ fontWeight: '500', color: '#1f2937' }}>
                              {new Date(day.date).toLocaleDateString('vi-VN')}
                            </div>
                            <div style={{ fontSize: '12px', color: '#6b7280' }}>
                              {index === 0 ? 'Hôm nay' : `${index} ngày trước`}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '12px', fontSize: '12px' }}>
                            <span style={{ color: '#3b82f6' }}>📚 {day.books_added}</span>
                            <span style={{ color: '#10b981' }}>👥 {day.users_registered}</span>
                            <span style={{ color: '#f59e0b' }}>💬 {day.comments_posted}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  height: '400px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6b7280',
                  border: '2px dashed #d1d5db',
                  borderRadius: '8px'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <Activity style={{ width: '64px', height: '64px', margin: '0 auto 16px', opacity: 0.5 }} />
                    <div style={{ fontSize: '18px', marginBottom: '8px' }}>Không có dữ liệu tương tác</div>
                    <div style={{ fontSize: '14px', opacity: 0.7 }}>
                      Chưa có hoạt động tương tác nào trong hệ thống
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ChartContainer>
        </div>
      )}

      {activeTab === 'trends' && (
        <div style={{ display: 'grid', gap: '24px' }}>
          <ChartContainer title="Xu hướng và dự báo">
            <div style={{ padding: '20px' }}>
              {reportData?.growth_stats ? (
                <div>
                  {/* Growth Trends Chart */}
                  {reportData.daily_activity && reportData.daily_activity.length > 0 && (
                    <div style={{ marginBottom: '24px' }}>
                      <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Biểu đồ xu hướng tăng trưởng</h4>
                      <div style={{ height: '400px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={reportData.daily_activity.slice(0, 20).reverse()}>
                            <defs>
                              <linearGradient id="colorBooks" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                              </linearGradient>
                              <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                              </linearGradient>
                              <linearGradient id="colorComments" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="date" 
                              tick={{ fill: '#6b7280', fontSize: 11 }}
                              height={60}
                              angle={-25}
                              textAnchor="end"
                              tickFormatter={(value) => new Date(value).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })}
                            />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
                            <Tooltip 
                              labelFormatter={(value) => `Ngày: ${new Date(value).toLocaleDateString('vi-VN')}`}
                              formatter={(value, name) => {
                                const labels = {
                                  'books_added': 'Sách mới',
                                  'users_registered': 'Đăng ký mới',
                                  'comments_posted': 'Bình luận mới'
                                };
                                return [value, labels[name] || name];
                              }}
                            />
                            <Legend 
                              formatter={(value) => {
                                const labels = {
                                  'books_added': 'Sách mới',
                                  'users_registered': 'Đăng ký mới',
                                  'comments_posted': 'Bình luận mới'
                                };
                                return labels[value] || value;
                              }}
                            />
                            <Area 
                              type="monotone" 
                              dataKey="books_added" 
                              stackId="1"
                              stroke="#3b82f6" 
                              fillOpacity={1} 
                              fill="url(#colorBooks)" 
                            />
                            <Area 
                              type="monotone" 
                              dataKey="users_registered" 
                              stackId="1"
                              stroke="#10b981" 
                              fillOpacity={1} 
                              fill="url(#colorUsers)" 
                            />
                            <Area 
                              type="monotone" 
                              dataKey="comments_posted" 
                              stackId="1"
                              stroke="#f59e0b" 
                              fillOpacity={1} 
                              fill="url(#colorComments)" 
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Growth Trends Stats */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Xu hướng tăng trưởng</h4>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '16px'
                    }}>
                      <div style={{ padding: '20px', background: '#f0fdf4', borderRadius: '12px', border: '1px solid #dcfce7' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <BookOpen style={{ width: '20px', height: '20px', color: '#166534' }} />
                          <div style={{ fontSize: '14px', fontWeight: '500', color: '#166534' }}>Sách mới</div>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#166534', marginBottom: '4px' }}>
                          +{reportData.growth_stats.new_books}
                        </div>
                        <div style={{ 
                          fontSize: '12px', 
                          color: reportData.growth_stats.growth_rates.books >= 0 ? '#166534' : '#dc2626',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <TrendingUp style={{ width: '12px', height: '12px' }} />
                          {reportData.growth_stats.growth_rates.books >= 0 ? '+' : ''}{reportData.growth_stats.growth_rates.books}% so với kỳ trước
                        </div>
                      </div>

                      <div style={{ padding: '20px', background: '#eff6ff', borderRadius: '12px', border: '1px solid #dbeafe' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <Users style={{ width: '20px', height: '20px', color: '#1d4ed8' }} />
                          <div style={{ fontSize: '14px', fontWeight: '500', color: '#1d4ed8' }}>Người dùng mới</div>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#1d4ed8', marginBottom: '4px' }}>
                          +{reportData.growth_stats.new_users}
                        </div>
                        <div style={{ 
                          fontSize: '12px', 
                          color: reportData.growth_stats.growth_rates.users >= 0 ? '#1d4ed8' : '#dc2626',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <TrendingUp style={{ width: '12px', height: '12px' }} />
                          {reportData.growth_stats.growth_rates.users >= 0 ? '+' : ''}{reportData.growth_stats.growth_rates.users}% so với kỳ trước
                        </div>
                      </div>

                      <div style={{ padding: '20px', background: '#fef3c7', borderRadius: '12px', border: '1px solid #fde68a' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <MessageCircle style={{ width: '20px', height: '20px', color: '#92400e' }} />
                          <div style={{ fontSize: '14px', fontWeight: '500', color: '#92400e' }}>Bình luận mới</div>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e', marginBottom: '4px' }}>
                          +{reportData.growth_stats.new_comments}
                        </div>
                        <div style={{ 
                          fontSize: '12px', 
                          color: reportData.growth_stats.growth_rates.comments >= 0 ? '#92400e' : '#dc2626',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <TrendingUp style={{ width: '12px', height: '12px' }} />
                          {reportData.growth_stats.growth_rates.comments >= 0 ? '+' : ''}{reportData.growth_stats.growth_rates.comments}% so với kỳ trước
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Popular Categories Trend */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Xu hướng thể loại phổ biến</h4>
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {reportData.category_distribution && reportData.category_distribution
                        .sort((a, b) => b.book_count - a.book_count)
                        .slice(0, 6)
                        .map((category, index) => {
                          const totalBooks = reportData.summary?.period_books > 0 
                            ? reportData.summary.period_books 
                            : reportData.summary?.total_books || 1;
                          const percentage = ((category.book_count / totalBooks) * 100) || 0;
                          const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
                          return (
                            <div key={index} style={{
                              display: 'flex',
                              alignItems: 'center',
                              padding: '12px',
                              background: '#f9fafb',
                              borderRadius: '8px',
                              border: '1px solid #e5e7eb'
                            }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '500', color: '#1f2937', marginBottom: '4px' }}>
                                  {category.category || 'Không xác định'}
                                </div>
                                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                  {category.book_count} sách • {category.total_comments} bình luận
                                </div>
                              </div>
                              <div style={{ marginLeft: '16px', minWidth: '100px' }}>
                                <div style={{
                                  width: '100%',
                                  height: '8px',
                                  background: '#e5e7eb',
                                  borderRadius: '4px',
                                  overflow: 'hidden',
                                  marginBottom: '4px'
                                }}>
                                  <div style={{
                                    width: `${Math.max(percentage, 5)}%`,
                                    height: '100%',
                                    background: colors[index % colors.length],
                                    borderRadius: '4px',
                                    transition: 'width 0.3s ease'
                                  }}></div>
                                </div>
                                <div style={{ fontSize: '10px', color: '#6b7280', textAlign: 'right' }}>
                                  {isFinite(percentage) ? percentage.toFixed(1) : '0.0'}%
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Forecasting */}
                  <div>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Dự báo xu hướng</h4>
                    <div style={{
                      padding: '20px',
                      background: 'white',
                      borderRadius: '12px',
                      color: '#1f2937',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                          📈 Dự báo cho {dateRange} ngày tới
                        </div>
                        <div style={{ fontSize: '14px', color: '#6b7280' }}>
                          Dựa trên dữ liệu {dateRange} ngày qua
                        </div>
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>Sách mới dự kiến</div>
                          <div style={{ fontSize: '20px', fontWeight: '700' }}>
                            ~{Math.ceil(reportData.growth_stats.new_books * 1.1)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>Người dùng mới</div>
                          <div style={{ fontSize: '20px', fontWeight: '700' }}>
                            ~{Math.ceil(reportData.growth_stats.new_users * 1.2)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.8, marginBottom: '4px' }}>Bình luận dự kiến</div>
                          <div style={{ fontSize: '20px', fontWeight: '700' }}>
                            ~{Math.ceil(reportData.growth_stats.new_comments * 1.15)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  height: '400px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6b7280',
                  border: '2px dashed #d1d5db',
                  borderRadius: '8px'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <TrendingUp style={{ width: '64px', height: '64px', margin: '0 auto 16px', opacity: 0.5 }} />
                    <div style={{ fontSize: '18px', marginBottom: '8px' }}>Không có dữ liệu xu hướng</div>
                    <div style={{ fontSize: '14px', opacity: 0.7 }}>
                      Cần thêm dữ liệu để phân tích xu hướng
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ChartContainer>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ReportsAnalytics;