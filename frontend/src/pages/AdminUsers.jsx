import React, { useState, useEffect } from "react";
import { UserPlus, RefreshCw } from "lucide-react"; // Import icon
import SimpleAddUserModal from "../components/SimpleAddUserModal"; // Import Modal thêm user

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // State để điều khiển hiển thị Modal
  const [showAddModal, setShowAddModal] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        "http://localhost/webdocsach/backend/api/admin-users.php"
      );
      const data = await response.json();

      if (data.success && data.data && data.data.users) {
        setUsers(data.data.users);
        setError("");
      } else {
        setError("Failed: " + (data.message || "Unknown"));
      }
    } catch (err) {
      setError("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Hàm xử lý khi thêm thành công -> Load lại danh sách
  const handleUserAdded = () => {
    loadUsers();
    setShowAddModal(false);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      {/* Header section với nút Thêm người dùng */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        marginBottom: "20px"
      }}>
        <h1 style={{ margin: 0 }}> Quản lý Người dùng</h1>
        
        <div style={{ display: "flex", gap: "10px" }}>
            <button 
                onClick={loadUsers}
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "1px solid #ddd",
                    backgroundColor: "white",
                    cursor: "pointer"
                }}
            >
                <RefreshCw size={18} /> Làm mới
            </button>

            <button
                onClick={() => setShowAddModal(true)}
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    fontWeight: "600",
                    cursor: "pointer",
                    boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
                }}
            >
                <UserPlus size={18} /> Thêm người dùng
            </button>
        </div>
      </div>

      {/* Debug Info (Có thể xóa sau này) */}
      <div
        style={{
          backgroundColor: "#f8f9fa",
          padding: "10px",
          margin: "10px 0",
          borderRadius: "8px",
          fontSize: "0.85rem",
          color: "#666"
        }}
      >
        <strong>System Status:</strong> Users: {users.length} | Loading: {loading ? "Yes" : "No"} | Error: {error || "None"}
      </div>

      {loading && <div style={{textAlign: "center", padding: "20px"}}>Đang tải dữ liệu...</div>}
      {error && <div style={{ color: "red", padding: "10px", backgroundColor: "#fee2e2", borderRadius: "8px" }}> {error}</div>}

      {/* Grid hiển thị user đẹp hơn */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", 
        gap: "20px",
        marginTop: "20px"
      }}>
        {users.map((user) => (
          <div
            key={user.id}
            style={{ 
                border: "1px solid #e5e7eb", 
                borderRadius: "12px",
                padding: "20px",
                backgroundColor: "white",
                boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                display: "flex",
                flexDirection: "column",
                gap: "8px"
            }}
          >
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "start"}}>
                <h3 style={{ margin: 0, color: "#1f2937" }}>{user.username}</h3>
                <span style={{
                    padding: "4px 8px",
                    borderRadius: "9999px",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    backgroundColor: user.role === "admin" ? "#e0e7ff" : "#f3f4f6",
                    color: user.role === "admin" ? "#4338ca" : "#374151"
                }}>
                    {user.role || "user"}
                </span>
            </div>
            
            <p style={{ margin: 0, color: "#6b7280", fontSize: "0.9rem" }}>{user.email}</p>
            {user.full_name && <p style={{ margin: 0, color: "#374151" }}> {user.full_name}</p>}
            
            <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid #f3f4f6" }}>
                <span style={{ 
                    color: user.is_active === 1 ? "#059669" : "#dc2626",
                    fontWeight: "500",
                    fontSize: "0.9rem"
                }}>
                    {user.is_active === 1 ? " Đang hoạt động" : " Đã khóa"}
                </span>
            </div>
          </div>
        ))}
      </div>

      {/* Hiển thị Modal khi state showAddModal là true */}
      {showAddModal && (
        <SimpleAddUserModal 
          onClose={() => setShowAddModal(false)} 
          onUserAdded={handleUserAdded}
        />
      )}
    </div>
  );
}

export default AdminUsers;
