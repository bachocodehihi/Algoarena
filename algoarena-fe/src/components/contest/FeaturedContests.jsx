'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Component FeaturedContests - Hiển thị danh sách các cuộc thi (Contests) nổi bật sắp diễn ra hoặc đang diễn ra.
 * Tích hợp bộ đếm ngược thời gian bắt đầu hoặc kết thúc cuộc thi.
 * 
 * @param {object} styles - Object chứa các class CSS module hoặc custom styles truyền vào.
 * @param {Array} contests - Danh sách tất cả cuộc thi nhận từ API của component cha.
 */
const FeaturedContests = ({ styles, contests }) => {
    const router = useRouter();

    /**
     * Hàm helper lấy đường dẫn ảnh nền tương ứng với phân hạng độ khó của cuộc thi.
     * 
     * @param {string} rank - Phân hạng độ khó (ví dụ: bronze, silver, gold, platinum...).
     * @returns {string} - Đường dẫn URL đến file ảnh nền local.
     */
    const getBackgroundImage = (rank) => {
        const backgroundMap = {
            bronze: '/nen1.jpg',
            silver: '/nen2.jpg',
            gold: '/nen3.jpg',
            platinum: '/nen1.jpg',
            diamond: '/nen2.jpg',
            master: '/nen3.jpg',
            grandmaster: '/nen2.jpg',
        };
        return backgroundMap[rank] || '/nen1.jpg';
    };

    /**
     * Custom Hook useCountdown - Quản lý và tính toán thời gian đếm ngược (ngày, giờ, phút, giây) từ thời điểm hiện tại tới ngày kết thúc.
     * 
     * @param {string|Date} endDate - Thời điểm mốc (ví dụ: ngày kết thúc cuộc thi).
     * @returns {object} - Object chứa số ngày, giờ, phút, giây còn lại.
     */
    const useCountdown = (endDate) => {
        const calculateTimeLeft = () => {
            const now = new Date().getTime();
            const end = new Date(endDate).getTime();
            const diff = Math.max(0, end - now);

            return {
                days: Math.floor(diff / (1000 * 60 * 60 * 24)),
                hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
                minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
                seconds: Math.floor((diff % (1000 * 60)) / 1000),
            };
        };

        const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

        useEffect(() => {
            // Dừng cập nhật khi đã đếm ngược về 0 hoàn toàn
            if (Object.values(timeLeft).every((val) => val === 0)) return;

            const timer = setInterval(() => {
                setTimeLeft(calculateTimeLeft());
            }, 1000);

            // Clear interval để giải phóng bộ nhớ khi component unmount
            return () => clearInterval(timer);
        }, [timeLeft]);

        return timeLeft;
    };

    // Trường hợp không có dữ liệu cuộc thi
    if (!contests || contests.length === 0) {
        return <p className="text-center text-gray-500">No featured contests available.</p>;
    }

    // Lọc ra các cuộc thi chưa kết thúc (thời gian kết thúc lớn hơn thời điểm hiện tại)
    const upcomingContests = contests.filter((contest) => {
        const now = new Date().getTime();
        const endTime = new Date(contest.endDate).getTime();
        return endTime > now;
    });

    // Trường hợp không có cuộc thi nào sắp/đang diễn ra
    if (upcomingContests.length === 0) {
        return <p className="text-center text-gray-500">No upcoming contests available.</p>;
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-medium">Featured Contests</h2>
            </div>

            {/* Grid layout hiển thị các cuộc thi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {upcomingContests.map((contest) => {
                    const rank = contest.difficulty?.[0]?.name?.toLowerCase();
                    const backgroundImage = getBackgroundImage(rank);
                    
                    // Sử dụng hook countdown để đếm ngược thời gian kết thúc cuộc thi
                    const { days, hours, minutes, seconds } = useCountdown(contest.endDate);

                    // Kiểm tra xem cuộc thi đã chính thức bắt đầu hay chưa
                    const now = new Date().getTime();
                    const startTime = new Date(contest.startDate).getTime();
                    const hasStarted = startTime <= now;
                    const secondsUntilStart = Math.floor((startTime - now) / 1000);

                    return (
                        <div
                            key={contest._id}
                            className={`bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-200 ${hasStarted ? 'cursor-pointer' : 'cursor-default'} ${styles?.contestCard}`}
                        >
                            <div className="relative">
                                {/* Ảnh nền cuộc thi, click để chuyển hướng vào trang chi tiết nếu cuộc thi đã mở */}
                                <img
                                    src={backgroundImage}
                                    alt={contest.title}
                                    className={`w-full h-40 object-cover ${hasStarted ? '' : 'opacity-80'}`}
                                    onClick={() => {
                                        if (hasStarted) {
                                            router.push(`/contest/${contest._id}`);
                                        }
                                    }}
                                />
                                {/* Overlay hiển thị chữ COMING SOON nếu chưa bắt đầu */}
                                {!hasStarted && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="bg-black bg-opacity-50 text-white font-bold py-2 px-4 rounded-lg">
                                            COMING SOON
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="p-2 text-left bg-white bg-opacity-50 text-black">
                                {/* Tiêu đề cuộc thi, hỗ trợ rút gọn chữ nếu quá dài */}
                                <h3
                                    className={`font-semibold text-base ${hasStarted ? 'hover:underline cursor-pointer' : 'cursor-default'} overflow-hidden text-ellipsis`}
                                    style={{
                                        display: '-webkit-box',
                                        WebkitLineClamp: 4,
                                        WebkitBoxOrient: 'vertical',
                                    }}
                                    onClick={() => {
                                        if (hasStarted) {
                                            router.push(`/contest/${contest._id}`);
                                        }
                                    }}
                                >
                                    {contest.title}
                                </h3>

                                {/* Phần hiển thị đếm ngược: Nếu cuộc thi đã mở thì hiển thị "Time remaining", ngược lại hiển thị "Starts in" */}
                                {hasStarted ? (
                                    <p className="text-sm">
                                        ⌛ Time remaining: {days}d {hours}h {minutes}m {seconds}s
                                    </p>
                                ) : (
                                    <p className="text-sm">
                                        🕒 Starts in: {Math.floor((startTime - now) / (1000 * 60 * 60 * 24))}d{' '}
                                        {Math.floor(((startTime - now) % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))}h (
                                        {secondsUntilStart} seconds)
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default FeaturedContests;
