import mongoose, { Document, Schema } from "mongoose";
import mongooseDelete from "mongoose-delete";

/**
 * Interface cho Submission document
 * Một Submission = 1 lần nộp bài, liên kết với:
 * - User (người nộp)
 * - Problem (bài tập)
 * - Match (trận Online 1v1) hoặc Room (Room Battle) — chỉ 1 trong 2
 */
export interface ISubmission extends Document {
    user: mongoose.Types.ObjectId;    // Người nộp (ref User)
    username?: string;                 // Username (lưu thêm string để truy vấn dễ hơn)
    problem: mongoose.Types.ObjectId; // Bài tập (ref Problem)
    match: mongoose.Types.ObjectId | null;  // Trận Online Match (null nếu là Room Battle)
    room: mongoose.Types.ObjectId | null;   // Phòng Room Battle (null nếu là Online Match)
    code: string;                     // Source code người dùng nộp
    language: string;                 // Ngôn ngữ lập trình (ID Judge0)
    status: "Pending" | "Accepted" | "Wrong Answer" | "Runtime Error"; // Kết quả chấm
    executionTime: number;            // Thời gian thực thi trung bình (ms)
    memoryUsage: number;              // Bộ nhớ sử dụng trung bình (KB)
    results: mongoose.Types.ObjectId[]; // Kết quả từng test case (chưa dùng)
    grade: number;                    // Số test case đúng / tổng
    createdAt: Date;                  // Thời điểm nộp
    timeSubmission: number;           // Thời gian còn lại khi nộp (giây, dùng cho ranking)
  }
  
const submissionSchema = new Schema<ISubmission>(
    {
      user: { type: Schema.Types.ObjectId, ref: "User", required: false },
      username: { type: String, required: false },
      problem: { type: Schema.Types.ObjectId, ref: "Problem", required: true },
      match: { type: Schema.Types.ObjectId, ref: "Match", default: null },  // Online Match
      room: { type: Schema.Types.ObjectId, ref: "RoomBattle", default: null }, // Room Battle
      code: { type: String, required: true },
      language: { type: String, required: true },
      status: { type: String, enum: ["Pending", "Accepted", "Wrong Answer", "Runtime Error"], default: "Pending" },
      executionTime: { type: Number, default: 0 },
      memoryUsage: { type: Number, default: 0 },
      grade: { type: Number, default:0},        // Số điểm (số test case đúng)
      timeSubmission:{ type: Number }            // Thời gian nộp tính theo giây còn lại
    },
    { timestamps: true }
  );
  
submissionSchema.plugin(mongooseDelete, { deletedAt: true, overrideMethods: "all" });

export default mongoose.model<ISubmission>("Submission", submissionSchema);