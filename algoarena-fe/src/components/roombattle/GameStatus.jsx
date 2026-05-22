/**
 * Component hiển thị trạng thái trận đấu (GameStatus)
 * Quản lý giao diện dựa trên 3 trạng thái:
 * 1. "waiting": Chờ ghép đủ người chơi. Host có nút "Start Match" khi có từ 2 người trở lên.
 * 2. "ongoing": Trận đấu đang diễn ra.
 * 3. "finished": Trận đấu kết thúc, công bố người thắng cuộc.
 */
export default function GameStatus({ gameStatus, room, username, players, handleStartBattle }) {
    return (
        <div className="game-status space-y-4">
            {/* TRẠNG THÁI 1: Đang chờ trong phòng (Waiting) */}
            {gameStatus === 'waiting' && (
                <div className="text-center space-y-4">
                    {/* Nếu người dùng là Host (chủ phòng) và có tối thiểu 2 người trong phòng -> hiện nút Bắt đầu */}
                    {room?.createdBy === username && players.length >= 2 && (
                        <button
                            onClick={handleStartBattle}
                            className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-red-400 text-white font-semibold rounded-xl 
                                     hover:from-orange-600 hover:to-pink-700 transform hover:translate-y-[-2px]
                                     focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2
                                     transition-all duration-300 shadow-lg shadow-orange-500/20"
                        >
                            <span className="flex items-center justify-center gap-2">Start Match</span>
                        </button>
                    )}
                    {/* Nếu người dùng không phải là Host nhưng phòng đã đủ người -> thông báo chờ Host bấm Start */}
                    {room?.createdBy !== username && players.length >= 2 && (
                        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 p-4 rounded-xl border border-yellow-200 text-yellow-800 flex items-center justify-center">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5 mr-2 animate-pulse"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            Waiting for host to start the match...
                        </div>
                    )}
                    {/* Nếu phòng chưa đủ số người tối thiểu là 2 -> thông báo chờ người chơi khác vào */}
                    {players.length < 2 && (
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-gray-600 flex items-center justify-center">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5 mr-2"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                                />
                            </svg>
                            Waiting for more players (minimum 2 required)
                        </div>
                    )}
                </div>
            )}

            {/* TRẠNG THÁI 2: Trận đấu đang diễn ra (Ongoing) */}
            {gameStatus === 'ongoing' && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200 text-blue-800 flex items-center justify-center animate-pulse">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                    </svg>
                    Match in progress...
                </div>
            )}

            {/* TRẠNG THÁI 3: Trận đấu hoàn thành (Finished) */}
            {gameStatus === 'finished' && (
                <div className="bg-gradient-to-r from-green-50 to-teal-50 p-6 rounded-xl border border-green-200 text-center">
                    <h3 className="text-xl font-bold text-green-800 mb-2 flex items-center justify-center">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-6 w-6 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                            />
                        </svg>
                        Winner: {room?.winner}
                    </h3>
                </div>
            )}
        </div>
    );
}
