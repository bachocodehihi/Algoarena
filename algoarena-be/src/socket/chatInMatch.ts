import { Server, Socket } from "socket.io";

/**
 * Xử lý chat realtime trong phòng đấu trận (Online Match)
 * Sự kiện "send_message_match":
 * - Client gửi message kèm matchId
 * - Server lấy username từ socket.user
 * - Broadcast message đến tất cả người trong phòng match (trừ người gửi)
 */
function chatInMatch(socket:Socket,io:Server) {
   socket.on("send_message_match",(data)=>{
    const {message,matchId} = data
    console.log(message,matchId);
    
    const username = socket.user.username // Lấy username từ thông tin đã xác thực
    console.log(message);
    
    // Gửi đến những người khác trong cùng phòng match
    socket.to(matchId).emit("receive_message_match",{
        matchId,
        message,
        username
    })
   })
}


export default chatInMatch;