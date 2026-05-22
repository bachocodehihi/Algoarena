import mongoose, { Document, Schema } from "mongoose";

/**
 * Interface định nghĩa kiểu dữ liệu cho Room Battle document
 * Room Battle là phòng do người dùng tự tạo (khác với Online Match tự động ghép cặp)
 */
export interface IRoomBattle extends Document {
  roomId: string;          // Mã phòng (string ngắn, người dùng dùng để tham gia)
  players: string[];       // Danh sách username của người chơi trong phòng
  maxPlayers: number;      // Số người chơi tối đa (2-4), mặc định 4
  createdBy: string;       // Username của người tạo phòng (chủ phòng)
  status: "waiting" | "ongoing" | "finished"; // Trạng thái phòng
  problems: mongoose.Types.ObjectId;  // Bài tập được chọn ngẫu nhiên khi start
  isPrivate: boolean;      // Phòng riêng tư (cần mật khẩu) hay công khai
  submissions: {
    username: string;      // Username người nộp
    submission: mongoose.Types.ObjectId; // Ref đến Submission document
    submittedAt?: Date;    // Thời điểm nộp bài
  }[];
  submitting: string[];    // Danh sách username đang trong quá trình xử lý nộp bài (lock)
  rankings: Array<{
    username: string;
    points: number;        // Số test case đúng
    executionTime: number; // Thời gian thực thi (ms)
    memoryUsage: number;   // Bộ nhớ sử dụng (KB)
    status: string;        // "Accepted" | "Wrong Answer"
    duration: number;      // Thời gian từ lúc bắt đầu đến lúc nộp (ms)
    rank: number;          // Thứ hạng (1 = nhất)
  }>;
  password?: string;       // Mật khẩu phòng (chỉ khi isPrivate = true, select: false)
  winner?: string | null;  // Username người thắng
  startedAt?: Date;        // Thời điểm bắt đầu trận
  endedAt?: Date;          // Thời điểm kết thúc trận
}

const roomBattleSchema = new Schema<IRoomBattle>({
  roomId: { type: String, required: true, unique: true },
  players: [{ type: String }],           // Lưu username (string) thay vì ObjectId để dễ hiển thị
  maxPlayers: { type: Number, default: 4, min: 2, max: 4 },
  createdBy: { type: String, required: true },
  status: {
    type: String,
    enum: ["waiting", "ongoing", "finished"],
    default: "waiting",
  },
  isPrivate: { type: Boolean, default: false },
  problems: { type: Schema.Types.ObjectId, ref: "Problem" },
  submissions: [
    {
      username: { type: String },
      submission: { type: Schema.Types.ObjectId, ref: "Submission" },
      submittedAt: { type: Date },
    },
  ],
  submitting: [{ type: String }],        // Danh sách đang xử lý (tránh race condition)
  password: { type: String, select: false }, // Không trả về password trong query thông thường
  winner: { type: String, default: null },
  rankings: [
    {
      username: { type: String },
      points: { type: Number },
      executionTime: { type: Number },
      memoryUsage: { type: Number },
      status: { type: String },
      rank: { type: Number },
      submittedAt: { type: Date },
    },
  ],
  startedAt: { type: Date },
  endedAt: { type: Date },
});

// Tạo index để tăng tốc truy vấn theo status và username người nộp
roomBattleSchema.index({ status: 1 });
roomBattleSchema.index({ "submissions.username": 1 });

export default mongoose.model<IRoomBattle>("RoomBattle", roomBattleSchema);
