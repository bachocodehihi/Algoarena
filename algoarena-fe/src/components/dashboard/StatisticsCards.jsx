/**
 * Component StatisticsCards - Hiển thị 4 thẻ thống kê nhanh các thông tin quan trọng của người dùng bao gồm:
 * 1. Số bài đã giải (Problems Solved)
 * 2. Điểm xếp hạng ELO (ELO Rating)
 * 3. Tỷ lệ thắng trận đấu (Win Rate)
 * 4. Tổng số trận đấu đã tham gia (Total Matches)
 * 
 * @param {object} user - Đối tượng thông tin người dùng chứa các thuộc tính (problemsSolved, elo, wins, totalMatches).
 */
export default function StatisticsCards({ user }) {
    // Trả về giao diện skeleton loading dạng lưới gồm 4 thẻ khi dữ liệu người dùng chưa được tải xong
    if (!user) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, index) => (
                    <div key={index} className="bg-white rounded-lg shadow p-4 animate-pulse">
                        <div className="h-8 w-8 bg-gray-200 rounded-lg"></div>
                        <div className="mt-2 h-4 w-20 bg-gray-200 rounded"></div>
                        <div className="mt-1 h-6 w-16 bg-gray-200 rounded"></div>
                    </div>
                ))}
            </div>
        );
    }

    // Danh sách 4 thẻ chỉ số thống kê cùng với các icon, màu sắc và công thức tính toán
    const stats = [
        {
            id: 1,
            name: 'Problems Solved', // Thẻ số bài thuật toán đã giải
            value: user.problemsSolved || 0,
            icon: '📝',
            color: 'bg-blue-100 text-blue-800'
        },
        {
            id: 2,
            name: 'ELO Rating', // Thẻ điểm ELO tích lũy được từ đấu hạng
            value: user.elo || 0,
            icon: '🏆',
            color: 'bg-yellow-100 text-yellow-800'
        },
        {
            id: 3,
            name: 'Win Rate', // Thẻ tỷ lệ thắng = (số trận thắng / tổng số trận) * 100
            value: `${((user.wins || 0) / (user.totalMatches || 1) * 100).toFixed(1)}%`,
            icon: '📈',
            color: 'bg-green-100 text-green-800'
        },
        {
            id: 4,
            name: 'Total Matches', // Thẻ tổng số trận đối kháng đã tham gia
            value: user.totalMatches || 0,
            icon: '⚔️',
            color: 'bg-purple-100 text-purple-800'
        }
    ];

    return (
        // Grid layout tự động responsive phù hợp cho Mobile (1 cột), Tablet (2 cột) và Desktop (4 cột)
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat) => (
                <div key={stat.id} className="bg-white rounded-lg shadow p-4">
                    {/* Icon đại diện có màu nền nổi bật */}
                    <div className={`inline-flex rounded-lg p-2 ${stat.color}`}>
                        {stat.icon}
                    </div>
                    {/* Tên chỉ số */}
                    <h3 className="mt-2 text-sm font-medium text-gray-500">{stat.name}</h3>
                    {/* Giá trị của chỉ số */}
                    <p className="mt-1 text-xl font-semibold">{stat.value}</p>
                </div>
            ))}
        </div>
    );
}