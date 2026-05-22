/**
 * Component Achievements - Hiển thị danh sách các thành tựu (danh hiệu) mà người dùng đạt được trong hệ thống.
 * Tính toán tiến trình hoàn thành dựa trên chỉ số thống kê trận đấu, số bài giải được và ELO của người dùng.
 * 
 * @param {object} userStats - Dữ liệu thống kê của người dùng (tổng số trận, số bài đã giải, số trận thắng, điểm ELO).
 */
export default function Achievements({ userStats }) {
    // Danh sách các cột mốc thành tựu định sẵn cùng logic tính toán tiến độ
    const achievements = [
        {
            id: 1,
            name: 'First Blood', // Tên danh hiệu: Thắng trận đầu tiên
            description: 'Won your first battle', // Mô tả điều kiện
            icon: '⚔️',
            // Tiến độ đạt 100% nếu đã tham gia ít nhất 1 trận đấu, ngược lại là 0%
            progress: userStats?.totalMatches > 0 ? 100 : 0,
            completed: userStats?.totalMatches > 0,
            color: 'bg-green-500', // Màu nền hiển thị
        },
        {
            id: 2,
            name: 'Problem Solver', // Tên danh hiệu: Giải quyết 50 bài tập
            description: 'Solved 50 problems',
            icon: '🎯',
            // Tính toán tiến độ theo công thức: (số bài giải được * 2)% và giới hạn tối đa 100%
            progress: Math.min((userStats?.problemsSolved || 0) * 2, 100),
            completed: (userStats?.problemsSolved || 0) >= 50,
            color: 'bg-blue-500',
        },
        {
            id: 3,
            name: 'Battle Master', // Tên danh hiệu: Thắng 100 trận đấu
            description: 'Win 100 battles',
            icon: '👑',
            // Tiến độ tăng tương ứng với số trận thắng (wins) và giới hạn tối đa 100%
            progress: Math.min((userStats?.wins || 0), 100),
            completed: (userStats?.wins || 0) >= 100,
            color: 'bg-purple-500',
        },
        {
            id: 4,
            name: 'Elite Coder', // Tên danh hiệu: Đạt 2000 điểm ELO
            description: 'Reach 2000 ELO rating',
            icon: '⭐',
            // Tiến độ tính dựa trên phần trăm điểm ELO hiện tại so với mốc 2000
            progress: Math.min(((userStats?.elo || 0) / 2000) * 100, 100),
            completed: (userStats?.elo || 0) >= 2000,
            color: 'bg-yellow-500',
        },
    ];

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Achievements</h2>
            {/* Grid hiển thị dạng 2 cột trên màn hình Medium trở lên, 1 cột trên Mobile */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {achievements.map((achievement) => (
                    <div key={achievement.id} className="flex items-start space-x-4">
                        {/* Biểu tượng (Icon) của danh hiệu */}
                        <div className={`${achievement.color} p-3 rounded-lg text-white text-xl`}>
                            {achievement.icon}
                        </div>
                        {/* Thông tin chi tiết danh hiệu và thanh tiến độ */}
                        <div className="flex-1">
                            <div className="flex justify-between items-center">
                                <h3 className="font-medium">{achievement.name}</h3>
                                <span className="text-sm text-gray-500">{achievement.progress}%</span>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{achievement.description}</p>
                            {/* Thanh tiến độ trực quan */}
                            <div className="mt-2 h-2 bg-gray-200 rounded-full">
                                <div
                                    className={`h-full rounded-full ${achievement.color}`}
                                    style={{ width: `${achievement.progress}%` }}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}