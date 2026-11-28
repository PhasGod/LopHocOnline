import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('Biến môi trường MONGO_URI chưa được cấu hình trong file .env');
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(` MongoDB Connected: ${conn.connection.host}`);
  } catch (error: any) {
    console.error(` Error: ${error.message}`);
    process.exit(1); // Dừng server nếu không kết nối được database
  }
};

export default connectDB;
