# LopHocOnline

Ứng dụng web quản lý lớp học trực tuyến (E-Learning) hỗ trợ 3 vai trò người dùng: **Học viên (Student)**, **Giảng viên (Teacher)** và **Quản trị viên (Admin)**.

## Công nghệ sử dụng

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js, Express, TypeScript, MongoDB (Mongoose), JWT, Multer

## Chức năng chính

- **Xác thực & phân quyền:** Đăng ký, đăng nhập và bảo vệ route theo vai trò (`student`, `teacher`, `admin`).
- **Học viên:** Xem danh mục khóa học, đăng ký khóa học, theo dõi tiến độ, nộp bài tập, làm bài kiểm tra trắc nghiệm (Quiz) và xem lịch học.
- **Giảng viên:** Tạo và chỉnh sửa khóa học, quản lý bài tập, chấm điểm bài nộp và theo dõi kết quả quiz.
- **Quản trị viên:** Quản lý người dùng, danh mục, khóa học và xem thống kê tổng quan.

## Cấu trúc thư mục

```text
LopHocOnline/
├── Backend/     # API server (Express + TypeScript + MongoDB)
└── Frontend/    # Giao diện web (React + Vite + Tailwind CSS)
```

## Yêu cầu môi trường

- [Node.js](https://nodejs.org/) (khuyến nghị bản LTS) và `npm`
- MongoDB (MongoDB Local hoặc MongoDB Atlas)

## Hướng dẫn cài đặt và khởi chạy

### 1. Cấu hình biến môi trường

Tạo file `.env` trong thư mục `Backend/` với các biến sau:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/lophoconline
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:5173
```

> **Lưu ý:** Nếu Frontend gọi API ở địa chỉ khác `http://localhost:5000/api`, có thể cấu hình thêm `VITE_API_URL` trong file `Frontend/.env`.

### 2. Khởi chạy Backend

Mở terminal tại thư mục gốc dự án và chạy:

```bash
cd Backend
npm install
```

**(Tuỳ chọn)** Tạo dữ liệu tài khoản mẫu (`admin@example.com`, `teacher@example.com`, `student@example.com` — mật khẩu: `123456`):

```bash
npm run seed
```

Chạy server ở chế độ phát triển (dev):

```bash
npm run dev
```

Hoặc build và chạy ở chế độ production:

```bash
npm run build
npm start
```

Backend mặc định chạy tại: `http://localhost:5000`

### 3. Khởi chạy Frontend

Mở một terminal khác tại thư mục gốc dự án và chạy:

```bash
cd Frontend
npm install
npm run dev
```

Hoặc build và xem bản production:

```bash
npm run build
npm run preview
```

Frontend mặc định chạy tại: `http://localhost:5173`
