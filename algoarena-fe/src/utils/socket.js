/**
 * Cấu hình kết nối Socket.IO Client để giao tiếp realtime với Backend.
 * Dùng cho các tính năng realtime như ghép trận (matchmaking), chat, cập nhật trạng thái phòng đấu (room battle).
 * 
 * Cấu hình:
 * - URL: http://localhost:8080 (Địa chỉ server backend chạy socket.io)
 * - withCredentials: true (Gửi kèm cookie xác thực như JWT token)
 * - transports: ['websocket'] (Chỉ sử dụng giao thức WebSocket thuần để kết nối nhanh, tối ưu hơn polling)
 */
import { io } from 'socket.io-client';

const socket = io('http://localhost:8080', {
    withCredentials: true,
    transports: ['websocket'],
});

export default socket;
