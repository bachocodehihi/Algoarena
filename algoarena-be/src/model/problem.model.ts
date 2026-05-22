import mongoose, { Document, Schema } from "mongoose";
import mongooseDelete from "mongoose-delete";

/**
 * Interface định nghĩa kiểu dữ liệu cho Problem document
 */
export interface IProblem extends Document {
  title: string;                             // Tiêu đề bài tập
  description: string;                       // Mô tả bài toán (HTML rich text)
  difficulty: mongoose.Types.ObjectId[];     // Mảng độ khó (ref đến Rank)
  author: mongoose.Types.ObjectId;           // Tác giả bài toán (ref đến User)
  testCases: mongoose.Types.ObjectId[];      // Danh sách test case (ref đến TestCase)
  algorithmTypes: mongoose.Types.ObjectId[]; // Loại thuật toán liên quan
  createdAt: Date;                           // Ngày tạo
  timeout: number;                           // Thời gian timeout cho mỗi test case (ms), mặc định 5000ms
  startDate: Date;                           // Ngày bắt đầu (bài thi có thời hạn)
  endDate: Date;                             // Ngày kết thúc (null = bài thường, luôn mở)
  source_code: String;                       // Code mẫu (dự phòng, không bắt buộc)
}

const problemSchema = new Schema<IProblem>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    difficulty: [{ type: Schema.Types.ObjectId, required: true, ref: "Rank" }],
    author: { type: Schema.Types.ObjectId, ref: "User", required: false },
    testCases: [{ type: Schema.Types.ObjectId, ref: "TestCase" }],
    algorithmTypes: [{ type: Schema.Types.ObjectId, ref: "AlgorithmType" }],
    timeout: { type: Number, default: 5000 },     // 5000ms = 5 giây mặc định
    startDate: { type: Date, default: Date.now() }, // Mặc định mở ngay
    endDate: { type: Date },                        // Không set = bài luôn mở
    source_code: { type: String },
  },
  { timestamps: true }
);

// Soft delete: thêm plugin để không xóa cứng khỏi DB
problemSchema.plugin(mongooseDelete, {
  deletedAt: true,
  overrideMethods: "all",
});

export default mongoose.model<IProblem>("Problem", problemSchema);
