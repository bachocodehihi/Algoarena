import mongoose, { Document, Schema } from "mongoose";
import mongooseDelete from "mongoose-delete";

/**
 * Interface cho Online Match (trận đấu 1v1 qua hệ thống matchmaking)
 * Khác với Room Battle (do user tạo), Match được tạo tự động khi 2 người đồng ý ghép
 */
export interface IMatch extends Document {
  player1: mongoose.Types.ObjectId;             // Người chơi 1 (accept đầu tiên)
  player2: mongoose.Types.ObjectId;             // Người chơi 2 (accept thứ hai)
  problems: mongoose.Types.ObjectId;            // Bài toán cho trận này
  player1Submissions: mongoose.Types.ObjectId;  // Submission của player1
  player2Submissions: mongoose.Types.ObjectId;  // Submission của player2
  winner: mongoose.Types.ObjectId | null;       // Người thắng (null nếu chưa có kết quả)
  status: "Pending" | "Ongoing" | "Completed";  // Trạng thái trận
  startedAt: Date | null;                        // Thời điểm bắt đầu (khi cả 2 accept)
  endedAt: Date | null;                          // Thời điểm kết thúc (cố định: start + 10 phút)
}

const matchSchema = new Schema<IMatch>(
  {
    player1: { type: Schema.Types.ObjectId, ref: "User", default:null },
    player2: { type: Schema.Types.ObjectId, ref: "User",default:null  },
    problems: { type: Schema.Types.ObjectId, ref: "Problem"},
    player1Submissions: { type: Schema.Types.ObjectId, ref: "Submission",default:null },
    player2Submissions: { type: Schema.Types.ObjectId, ref: "Submission",default:null },
    winner: { type: Schema.Types.ObjectId, ref: "User", default: null },
    status: { type: String, enum: ["Pending", "Ongoing", "Completed"], default: "Pending" },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: new Date(Date.now() + 10* 60 *1000) }, // Mặc định 10 phút từ lúc tạo
  },
  { timestamps: true }
);

matchSchema.plugin(mongooseDelete, { deletedAt: true, overrideMethods: "all" });

export default mongoose.model<IMatch>("Match", matchSchema);
