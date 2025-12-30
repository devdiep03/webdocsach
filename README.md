# WebĐọcSách AI - Ứng dụng đọc sách tích hợp AI

Ứng dụng đọc sách hiện đại với tích hợp AI để hỗ trợ người dùng trong việc đọc và hiểu sách tốt hơn.

## 🚀 Tính năng chính

### Người dùng (User)

- ✅ Đăng ký/Đăng nhập tài khoản
- ✅ Duyệt thư viện sách theo danh mục
- ✅ Tìm kiếm sách nâng cao
- ✅ Đọc sách online với giao diện thân thiện
- ✅ Theo dõi tiến độ đọc
- ✅ Đánh giá và review sách
- ✅ Chat với AI về nội dung sách
- ✅ Nhận gợi ý sách từ AI
- ✅ Bookmark và lưu sách yêu thích

### Quản trị viên (Admin)

- ✅ Quản lý người dùng
- ✅ Thêm/sửa/xóa sách
- ✅ Quản lý danh mục sách
- ✅ Upload file PDF
- ✅ Xem thống kê sử dụng
- ✅ Quản lý đánh giá và bình luận

### AI Features

- ✅ Chat bot thông minh
- ✅ Tóm tắt nội dung sách
- ✅ Giải đáp thắc mắc về sách
- ✅ Gợi ý sách dựa trên sở thích
- ✅ Phân tích cảm xúc từ reviews

## 🛠 Công nghệ sử dụng

### Backend

- **PHP 8.0+** - REST API
- **MySQL 8.0+** - Database
- **JWT** - Authentication
- **OpenAI GPT-3.5-turbo** - AI Integration

### Frontend

- **React 18** - UI Framework
- **Vite** - Build Tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Zustand** - State Management
- **Axios** - HTTP Client
- **React Hot Toast** - Notifications
- **Heroicons** - Icons

## 📋 Yêu cầu hệ thống

- **XAMPP** (Apache, MySQL, PHP 8.0+)
- **Node.js 18+** và **npm**
- **OpenAI API Key** (để sử dụng tính năng AI)

## ⚙️ Cài đặt và chạy ứng dụng

### 1. Chuẩn bị Database

1. Mở XAMPP và khởi động **Apache** và **MySQL**
2. Truy cập **phpMyAdmin** (http://localhost/phpmyadmin)
3. Tạo database mới tên `webdocsach`
4. Import file `webdocsach_database.sql` vào database

### 2. Cấu hình Backend

1. Copy folder `backend` vào thư mục `htdocs` của XAMPP
2. Đảm bảo đường dẫn: `C:/xampp/htdocs/webdocsach/backend/`
3. Cập nhật file `backend/config/database.php` nếu cần thiết:
   ```php
   private $host = "localhost";
   private $db_name = "webdocsach";
   private $username = "root";
   private $password = "";
   ```

### 3. Test API Backend

1. Mở file `api-test.html` trong trình duyệt
2. Test các endpoint:
   - Test Connection
   - Đăng nhập với tài khoản demo
   - Lấy danh sách sách
   - Test AI Chat

### 4. Cài đặt Frontend

```bash
# Di chuyển vào thư mục frontend
cd frontend

# Cài đặt dependencies
npm install

# Chạy development server
npm run dev
```

### 5. Cấu hình API Key (Tùy chọn)

Để sử dụng tính năng AI, thêm OpenAI API key vào `backend/config/database.php`:

```php
// Thêm vào cuối file
const OPENAI_API_KEY = 'your-openai-api-key-here';
```

## 👥 Tài khoản Demo

### Admin

- **Username:** `admin`
- **Password:** `admin123`

### User

- **Username:** `user1`
- **Password:** `user123`

## 📁 Cấu trúc thư mục

```
webdocsach/
├── backend/                 # PHP Backend API
│   ├── api/                # API endpoints
│   ├── classes/            # PHP classes
│   ├── config/             # Cấu hình database
│   └── uploads/            # File uploads
├── frontend/               # React Frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── store/          # Zustand stores
│   │   └── styles/         # CSS styles
│   └── public/             # Static files
├── webdocsach_database.sql # Database schema
└── api-test.html          # API test tool
```

## 🌐 API Endpoints

### Authentication

- `POST /api/auth/login.php` - Đăng nhập
- `POST /api/auth/register.php` - Đăng ký

### Books

- `GET /api/books/index.php` - Lấy danh sách sách
- `GET /api/books/detail.php?id={id}` - Chi tiết sách
- `POST /api/books/create.php` - Thêm sách mới (Admin)

### Categories

- `GET /api/categories/index.php` - Lấy danh mục

### Reading Progress

- `GET /api/reading/progress.php` - Lấy tiến độ đọc
- `POST /api/reading/update.php` - Cập nhật tiến độ

### AI Chat

- `POST /api/ai/chat.php` - Chat với AI
- `GET /api/ai/history.php` - Lịch sử chat

## 🎯 URL ứng dụng

- **Frontend:** http://localhost:5173 (hoặc port do Vite assign)
- **Backend API:** http://localhost/webdocsach/backend/api
- **API Test:** Mở file `api-test.html`

## 🔧 Troubleshooting

### Lỗi kết nối Database

- Kiểm tra XAMPP đã khởi động MySQL
- Kiểm tra thông tin kết nối trong `database.php`
- Đảm bảo database `webdocsach` đã được tạo

### Lỗi CORS

- Đảm bảo backend đã cấu hình CORS headers
- Kiểm tra file `database.php` có xử lý CORS

### Lỗi AI Chat

- Cần OpenAI API Key hợp lệ
- Kiểm tra kết nối internet
- Xem log lỗi trong browser console

## 📝 Ghi chú

- Ứng dụng được phát triển cho mục đích demo/học tập
- Để production cần thêm security measures
- Database có sẵn sample data để test
- Frontend responsive, tương thích mobile

## 🤝 Đóng góp

1. Fork repository
2. Tạo feature branch
3. Commit changes
4. Push to branch
5. Tạo Pull Request

## 📄 License

MIT License - Xem file LICENSE để biết thêm chi tiết.
