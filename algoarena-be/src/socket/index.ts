import { Server } from "socket.io";
import findMatch, { leaveWaiting } from "./findMatch";
import statusMatch from "./statusMatch";
import matching from "./matching";
import chatInMatch from "./chatInMatch";
import handleRoomBattle from "./room-battle.handler";

/**
 * Hàm khởi tạo toàn bộ Socket.IO event handlers
 * Được gọi 1 lần duy nhất trong index.ts sau khi tạo Socket.IO server
 * 
 * Mỗi khi có client kết nối mới → đăng ký các handler:
 * - findMatch:        Tìm kiếm đối thủ (Online Match - matchmaking theo Elo)
 * - statusMatch:      Quản lý trạng thái trận (accept, reject, submit, cancel)
 * - leaveWaiting:     Rời hàng chờ tìm trận
 * - handleRoomBattle: Quản lý Room Battle (tạo phòng, tham gia, nộp bài)
 * - matching:         Placeholder (chưa implement)
 * - chatInMatch:      Chat realtime trong trận đấu
 */
function socketApp(io: Server) {
  io.on("connection", (socket) => {
    console.log("connect to " + socket.id);
    findMatch(socket, io);       // Matchmaking theo Elo
    statusMatch(socket, io);     // Quản lý vòng đời trận đấu Online Match
    leaveWaiting(socket, io);    // Hủy tìm trận
    handleRoomBattle(socket, io); // Room Battle (tạo phòng cá nhân)
    matching(socket, io);        // Chưa implement
    chatInMatch(socket, io);     // Chat realtime giữa 2 người đấu
  });
}

export default socketApp;
