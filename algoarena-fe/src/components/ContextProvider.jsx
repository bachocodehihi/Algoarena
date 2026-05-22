'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

/**
 * Context toàn cục cho toàn ứng dụng
 * Cung cấp:
 * - socket: Kết nối Socket.IO duy nhất cho toàn app (không tạo lại khi navigate)
 * - queueRoom / setQueueRoom: Danh sách phòng đang chờ (dự phòng, chưa dùng chính thức)
 */
const ContextGlobal = createContext();

/**
 * Provider bao bọc toàn bộ ứng dụng (đặt trong layout.js)
 * Khởi tạo Socket.IO 1 lần duy nhất khi mount, disconnect khi unmount
 * 
 * withCredentials: true → gửi cookie (JWT token) khi kết nối socket
 * → Server có thể xác thực người dùng ngay từ bước handshake
 */
function ContextProvider({ children }) {
    const [socket, setSocket] = useState();         // Socket.IO instance toàn app
    const [queueRoom, setQueueRoom] = useState([]); // Danh sách phòng đang chờ

    useEffect(() => {
        // Khởi tạo kết nối Socket.IO khi component mount
        const socketInstance = io('http://localhost:8080', {
            withCredentials: true, // Gửi cookie để server xác thực JWT
        });
        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect(); // Ngắt kết nối khi component unmount
        };
    }, []);

    return (
        <ContextGlobal.Provider value={{ socket: socket, queueRoom, setQueueRoom: setQueueRoom }}>
            {children}
        </ContextGlobal.Provider>
    );
}

export default ContextProvider;

/**
 * Custom hook để lấy Socket.IO instance từ context
 * Dùng trong bất kỳ component nào cần emit/listen socket events
 * Ví dụ: const socket = useSocket();
 */
export const useSocket = () => {
    return useContext(ContextGlobal).socket;
};

/**
 * Custom hook để lấy/cập nhật danh sách phòng chờ
 * Trả về [queueRoom, setQueueRoom]
 */
export const useQueueRoom = () => {
    return [useContext(ContextGlobal).queueRoom, useContext(ContextGlobal).setQueueRoom];
};
