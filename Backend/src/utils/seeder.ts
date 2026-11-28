import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User';
import { Role } from '../types';

// Nạp file cấu hình môi trường .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config(); // Fallback nếu chạy ở thư mục khác

interface DefaultUserSeed {
  name: string;
  email: string;
  password: string;
  role: Role;
  isBlocked: boolean;
}

const defaultUsers: DefaultUserSeed[] = [
  {
    name: 'Quản trị viên (Admin)',
    email: 'admin@example.com',
    password: '123456',
    role: 'admin',
    isBlocked: false,
  },
  {
    name: 'Giảng viên Mẫu (Teacher)',
    email: 'teacher@example.com',
    password: '123456',
    role: 'teacher',
    isBlocked: false,
  },
  {
    name: 'Học viên Mẫu (Student)',
    email: 'student@example.com',
    password: '123456',
    role: 'student',
    isBlocked: false,
  },
];

const seedData = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error('❌ Lỗi: MONGO_URI chưa được cấu hình trong file .env');
    process.exit(1);
  }

  try {
    console.log('⏳ Đang kết nối đến cơ sở dữ liệu MongoDB...');
    const conn = await mongoose.connect(mongoUri);
    console.log(`✅ Kết nối thành công: ${conn.connection.host}`);

    console.log('\n🚀 Bắt đầu nạp dữ liệu tài khoản mẫu...');

    for (const item of defaultUsers) {
      // Nếu tài khoản đã tồn tại, xóa để cập nhật mới với mật khẩu và role chuẩn
      const existingUser = await User.findOne({ email: item.email.toLowerCase() });
      if (existingUser) {
        await User.deleteOne({ email: item.email.toLowerCase() });
        console.log(`  🔄 Đã làm mới tài khoản cũ: ${item.email}`);
      }

      // Tạo người dùng mới qua User.create để kích hoạt middleware pre('save') hash mật khẩu
      await User.create({
        name: item.name,
        email: item.email.toLowerCase(),
        password: item.password,
        role: item.role,
        isBlocked: item.isBlocked,
      });

      console.log(`  ✓ Đã tạo tài khoản: ${item.email} | Mật khẩu: ${item.password} | Vai trò: [${item.role}]`);
    }

    console.log('\n🎉 Hoàn thành nạp 3 tài khoản mặc định vào Database thành công!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error: unknown) {
    const err = error as Error;
    console.error(`\n❌ Đã xảy ra lỗi khi nạp dữ liệu: ${err.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// Thực thi nạp dữ liệu
seedData();
