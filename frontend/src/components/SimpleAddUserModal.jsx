// Simple Add User Modal Component - Temporary fix
import React, { useState } from 'react';
import { X, Save } from 'lucide-react';

const SimpleAddUserModal = ({ onClose, onUserAdded }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    confirmPassword: '',
    role: 'user',
    phone: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.username.trim()) {
      newErrors.username = 'Tên đăng nhập là bắt buộc';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Tên đăng nhập phải có ít nhất 3 ký tự';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Tên đăng nhập phải có ít nhất 3 ký tự';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email là bắt buộc';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email không hợp lệ';
    }
    
    if (!formData.password) {
      newErrors.password = 'Mật khẩu là bắt buộc';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      const { confirmPassword, ...submitData } = formData;
      
      const response = await fetch('http://localhost/webdocsach/backend/api/users/add.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify(submitData)
      });

      const data = await response.json();
      
      if (data.success) {
        alert('✅ Tạo tài khoản thành công!');
        onUserAdded();
        onClose();
      } else {
        alert('❌ ' + (data.message || 'Không thể thêm người dùng'));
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
        background: 'white',
        borderRadius: '16px',
        padding: '2rem',
        width: '90%',
        maxWidth: '700px',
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
          <h3 style={{ 
            color: '#1f2937', 
            margin: 0, 
            fontSize: '1.8rem',
            fontWeight: '600'
          }}>
            Tạo tài khoản mới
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
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {/* Username and Email */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Tên đăng nhập *
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: errors.username ? '2px solid #ef4444' : '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập tên đăng nhập"
                />
                {errors.username && (
                  <span style={{ color: '#fca5a5', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                    {errors.username}
                  </span>
                )}
              </div>
              
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: errors.email ? '2px solid #ef4444' : '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập email"
                />
                {errors.email && (
                  <span style={{ color: '#fca5a5', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                    {errors.email}
                  </span>
                )}
              </div>
            </div>

            {/* Full Name and Phone */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Họ và tên
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập họ và tên"
                />
              </div>
              
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập số điện thoại"
                />
              </div>
            </div>

            {/* Password and Confirm Password */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: errors.username ? '2px solid #ef4444' : '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập mật khẩu"
                />
                {errors.password && (
                  <span style={{ color: '#fca5a5', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                    {errors.password}
                  </span>
                )}
              </div>
              
              <div>
                <label style={{ 
                  color: '#374151', 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: '500'
                }}>
                  Xác nhận mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: errors.username ? '2px solid #ef4444' : '1px solid #d1d5db',
                    background: 'white',
                    color: '#374151',
                    fontSize: '1rem'
                  }}
                  placeholder="Nhập lại mật khẩu"
                />
                {errors.confirmPassword && (
                  <span style={{ color: '#fca5a5', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                    {errors.confirmPassword}
                  </span>
                )}
              </div>
            </div>

            {/* Role */}
            <div>
              <label style={{ 
                color: '#374151', 
                display: 'block', 
                marginBottom: '0.5rem',
                fontWeight: '500'
              }}>
                Vai trò
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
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

          {/* Action Buttons */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            marginTop: '2rem',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              style={{
                background: '#f3f4f6',
                color: '#6b7280',
                border: '1px solid #d1d5db',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                fontWeight: '500'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                background: isLoading ? 'rgba(16,185,129,0.5)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#374151',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '1rem',
                fontWeight: '500'
              }}
            >
              {isLoading ? (
                <>
                  <span>⌛</span>
                  Đang tạo...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Tạo tài khoản
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SimpleAddUserModal;

