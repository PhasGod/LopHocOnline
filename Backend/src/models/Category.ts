import mongoose, { Schema, Model } from 'mongoose';
import { ICategoryDocument } from '../types';

const categorySchema = new Schema<ICategoryDocument>(
  {
    name: {
      type: String,
      required: [true, 'Vui lòng nhập tên danh mục'],
      unique: true,
      trim: true,
      maxlength: [100, 'Tên danh mục không được vượt quá 100 ký tự']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Mô tả không được vượt quá 500 ký tự']
    }
  },
  {
    timestamps: true
  }
);

const Category: Model<ICategoryDocument> = mongoose.model<ICategoryDocument>('Category', categorySchema);

export default Category;
