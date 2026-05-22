'use client';

import { useSocket } from '@/components/ContextProvider';
import { useEffect, useState } from 'react';

/**
 * Test Component - Trang thử nghiệm và kiểm thử kết nối thời gian thực qua Socket.IO
 * Cho phép lập trình viên mô phỏng luồng: Tìm trận (find_match), Nhận trận (accept_match) và Từ chối/Rời hàng chờ (leave_waiting).
 */
function Test() {
    const socket = useSocket(); // Lấy đối tượng socket client từ Context
    const [data, setData] = useState(); // Lưu trữ thông tin trận đấu tìm được (matchId, roomId, ...)

    // Lắng nghe các sự kiện socket khi component được tải
    useEffect(() => {
        if (socket) {
            // Khi tìm thấy đối thủ phù hợp từ server
            socket.on('found_competitor', (data) => {
                console.log(data);
                if (data) {
                    setData(data); // Cập nhật thông tin trận đấu để hiển thị
                }
            });

            // Lắng nghe các tin nhắn hệ thống hoặc tin nhắn test chung
            socket.on('message', (data) => {
                console.log(data);
            });
        }
    }, [socket]);

    // Gửi yêu cầu bắt đầu tìm trận đấu với userId giả định và mức rank cụ thể
    const handelSend = () => {
        socket.emit('find_match', {
            userId: '67c515ad7893bdb73c6a1370', // ID người dùng test cứng
            rank: 30, // Mức elo/rank để ghép cặp
        });
    };

    // Chấp nhận tham gia trận đấu khi tìm thấy đối thủ
    const handleJoin = () => {
        socket.emit('accept_match', {
            userId: '67c515ad7893bdb73c6a1370',
            matchId: data?.matchId,
            roomId: data?.roomId,
        });
    };

    // Từ chối trận đấu và rời khỏi hàng chờ
    const handleReject = () => {
        socket.emit('leave_waiting', {
            userId: '67c515ad7893bdb73c6a1370',
            matchId: data?.matchId,
            roomId: data?.roomId,
        });
    };

    return (
        <div>
            {/* Nút bắt đầu tìm trận */}
            <button onClick={handelSend}>Send</button>
            <p>Match ID: {data?.matchId}</p>
            {/* Nút đồng ý nhận trận */}
            <button onClick={handleJoin}>Join</button>
            {/* Nút từ chối nhận trận */}
            <button onClick={handleReject}>Reject</button>
        </div>
    );
}

export default Test;

