'use client';

import { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import axios from 'axios';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

// Đăng ký các module cần thiết của Chart.js để vẽ biểu đồ đường (Line Chart)
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

/**
 * Component ActivityChart - Hiển thị biểu đồ hoạt động tuần của người dùng (số bài giải được và số trận đấu thắng).
 * Sử dụng thư viện react-chartjs-2 kết hợp Chart.js để vẽ biểu đồ đường động dựa trên dữ liệu từ API.
 * 
 * @param {string} username - Tên đăng nhập của người dùng để lấy dữ liệu hoạt động.
 */
export default function ActivityChart({ username }) {
    // State lưu dữ liệu hiển thị trên biểu đồ (trục X là labels/dates, trục Y là datasets)
    const [chartData, setChartData] = useState({
        labels: [],
        datasets: []
    });
    
    // State quản lý trạng thái loading dữ liệu hoạt động từ API
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        /**
         * Gọi API lấy thông tin hoạt động hàng tuần của người dùng dựa theo username.
         */
        const fetchActivityData = async () => {
            try {
                const response = await axios.get(`http://localhost:8080/api/v1/user/activity/${username}`);
                if (response.data.status === 'success') {
                    const data = response.data.data;
                    setChartData({
                        // Nhãn trục X chứa danh sách các ngày hoạt động (dates)
                        labels: data.dates,
                        datasets: [
                            {
                                label: 'Problems Solved', // Nhãn cho đường hiển thị số lượng bài tập giải được
                                data: data.problemsSolved,
                                borderColor: 'rgb(75, 192, 192)', // Màu đường viền (xanh lục bảo)
                                backgroundColor: 'rgba(75, 192, 192, 0.2)', // Màu nền dưới đường biểu diễn
                                tension: 0.3 // Độ mượt/độ cong của đường nối các điểm dữ liệu
                            },
                            {
                                label: 'Battles Won', // Nhãn cho đường hiển thị số lượng trận đấu thắng
                                data: data.battlesWon,
                                borderColor: 'rgb(255, 99, 132)', // Màu đường viền (hồng đỏ)
                                backgroundColor: 'rgba(255, 99, 132, 0.2)', // Màu nền dưới đường biểu diễn
                                tension: 0.3 // Độ cong của đường nối
                            }
                        ]
                    });
                }
            } catch (error) {
                console.error('Error fetching activity data:', error);
            } finally {
                setLoading(false);
            }
        };

        // Chỉ gọi API khi biến username hợp lệ và đã sẵn sàng
        if (username) {
            fetchActivityData();
        }
    }, [username]);

    // Các tùy chọn cấu hình hiển thị cho Chart.js
    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top' // Vị trí hiển thị các chú thích nhãn (Problems Solved / Battles Won) ở trên cùng
            },
            title: {
                display: true,
                text: 'Weekly Activity' // Tiêu đề hiển thị bên trong biểu đồ
            }
        },
        scales: {
            y: {
                beginAtZero: true, // Trục Y luôn bắt đầu từ giá trị 0
                ticks: {
                    stepSize: 1 // Mỗi vạch chia trên trục Y tăng thêm 1 đơn vị
                }
            }
        }
    };

    // Giao diện xương (Skeleton loading) khi dữ liệu đang được fetch
    if (loading) {
        return (
            <div className="bg-white p-6 rounded-lg shadow animate-pulse">
                <div className="h-[300px] bg-gray-200 rounded"></div>
            </div>
        );
    }

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Activity Overview</h2>
            <div className="h-[300px]">
                {/* Render component Line từ react-chartjs-2 để hiển thị biểu đồ */}
                <Line options={options} data={chartData} />
            </div>
        </div>
    );
}