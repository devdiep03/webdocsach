import React, { useState, useEffect } from 'react';
import { 
  Settings, Globe, Mail, Shield, Database, FileText,
  Save, Upload, Download, RefreshCw, AlertTriangle,
  Check, X, Eye, EyeOff, Server, Clock
} from 'lucide-react';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    // Website Configuration
    site_name: 'WebDocSach',
    site_description: 'Thư viện sách điện tử miễn phí',
    site_logo: '',
    site_favicon: '',
    site_url: 'http://localhost:5177',
    maintenance_mode: false,
    
    // Email Configuration  
    email_smtp_host: 'smtp.gmail.com',
    email_smtp_port: '587',
    email_smtp_username: '',
    email_smtp_password: '',
    email_from_address: 'noreply@webdocsach.com',
    email_from_name: 'WebDocSach',
    
    // Security Settings
    enable_registration: true,
    enable_comments: true,
    require_email_verification: false,
    max_login_attempts: 5,
    session_timeout: 3600,
    enable_two_factor: false,
    
    // System Settings
    backup_frequency: 'daily',
    log_level: 'info',
    cache_duration: 3600,
    max_file_size: 50,
    allowed_file_types: 'pdf,epub,doc,docx'
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('website');
  const [showPasswords, setShowPasswords] = useState(false);
  const [backupStatus, setBackupStatus] = useState(null);
  const [systemLogs, setSystemLogs] = useState([]);

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
    loadBackupStatus();
    loadSystemLogs();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost/webdocsach/backend/api/system/settings.php', {
        method: 'GET',
        headers: {
          'Origin': 'http://localhost:5177'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.settings) {
          setSettings(prev => ({ ...prev, ...data.settings }));
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Không thể tải cài đặt hệ thống' });
    } finally {
      setLoading(false);
    }
  };

  const loadBackupStatus = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/system/backup-status.php', {
        headers: { 'Origin': 'http://localhost:5177' }
      });
      if (response.ok) {
        const data = await response.json();
        setBackupStatus(data.backup_status);
      }
    } catch (error) {
      console.error('Error loading backup status:', error);
    }
  };

  const loadSystemLogs = async () => {
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/system/logs.php', {
        headers: { 'Origin': 'http://localhost:5177' }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSystemLogs(data.logs || []);
        }
      }
    } catch (error) {
      console.error('Error loading system logs:', error);
    }
  };

  const handleInputChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch('http://localhost/webdocsach/backend/api/system/settings.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({ settings: Object.entries(settings).map(([key, value]) => ({
          key,
          value,
          type: typeof value
        })) })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMessage({ type: 'success', text: 'Cài đặt đã được lưu thành công!' });
        } else {
          setMessage({ type: 'error', text: data.message || 'Có lỗi xảy ra khi lưu cài đặt' });
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Không thể lưu cài đặt hệ thống' });
    } finally {
      setSaving(false);
    }
  };

  const createBackup = async () => {
    try {
      setMessage({ type: 'info', text: 'Đang tạo backup...' });
      const response = await fetch('http://localhost/webdocsach/backend/api/create-backup.php', {
        method: 'POST',
        headers: { 'Origin': 'http://localhost:5177' }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMessage({ type: 'success', text: 'Backup đã được tạo thành công!' });
          loadBackupStatus();
        } else {
          setMessage({ type: 'error', text: data.message || 'Không thể tạo backup' });
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi tạo backup' });
    }
  };

  const restoreBackup = async (backupFile) => {
    if (!confirm(`Bạn có chắc muốn khôi phục từ backup "${backupFile}"? Điều này sẽ ghi đè dữ liệu hiện tại.`)) {
      return;
    }
    
    try {
      setMessage({ type: 'info', text: 'Đang khôi phục backup...' });
      const response = await fetch('http://localhost/webdocsach/backend/api/restore-backup.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5177'
        },
        body: JSON.stringify({ backup_file: backupFile })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMessage({ type: 'success', text: 'Khôi phục backup thành công!' });
          loadSettings();
        } else {
          setMessage({ type: 'error', text: data.message || 'Không thể khôi phục backup' });
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi khôi phục backup' });
    }
  };

  const clearLogs = async () => {
    if (!confirm('Bạn có chắc muốn xóa tất cả logs hệ thống?')) {
      return;
    }
    
    try {
      const response = await fetch('http://localhost/webdocsach/backend/api/clear-logs.php', {
        method: 'DELETE',
        headers: { 'Origin': 'http://localhost:5177' }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMessage({ type: 'success', text: 'Logs đã được xóa thành công!' });
          loadSystemLogs();
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Không thể xóa logs' });
    }
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '400px',
        color: '#6b7280'
      }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw style={{ width: '48px', height: '48px', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }} />
          <div>Đang tải cài đặt hệ thống...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '32px',
        marginBottom: '32px',
        color: '#1f2937',
        border: '1px solid #e5e7eb',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h1 style={{ 
          fontSize: '32px', 
          fontWeight: '700', 
          margin: '0',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <Settings style={{ width: '36px', height: '36px' }} />
          Cài đặt Hệ thống
        </h1>
      </div>

      {/* Message */}
      {message.text && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '24px',
          background: message.type === 'success' ? '#f0fdf4' : 
                     message.type === 'error' ? '#fef2f2' : '#eff6ff',
          border: `1px solid ${message.type === 'success' ? '#dcfce7' : 
                                message.type === 'error' ? '#fecaca' : '#dbeafe'}`,
          color: message.type === 'success' ? '#166534' : 
                 message.type === 'error' ? '#dc2626' : '#1d4ed8',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {message.type === 'success' && <Check style={{ width: '16px', height: '16px' }} />}
          {message.type === 'error' && <X style={{ width: '16px', height: '16px' }} />}
          {message.type === 'info' && <RefreshCw style={{ width: '16px', height: '16px' }} />}
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {[
          { id: 'website', label: 'Cấu hình Website', icon: Globe },
          { id: 'email', label: 'Email Template', icon: Mail },
          { id: 'security', label: 'Cài đặt Bảo mật', icon: Shield },
          { id: 'backup', label: 'Backup & Restore', icon: Database },
          { id: 'logs', label: 'Logs Hệ thống', icon: FileText }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '12px 20px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === tab.id ? '#3b82f6' : '#f9fafb',
              color: activeTab === tab.id ? 'white' : '#6b7280',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
          >
            <tab.icon style={{ width: '16px', height: '16px' }} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        border: '1px solid #e5e7eb'
      }}>
        
        {/* Website Configuration Tab */}
        {activeTab === 'website' && (
          <div>
            <h2 style={{ margin: '0 0 24px 0', color: '#1f2937', fontSize: '20px', fontWeight: '600' }}>
              Cấu hình Website
            </h2>
            
            <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Tên Website
                </label>
                <input
                  type="text"
                  value={settings.site_name}
                  onChange={(e) => handleInputChange('site_name', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="WebDocSach"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  URL Website
                </label>
                <input
                  type="url"
                  value={settings.site_url}
                  onChange={(e) => handleInputChange('site_url', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="http://localhost:5177"
                />
              </div>
              
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Mô tả Website
                </label>
                <textarea
                  value={settings.site_description}
                  onChange={(e) => handleInputChange('site_description', e.target.value)}
                  rows="3"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                  placeholder="Thư viện sách điện tử miễn phí"
                />
              </div>
              
              <div>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px',
                  cursor: 'pointer',
                  userSelect: 'none'
                }}>
                  <input
                    type="checkbox"
                    checked={settings.maintenance_mode}
                    onChange={(e) => handleInputChange('maintenance_mode', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span style={{ fontWeight: '500', color: '#374151' }}>
                    Chế độ bảo trì
                  </span>
                </label>
                <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 24px' }}>
                  Kích hoạt để tạm ngừng truy cập website
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Email Configuration Tab */}
        {activeTab === 'email' && (
          <div>
            <h2 style={{ margin: '0 0 24px 0', color: '#1f2937', fontSize: '20px', fontWeight: '600' }}>
              Cấu hình Email
            </h2>
            
            <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  SMTP Host
                </label>
                <input
                  type="text"
                  value={settings.email_smtp_host}
                  onChange={(e) => handleInputChange('email_smtp_host', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="smtp.gmail.com"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  SMTP Port
                </label>
                <input
                  type="number"
                  value={settings.email_smtp_port}
                  onChange={(e) => handleInputChange('email_smtp_port', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="587"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  SMTP Username
                </label>
                <input
                  type="email"
                  value={settings.email_smtp_username}
                  onChange={(e) => handleInputChange('email_smtp_username', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="your-email@gmail.com"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  SMTP Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={settings.email_smtp_password}
                    onChange={(e) => handleInputChange('email_smtp_password', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 40px 12px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                    placeholder="App password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#6b7280'
                    }}
                  >
                    {showPasswords ? <EyeOff style={{ width: '16px', height: '16px' }} /> : <Eye style={{ width: '16px', height: '16px' }} />}
                  </button>
                </div>
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Email gửi đi
                </label>
                <input
                  type="email"
                  value={settings.email_from_address}
                  onChange={(e) => handleInputChange('email_from_address', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="noreply@webdocsach.com"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Tên người gửi
                </label>
                <input
                  type="text"
                  value={settings.email_from_name}
                  onChange={(e) => handleInputChange('email_from_name', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="WebDocSach"
                />
              </div>
            </div>
          </div>
        )}

        {/* Security Settings Tab */}
        {activeTab === 'security' && (
          <div>
            <h2 style={{ margin: '0 0 24px 0', color: '#1f2937', fontSize: '20px', fontWeight: '600' }}>
              Cài đặt Bảo mật
            </h2>
            
            <div style={{ display: 'grid', gap: '24px' }}>
              <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
                <div>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}>
                    <input
                      type="checkbox"
                      checked={settings.enable_registration}
                      onChange={(e) => handleInputChange('enable_registration', e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span style={{ fontWeight: '500', color: '#374151' }}>
                      Cho phép đăng ký mới
                    </span>
                  </label>
                </div>
                
                <div>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}>
                    <input
                      type="checkbox"
                      checked={settings.enable_comments}
                      onChange={(e) => handleInputChange('enable_comments', e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span style={{ fontWeight: '500', color: '#374151' }}>
                      Cho phép bình luận
                    </span>
                  </label>
                </div>
                
                <div>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}>
                    <input
                      type="checkbox"
                      checked={settings.require_email_verification}
                      onChange={(e) => handleInputChange('require_email_verification', e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span style={{ fontWeight: '500', color: '#374151' }}>
                      Xác thực email
                    </span>
                  </label>
                </div>
                
                <div>
                  <label style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}>
                    <input
                      type="checkbox"
                      checked={settings.enable_two_factor}
                      onChange={(e) => handleInputChange('enable_two_factor', e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span style={{ fontWeight: '500', color: '#374151' }}>
                      Xác thực 2 bước
                    </span>
                  </label>
                </div>
              </div>
              
              <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                    Số lần đăng nhập tối đa
                  </label>
                  <input
                    type="number"
                    value={settings.max_login_attempts}
                    onChange={(e) => handleInputChange('max_login_attempts', parseInt(e.target.value))}
                    min="1"
                    max="10"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                    Thời gian session (giây)
                  </label>
                  <input
                    type="number"
                    value={settings.session_timeout}
                    onChange={(e) => handleInputChange('session_timeout', parseInt(e.target.value))}
                    min="300"
                    max="86400"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                    Kích thước file tối đa (MB)
                  </label>
                  <input
                    type="number"
                    value={settings.max_file_size}
                    onChange={(e) => handleInputChange('max_file_size', parseInt(e.target.value))}
                    min="1"
                    max="500"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                  Định dạng file cho phép
                </label>
                <input
                  type="text"
                  value={settings.allowed_file_types}
                  onChange={(e) => handleInputChange('allowed_file_types', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  placeholder="pdf,epub,doc,docx"
                />
                <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                  Các định dạng cách nhau bởi dấu phẩy
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Backup & Restore Tab */}
        {activeTab === 'backup' && (
          <div>
            <h2 style={{ margin: '0 0 24px 0', color: '#1f2937', fontSize: '20px', fontWeight: '600' }}>
              Backup & Restore
            </h2>
            
            <div style={{ display: 'grid', gap: '24px' }}>
              {/* Create Backup */}
              <div style={{
                padding: '20px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                background: '#f9fafb'
              }}>
                <h3 style={{ margin: '0 0 12px 0', color: '#1f2937' }}>Tạo Backup</h3>
                <p style={{ margin: '0 0 16px 0', color: '#6b7280', fontSize: '14px' }}>
                  Tạo bản sao lưu toàn bộ dữ liệu và cấu hình hệ thống
                </p>
                <button
                  onClick={createBackup}
                  style={{
                    padding: '12px 24px',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}
                >
                  <Database style={{ width: '16px', height: '16px' }} />
                  Tạo Backup Ngay
                </button>
              </div>
              
              {/* Backup Settings */}
              <div style={{
                padding: '20px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}>
                <h3 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Cài đặt Backup Tự động</h3>
                <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151' }}>
                      Tần suất backup
                    </label>
                    <select
                      value={settings.backup_frequency}
                      onChange={(e) => handleInputChange('backup_frequency', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '14px'
                      }}
                    >
                      <option value="hourly">Hàng giờ</option>
                      <option value="daily">Hàng ngày</option>
                      <option value="weekly">Hàng tuần</option>
                      <option value="monthly">Hàng tháng</option>
                    </select>
                  </div>
                </div>
              </div>
              
              {/* Backup Status */}
              {backupStatus && (
                <div style={{
                  padding: '20px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}>
                  <h3 style={{ margin: '0 0 16px 0', color: '#1f2937' }}>Backup Gần Nhất</h3>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#6b7280' }}>Thời gian:</span>
                      <span style={{ fontWeight: '500' }}>{backupStatus.last_backup || 'Chưa có backup'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#6b7280' }}>Kích thước:</span>
                      <span style={{ fontWeight: '500' }}>{backupStatus.file_size || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#6b7280' }}>Trạng thái:</span>
                      <span style={{ 
                        color: backupStatus.status === 'success' ? '#10b981' : '#ef4444',
                        fontWeight: '500'
                      }}>
                        {backupStatus.status === 'success' ? 'Thành công' : 'Lỗi'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* System Logs Tab */}
        {activeTab === 'logs' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, color: '#1f2937', fontSize: '20px', fontWeight: '600' }}>
                Logs Hệ thống
              </h2>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={loadSystemLogs}
                  style={{
                    padding: '8px 16px',
                    background: '#6b7280',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px'
                  }}
                >
                  <RefreshCw style={{ width: '14px', height: '14px' }} />
                  Làm mới
                </button>
                <button
                  onClick={clearLogs}
                  style={{
                    padding: '8px 16px',
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px'
                  }}
                >
                  <X style={{ width: '14px', height: '14px' }} />
                  Xóa Logs
                </button>
              </div>
            </div>
            
            <div style={{
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              {systemLogs.length > 0 ? (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {systemLogs.map((log, index) => (
                    <div
                      key={index}
                      style={{
                        padding: '12px 16px',
                        borderBottom: index < systemLogs.length - 1 ? '1px solid #f3f4f6' : 'none',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px'
                      }}
                    >
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: log.level === 'error' ? '#ef4444' : 
                                   log.level === 'warning' ? '#f59e0b' : '#10b981',
                        marginTop: '6px',
                        flexShrink: 0
                      }}></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontWeight: '500', color: '#1f2937', fontSize: '14px' }}>
                            {log.message}
                          </span>
                          <span style={{ color: '#6b7280', fontSize: '12px' }}>
                            {log.timestamp}
                          </span>
                        </div>
                        {log.details && (
                          <div style={{ color: '#6b7280', fontSize: '12px', fontFamily: 'monospace' }}>
                            {log.details}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  padding: '48px',
                  textAlign: 'center',
                  color: '#6b7280'
                }}>
                  <FileText style={{ width: '48px', height: '48px', margin: '0 auto 16px', opacity: 0.5 }} />
                  <div>Không có logs hệ thống</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Save Button */}
      <div style={{
        marginTop: '32px',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '12px'
      }}>
        <button
          onClick={() => loadSettings()}
          style={{
            padding: '12px 24px',
            background: '#6b7280',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          <RefreshCw style={{ width: '16px', height: '16px' }} />
          Làm mới
        </button>
        
        <button
          onClick={saveSettings}
          disabled={saving}
          style={{
            padding: '12px 24px',
            background: saving ? '#9ca3af' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: saving ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          {saving ? (
            <RefreshCw style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
          ) : (
            <Save style={{ width: '16px', height: '16px' }} />
          )}
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SystemSettings;