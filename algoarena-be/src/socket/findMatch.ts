import { Server, Socket } from "socket.io";
import { SocketId } from "socket.io-adapter";
import { v4 as uuidv4 } from "uuid";
import matchModel from "../model/match.model";
import getRankId from "../service/rank";
import rankModel from "../model/rank.model";
import userModel from "../model/user.model";
import mongoose, { ObjectId } from "mongoose";
import problemModel from "../model/problem.model";

// Kiểu dữ liệu cho người dùng đang chờ tìm trận
type TwaitingUsers = {
    socket: Socket;    // Socket instance của người dùng
    rank: number;      // Elo rating của người dùng
    userId: string | undefined; // ID người dùng
};

// Khoảng cách Elo tối đa để ghép cặp 2 người chơi với nhau
const rankDifferent = 1999;

// Danh sách người dùng đang chờ tìm trận (in-memory queue)
let waitingUsers: TwaitingUsers[] = [];

/**
 * Xử lý sự kiện "find_match" từ client
 * Luồng matchmaking:
 * 1. Lấy Elo rating của user hiện tại từ DB
 * 2. Nếu hàng chờ không rỗng → tìm đối thủ phù hợp:
 *    - Chênh lệch Elo < rankDifferent
 *    - Không phải chính mình
 * 3. Tìm thấy đối thủ → chọn bài tập ngẫu nhiên theo rank thấp hơn
 * 4. Tạo match trong DB → tạo room Socket → emit "found_competitor" cho cả 2
 * 5. Nếu hàng chờ rỗng → thêm user vào hàng chờ
 */
function findMatch(socket: Socket, io: Server) {
    socket.on("find_match", async (data) => {
        try {
            const userId = socket.user?._id;
            const rank = (await userModel.findById(userId))?.elo || 0;

            if (waitingUsers.length > 0) {
                let indexCompetitor = -1;
                // Tìm đối thủ phù hợp trong hàng chờ
                for (let index = 0; index < waitingUsers.length; index++) {
                    const item = waitingUsers[index];
                    const diff = Math.abs(rank - item.rank);
                    console.log(rankDifferent > diff && userId !== item.userId && userId);

                    // Điều kiện ghép cặp: Elo gần nhau và không phải cùng 1 người
                    if (rankDifferent > diff && userId !== item.userId && userId) {
                        indexCompetitor = index;
                        break;
                    }
                }
                if (indexCompetitor !== -1) {
                    // Lấy rank thấp hơn của 2 người để tìm bài phù hợp
                    const rankId = await getRankId([rank, waitingUsers[indexCompetitor].rank].sort()[0]);
                    // Tìm bài tập ngẫu nhiên theo rank (chỉ lấy bài chưa có endDate)
                    const problems = await problemModel.find({ difficulty: rankId, endDate: null });
                    const problem = problems[Math.floor(Math.random() * problems.length)];
                    console.log(problem + " problem");

                    // Nếu không có bài → đưa user vào hàng chờ tiếp
                    if (!problem) {
                        waitingUsers.push({
                            socket: socket,
                            rank: data.rank,
                            userId: userId,
                        });
                        return;
                    }
                    // Xóa đối thủ khỏi hàng chờ
                    const competitor = waitingUsers.splice(indexCompetitor, 1)[0];
                    // Tạo match trong DB
                    const match = await matchModel.create({ problems: problem._id });
                    if (!match) return;
                    const roomId: string = (match._id as mongoose.Types.ObjectId).toString();
                    console.log(roomId);

                    // Đưa cả 2 người vào cùng 1 Socket room
                    socket.join(roomId);
                    competitor.socket.join(roomId);
                    // Thông báo tìm được đối thủ cho cả 2
                    io.to(roomId).emit("found_competitor", {
                        roomId,
                        matchId: match._id,
                    });
                }
            } else {
                // Hàng chờ rỗng → thêm user vào để chờ
                waitingUsers.push({
                    socket: socket,
                    rank: rank,
                    userId: userId,
                });
                console.log(waitingUsers);
            }
        } catch (e) {
            console.log(e);
        }
    });
}

/**
 * Xử lý sự kiện "leave_waiting" từ client
 * Xóa người dùng khỏi hàng chờ khi họ hủy tìm trận
 */
export const leaveWaiting = async (socket: Socket, io: Server) => {
    socket.on("leave_waiting", () => {
        try {
            const userId = socket.user?._id;
            console.log(userId);
            // Xóa user khỏi hàng chờ theo userId
            waitingUsers = waitingUsers.filter((item) => item.userId !== userId);
            console.log("leave succssefully");
            console.log(waitingUsers);
        } catch (error) {
            console.log(error);
        }
    });
};

export default findMatch;
