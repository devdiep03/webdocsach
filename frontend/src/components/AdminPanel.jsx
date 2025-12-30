import React, { useState, useEffect } from "react";
import { useAuthStore } from "../store";

const AdminPanel = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState("comments");
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingComments, setProcessingComments] = useState(new Set());

  // SIMPLE LOGIC: Chỉ approve và refetch data
  const moderateComment = async (commentId, action) => {
    // Prevent multiple clicks
    if (processingComments.has(commentId)) {
      return;
    }
    
    try {
      // Add to processing set
      setProcessingComments(prev => new Set([...prev, commentId]));
      
      // Call API to approve/reject
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/admin/comments.php",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: commentId,
            status: action, // 'approved' or 'rejected'
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        // SIMPLE: Just refetch all data
        await fetchData();
        alert(`Đã ${action === 'approved' ? 'duyệt' : 'từ chối'} bình luận thành công!`);
      } else {
        alert("Lỗi: " + (result.message || "Không thể xử lý"));
      }
    } catch (error) {
      console.error("Error moderating comment:", error);
      alert("Lỗi kết nối");
    } finally {
      // Remove from processing set
      setProcessingComments(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  // SIMPLE: Fetch data với force refresh
  const fetchData = async () => {
    if (!user || user.role !== "admin") return;

    setLoading(true);
    try {
      // Strong cache busting
      const timestamp = Date.now() + Math.random();
      const response = await fetch(
        `http://localhost/webdocsach/backend/api/admin/comments.php?limit=50&_t=${timestamp}`,
        {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        }
      );
      const data = await response.json();

      if (data.success) {
        setComments(data.data?.comments || []);
        console.log("✅ Comments refreshed:", data.data?.comments?.length || 0);
      } else {
        console.error("Error fetching comments:", data.message);
        setComments([]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "comments") {
      fetchData();
    }
  }, [activeTab, user]);

  if (!user || user.role !== "admin") {
    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        <h2>Truy cập bị từ chối</h2>
        <p>Bạn cần quyền admin để truy cập trang này.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1 style={{ color: "#1f2937", marginBottom: "2rem", fontSize: "2rem" }}>
        🛠️ Admin Panel - Quản lý Bình luận Mới
      </h1>

      {loading ? (
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p style={{ marginTop: "1rem", color: "#6b7280" }}>Đang tải dữ liệu...</p>
        </div>
      ) : (
        <div>
          <h3 style={{ color: "#1f2937", marginBottom: "1rem", fontSize: "1.5rem" }}>
            💬 Quản lý Bình luận ({comments.length})
          </h3>
          
          {comments.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  marginTop: "10px",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#e5e7eb" }}>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      ID
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Nội dung
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Người dùng
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Sách
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Trạng thái
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Ngày tạo
                    </th>
                    <th style={{ padding: "12px", border: "1px solid #d1d5db", textAlign: "left" }}>
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comments.map((comment, index) => (
                    <tr
                      key={comment.id}
                      style={{
                        backgroundColor: index % 2 === 0 ? "#f9fafb" : "white",
                      }}
                    >
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        {comment.id}
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db", maxWidth: "300px" }}>
                        <div style={{ 
                          overflow: "hidden", 
                          textOverflow: "ellipsis", 
                          whiteSpace: "nowrap" 
                        }}>
                          {comment.comment_text}
                        </div>
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        {comment.username}
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        {comment.book_title}
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        <span
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            fontSize: "12px",
                            fontWeight: "bold",
                            color: "white",
                            backgroundColor: 
                              comment.status === "approved" ? "#10b981" :
                              comment.status === "pending" ? "#f59e0b" : "#ef4444"
                          }}
                        >
                          {comment.status === "approved" ? "Đã duyệt" :
                           comment.status === "pending" ? "Chờ duyệt" : "Bị từ chối"}
                        </span>
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        {new Date(comment.created_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td style={{ padding: "12px", border: "1px solid #d1d5db" }}>
                        {comment.status === "pending" && !processingComments.has(comment.id) && (
                          <>
                            <button
                              onClick={() => moderateComment(comment.id, "approved")}
                              style={{
                                backgroundColor: "#10b981",
                                color: "white",
                                border: "none",
                                padding: "6px 12px",
                                borderRadius: "4px",
                                cursor: "pointer",
                                marginRight: "5px",
                                fontSize: "12px"
                              }}
                            >
                              ✅ Duyệt
                            </button>
                            <button
                              onClick={() => moderateComment(comment.id, "rejected")}
                              style={{
                                backgroundColor: "#ef4444",
                                color: "white",
                                border: "none",
                                padding: "6px 12px",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "12px"
                              }}
                            >
                              ❌ Từ chối
                            </button>
                          </>
                        )}
                        {processingComments.has(comment.id) && (
                          <span style={{ color: "#6b7280", fontSize: "12px" }}>
                            ⏳ Đang xử lý...
                          </span>
                        )}
                        {comment.status === "approved" && (
                          <span style={{ color: "#10b981", fontSize: "12px" }}>✅ Đã duyệt</span>
                        )}
                        {comment.status === "rejected" && (
                          <span style={{ color: "#ef4444", fontSize: "12px" }}>❌ Đã từ chối</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ textAlign: "center", color: "#6b7280", padding: "2rem" }}>
              Không có bình luận nào.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;