'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import axios from 'axios';
import dynamic from 'next/dynamic';

const API_URL = 'http://localhost:8080/api/v1';
const SOCKET_URL = 'http://localhost:8080';

// Dùng dynamic import để tắt SSR cho RoomBattleUI (vì component dùng localStorage)
const RoomBattleUI = dynamic(() => import('@/components/roombattle/RoomBattleUI'), {
    ssr: false,
});

export default function RoomBattleClient({ roomId }) {
    const router = useRouter();
    const [socket, setSocket] = useState(null);          // Socket.IO instance riêng cho phòng battle
    const [room, setRoom] = useState(null);               // Thông tin phòng hiện tại
    const [players, setPlayers] = useState([]);           // Danh sách người chơi trong phòng
    const [username, setUsername] = useState('');         // Tên người dùng hiện tại
    const [gameStatus, setGameStatus] = useState('waiting'); // Trạng thái: waiting / ongoing / finished
    const [error, setError] = useState(null);             // Thông báo lỗi nếu có
    const [loading, setLoading] = useState(true);         // Đang tải dữ liệu phòng
    const [isRedirecting, setIsRedirecting] = useState(false); // Tránh rời phòng nhiều lần
    const [isClient, setIsClient] = useState(false);      // Đảm bảo chỉ render ở client (tránh SSR lỗi)

    useEffect(() => {
        setIsClient(true); // Đánh dấu đang ở client-side

        // Lấy thông tin người dùng và phòng từ localStorage
        const storedUsername = localStorage.getItem('username');
        const storedRoomId = localStorage.getItem('roomId');

        if (!storedUsername || !storedRoomId) {
            setError('Missing player information or room ID');
            setLoading(false);
            console.error('Missing player information or room ID');
            return;
        }

        setUsername(storedUsername);

        // Khởi tạo Socket.IO kết nối đến server, cấu hình reconnect tối đa 5 lần
        const newSocket = io(SOCKET_URL, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        setSocket(newSocket);

        // Hàm lấy dữ liệu phòng ban đầu từ REST API
        const fetchRoomData = async () => {
            try {
                const response = await axios.get(`${API_URL}/rooms/${roomId}`);
                const roomData = response.data;
                console.log('fetch  ', roomData);

                setRoom(roomData.room);
                setPlayers(roomData.players);
                setGameStatus(roomData.status);
                setLoading(false);
            } catch (err) {
                setError('Failed to fetch room data');
                setLoading(false);
            }
        };

        fetchRoomData();

        // Định nghĩa các Socket event handler cho phòng battle
        const socketHandlers = {
            // Khi socket kết nối thành công → tham gia phòng
            connect: () => {
                console.log('Socket connected');
                newSocket.emit('join_room', { roomId, username: storedUsername });
            },
            // Khi server xác nhận tham gia phòng thành công
            room_joined: (roomData) => {
                console.log('Room joined:', roomData);
                setRoom(roomData);
                setPlayers([...(roomData.players || [])]);
                setGameStatus(roomData.status);
                setLoading(false);
            },
            // Khi thông tin phòng được cập nhật (vd: thay đổi cài đặt)
            room_updated: (updatedRoom) => {
                console.log('Room updated:', updatedRoom);
                setRoom(updatedRoom);
                setPlayers([...(updatedRoom.players || [])]);
                setGameStatus(updatedRoom.status);
            },
            // Khi có người chơi mới tham gia phòng
            player_joined: ({ room: updatedRoom, username }) => {
                console.log('Player joined:', updatedRoom);
                setRoom(updatedRoom);
                setPlayers(updatedRoom.players || []);
            },
            // Khi có người chơi rời phòng
            player_left: ({ room: updatedRoom }) => {
                console.log('Player left:', updatedRoom);
                setRoom(updatedRoom);
                setPlayers(updatedRoom.players || []);
            },
            // Khi chủ phòng bắt đầu trận đấu → chuyển sang trang battleOngoing
            battle_started: (battleRoom) => {
                console.log('Battle started:', battleRoom);
                setGameStatus('ongoing');
                setRoom(battleRoom);
                router.push(`/battleOngoing/${storedRoomId}?problemId=${battleRoom.problemId}`);
            },
            // Khi trận đấu kết thúc
            battle_ended: (endedRoom) => {
                console.log('Battle ended:', endedRoom);
                setGameStatus('finished');
                setRoom(endedRoom);
            },
            // Khi xảy ra lỗi khi vào phòng
            room_join_error: (err) => {
                console.error('Room join error:', err);
                setError(err.message);
                setLoading(false);
            },
            // Xử lý lỗi chung từ socket
            error: (err) => {
                console.error('Socket error:', err);
                setError(err.message);
            },
            // Khi phòng bị xóa → tự động rời và về trang create-room
            room_deleted: (deletedRoomId) => {
                if (deletedRoomId === roomId) {
                    console.log('Room deleted, redirecting...');
                    setError('Room has been deleted');
                    router.push('/create-room');
                }
            },
        };

        // Đăng ký tất cả event handler lên socket
        Object.entries(socketHandlers).forEach(([event, handler]) => {
            newSocket.on(event, handler);
        });

        // Cleanup: hủy listener và ngắt kết nối khi component unmount
        return () => {
            if (socket) {
                Object.keys(socketHandlers).forEach((event) => {
                    socket.off(event);
                });
                if (roomId && username) {
                    socket.emit('leave_room', { roomId, username });
                }
                socket.disconnect();
            }
        };
    }, [roomId, router]);

    // Hàm bắt đầu trận đấu (chỉ chủ phòng mới được bấm)
    const handleStartBattle = () => {
        if (!socket || !room) return;
        if (room.createdBy === username) {
            socket.emit('start_battle', { roomId, username });
        } else {
            setError('Only room creator can start the battle');
        }
    };

    // Hàm rời phòng: emit socket event + gọi API DELETE để rời phòng
    const handleLeaveRoom = async () => {
        if (isRedirecting) return; // Tránh gọi nhiều lần
        setIsRedirecting(true);

        try {
            if (socket) {
                socket.emit('leave_room', { roomId, username });
            }
            // Gọi API để cập nhật danh sách người chơi trong DB
            await axios.delete(`${API_URL}/rooms/${roomId}/leave`, {
                data: { username },
            });
            router.push('/roombattle');
        } catch (error) {
            setError('Trận đấu đang diễn ra'); // Không thể rời khi đang chiến
            setIsRedirecting(false);
        }
    };

    // Hiển thị loading spinner trong khi tải dữ liệu phòng
    if (loading || !isClient) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <p className="text-xl mb-4">Đang tải phòng...</p>
                <div className="w-16 h-16 border-t-4 border-blue-500 border-solid rounded-full animate-spin"></div>
            </div>
        );
    }

    console.log('room', room);

    // Render UI phòng battle với các props cần thiết
    return (
        <RoomBattleUI
            roomId={roomId}
            room={room}
            players={players}
            gameStatus={gameStatus}
            username={username}
            error={error}
            handleStartBattle={handleStartBattle}
            handleLeaveRoom={handleLeaveRoom}
        />
    );
}
