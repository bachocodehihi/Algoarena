'use client';

import { useSocket } from '@/components/ContextProvider';
import fortmantRunTime from '@/utils/fortmatRunTime';
import request from '@/utils/server';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

function Room() {
    const [isFindingMatch, setIsFindingMatch] = useState(false);  // Đang trong quá trình tìm trận
    const [foundMatch, setFoundMatch] = useState(false);           // Đã tìm được đối thủ
    const [time, setTime] = useState(0);                           // Thời gian đã chờ tìm trận (giây)
    const socket = useSocket();                                    // Socket.IO instance từ ContextProvider
    const [data, setData] = useState();                            // Dữ liệu trận đấu khi tìm thấy đối thủ
    const [countdown, setCountdown] = useState(100);              // Đếm ngược tiến trình chấp nhận trận (0-100%)
    const [waitingCompetitor, setWaitingCompetitor] = useState(false); // Đã accept, đang chờ đối thủ accept
    const [user, setUser] = useState();                            // Thông tin rank của người dùng

    const router = useRouter();

    // Đăng ký các Socket event listener khi component mount
    useEffect(() => {
        if (!socket) return;

        // Xử lý khi server tìm thấy đối thủ → hiển thị popup xác nhận
        const handleFoundCompetitor = (data) => {
            console.log('found_competitor');
            if (data) {
                setFoundMatch(true);
                setData(data);
            }
        };

        // Xử lý khi một bên từ chối trận → reset về trạng thái chờ
        const handleRejectMatch = ({ success = null }) => {
            if (success) {
                setWaitingCompetitor(false);
                setFoundMatch(false);
            }
        };

        // Xử lý khi cả 2 người chấp nhận → lưu thời gian kết thúc và chuyển sang trang match
        const handleStartMatch = ({ matchId, endTime }) => {
            sessionStorage.setItem('endTime', endTime); // Lưu thời gian kết thúc vào session
            router.push(`/match/${matchId}`);
        };

        const handleMessage = (data) => console.log(data);

        // Đăng ký các event
        socket.on('found_competitor', handleFoundCompetitor);
        socket.on('reject_match', handleRejectMatch);
        socket.on('start_match', handleStartMatch);
        socket.on('message', handleMessage);

        // Cleanup: hủy đăng ký khi component unmount
        return () => {
            socket.off('found_competitor', handleFoundCompetitor);
            socket.off('reject_match', handleRejectMatch);
            socket.off('start_match', handleStartMatch);
            socket.off('message', handleMessage);
        };
    }, [socket, router]);

    // Hàm bắt đầu tìm trận: emit event 'find_match' lên server
    const handleFindMatch = async () => {
        try {
            setIsFindingMatch(true);
            socket.emit('find_match', {});
        } catch (error) {
            console.log(error);
        }
    };

    // Hàm hủy tìm trận: emit event 'leave_waiting' và reset trạng thái
    const handleCancelFindMatch = async () => {
        try {
            setIsFindingMatch(false);
            socket.emit('leave_waiting', {
                matchId: data?.matchId,
                roomId: data?.roomId,
            });
        } catch (error) {}
    };

    // Hàm từ chối trận (bấm Cancel trong popup xác nhận)
    const hanleReject = async () => {
        try {
            socket.emit('reject_match', {
                matchId: data?.matchId,
                roomId: data?.roomId,
            });
        } catch (error) {
            console.log(error);
        }
    };

    // Hàm chấp nhận trận (bấm Accept trong popup xác nhận)
    const handleAccept = async () => {
        try {
            setWaitingCompetitor(true); // Chuyển sang trạng thái chờ đối thủ accept
            socket.emit('accept_match', {
                matchId: data?.matchId,
                roomId: data?.roomId,
            });
        } catch (error) {
            console.log(error);
        }
    };

    // Đếm thời gian chờ tìm trận (tăng mỗi giây khi đang tìm)
    useEffect(() => {
        let id;
        if (isFindingMatch) {
            id = setInterval(() => {
                setTime((prev) => prev + 1);
            }, 1000);
        } else {
            setTime(0); // Reset về 0 khi dừng tìm trận
        }
        return () => {
            if (id) clearInterval(id);
        };
    }, [isFindingMatch]);

    // Lấy thông tin rank của người dùng khi component mount
    useEffect(() => {
        (async () => {
            const user = await request.get('/user/rank');
            setUser(user.data?.data);
        })();
    }, []);

    // Đếm ngược thanh tiến trình khi tìm thấy đối thủ (30 giây để accept)
    // Nếu hết giờ → tự động từ chối
    useEffect(() => {
        let id;
        if (foundMatch) {
            id = setInterval(() => {
                setCountdown((prev) => {
                    if (prev === 0) {
                        setIsFindingMatch(false);
                        // Tự động từ chối nếu hết thời gian
                        socket.emit('reject_match', {
                            matchId: data?.matchId,
                            roomId: data?.roomId,
                        });
                        clearInterval(id);
                    }
                    return prev - 1;
                });
            }, 300); // Giảm 1 đơn vị mỗi 300ms → tổng ~30 giây cho 100 bước
        } else {
            setIsFindingMatch(false);
            setCountdown(100); // Reset countdown
        }
        return () => {
            if (id) clearInterval(id);
        };
    }, [foundMatch]);

    return (
        <div className="bg-[url('/backgroundroom.jpg')] h-screen w-full bg-cover bg-no-repeat ">
            {/* Popup xác nhận trận đấu khi tìm thấy đối thủ */}
            {foundMatch && (
                <div className="fixed z-50 inset-0 flex items-center justify-center bg-transparent bg-opacity-50">
                    <div className="bg-gray-900 border-2 border-yellow-500 rounded-lg shadow-lg p-6 w-96 text-center relative">
                        {/* Icon xác nhận */}
                        <div className="w-12 h-12 mx-auto flex items-center justify-center bg-green-500 rounded-full border-4 border-gray-800 shadow-md">
                            ✔
                        </div>

                        <h2 className="text-xl text-white font-bold mt-4">Match Found</h2>
                        <p className="text-gray-400 mt-2">
                            {waitingCompetitor
                                ? 'Wating another competitior'
                                : 'The match is ready. Get ready to enter the battle now!'}
                        </p>

                        {/* Thanh tiến trình đếm ngược */}
                        <div
                            style={{ width: waitingCompetitor ? '100%' : countdown + '%' }}
                            className={`h-[4px] rounded-md bg-green-500 my-3`}
                        ></div>

                        {/* Nút Cancel / Accept */}
                        {!waitingCompetitor && (
                            <div className="flex gap-10">
                                <button
                                    onClick={hanleReject}
                                    className="mt-4 w-full py-2 text-white font-semibold bg-gradient-to-r from-red-500 to-red-700 rounded-lg shadow-md hover:from-red-400 hover:to-red-600 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAccept}
                                    className="mt-4 w-full py-2 text-white font-semibold bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg shadow-md hover:from-blue-400 hover:to-blue-600 transition-all"
                                >
                                    Accept
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Card hiển thị thông tin người chơi và nút tìm trận */}
            <div className="flex justify-center ">
                <div>
                    <div className="relative w-52 h-[500px] bg-gray-900 border rounded-b-3xl border-gray-700 flex flex-col items-center p-4">
                        {/* Tên người dùng */}
                        <div className="mt-10 text-yellow-400 font-bold text-lg">
                            {localStorage.getItem('username')}
                        </div>

                        {/* Tên rank / club */}
                        <div className="text-gray-400 text-sm">{user?.name}</div>

                        {/* Ảnh rank + avatar */}
                        <div className="relative mt-4">
                            <img src="/rank.jpg" alt="Rank Icon" className="w-[100px] h-[100px]" />
                            {console.log(localStorage.getItem('avatar'))}
                            <img
                                src={localStorage.getItem('avatar') ?? '/user_1.jpg'}
                                alt="Avatar"
                                className="absolute inset-0 w-17 h-17 m-auto rounded-full border-4 border-gray-800"
                            />
                        </div>

                        {/* Hiển thị thời gian chờ khi đang tìm trận */}
                        {isFindingMatch && (
                            <div className="mt-4">
                                <h4 className="text-gray-400 text-center">Đang tìm trận</h4>
                                <p className="text-center text-yellow-400 font-bold text-lg">{fortmantRunTime(time)}</p>
                            </div>
                        )}
                    </div>

                    {/* Nút CONFIRM / CANCEL tìm trận */}
                    <div className="flex justify-center mt-20">
                        {!isFindingMatch ? (
                            <button
                                onClick={handleFindMatch}
                                className="relative flex items-center bg-gray-800 border-2 border-gray-600 rounded-lg px-10 py-1 text-yellow-500  uppercase tracking-widest  hover:border-yellow-500 transition-all"
                            >
                                <span>CONFIRM</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleCancelFindMatch}
                                className="relative flex items-center bg-gray-800 border-2 border-gray-600 rounded-lg px-10 py-1 text-red-700  uppercase tracking-widest  hover:border-red-700 transition-all"
                            >
                                <span>Cancel</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Room;
