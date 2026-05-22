'use client';

import request from '@/utils/server';
import { Tooltip } from 'antd';
import { MessageSquare } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * Trang hiển thị kết quả trận đấu Online Match (1v1 matchmaking)
 * Lấy dữ liệu từ API /match/result/:matchId và hiển thị:
 * - Thông tin 2 người chơi (avatar + tên)
 * - Kết quả Win/Lose/Drew
 * - Các chỉ số so sánh: điểm, thời gian thực thi, bộ nhớ, thời gian nộp
 * - Thanh progress bar so sánh trực quan giữa 2 người
 */
const MatchResult = () => {
    const params = useParams();
    const [data, setData] = useState({}); // Dữ liệu kết quả trận từ API
    const matchId = params.id;

    // Lấy kết quả trận từ server khi component mount
    useEffect(() => {
        (async () => {
            try {
                const response = await request.get('/match/result/' + matchId);
                if (response.status === 200) {
                    setData(response.data.data);
                }
            } catch (error) {
                console.log(error);
            }
        })();
    }, [matchId]);
    console.log(data);

    return (
        <div className="max-w-3xl mx-auto p-6 space-y-6">
            {/* Tiêu đề trang */}
            <h1 className="text-xl font-bold text-center">Match Result</h1>

            {/* Phần tổng quan trận: hiển thị 2 người chơi + kết quả Win/Lose/Drew */}
            <div className="bg-white p-4 shadow-lg rounded-lg text-center">
                <div className="flex items-center justify-between">
                    {/* Người chơi 1 (trái) */}
                    <div className="flex flex-col items-center">
                        <img className="w-16 h-16" src="/user_1.png" alt="Team 1" />
                        <Tooltip title={data?.player1?.username}>
                            <span className="text-md truncate font-light block max-w-[200px]  overflow-hidden">
                                {data?.player1?.username}
                            </span>
                        </Tooltip>
                    </div>

                    {/* Kết quả giữa: Win - Lose hoặc Drew */}
                    <div className="text-3xl font-bold">
                        {data?.winner ? (
                            <>
                                {/* Xanh lá = thắng, đỏ = thua */}
                                <span
                                    className={`${data?.winner === data?.player1?._id ? 'text-green-600' : 'text-red-600'}`}
                                >
                                    {data?.winner === data?.player1?._id ? 'Win' : 'Lose'}
                                </span>{' '}
                                -{' '}
                                <span
                                    className={`${data?.winner === data?.player2?._id ? 'text-green-600' : 'text-red-600'}`}
                                >
                                    {data?.winner === data?.player2?._id ? 'Win' : 'Lose'}
                                </span>
                            </>
                        ) : (
                            <span className="text-orange-600">Drew</span> // Hòa
                        )}
                    </div>

                    {/* Người chơi 2 (phải) */}
                    <div className="flex flex-col items-center">
                        <img className="w-16 h-16" src="/user_1.png" alt="Team 2" />
                        <Tooltip title={data?.player2?.username}>
                            <span className="text-md truncate font-light block max-w-[200px]  overflow-hidden">
                                {data?.player2?.username}
                            </span>
                        </Tooltip>
                    </div>
                </div>
            </div>

            {/* Phần thống kê chi tiết: Progress bar so sánh từng chỉ số */}
            <div className="bg-white p-4 shadow-lg rounded-lg">
                <h2 className="text-lg font-semibold mb-3">Match statistic</h2>
                <div className="space-y-2">
                    {/* Điểm số: width thanh xanh = tỉ lệ điểm player1 / tổng */}
                    <div className="flex justify-between">
                        <span>Point</span>
                        <span>
                            {data?.player1Submissions?.grade} - {data?.player2Submissions?.grade}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded mb-7">
                        <div
                            className="bg-blue-500 h-2 rounded"
                            style={{
                                width:
                                    Math.floor(
                                        (data?.player1Submissions?.grade /
                                            (data?.player1Submissions?.grade + data?.player2Submissions?.grade)) *
                                            100,
                                    ) + '%',
                            }}
                        ></div>
                    </div>

                    {/* Thời gian thực thi */}
                    <div className="flex justify-between">
                        <span>Execute time</span>
                        <span>
                            {data?.player1Submissions?.executionTime?.toFixed(3)}(ms) -{' '}
                            {data?.player2Submissions?.executionTime?.toFixed(3)}(ms)
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded mb-7">
                        <div
                            className="bg-blue-500 h-2 rounded"
                            style={{
                                width:
                                    Math.floor(
                                        (data?.player1Submissions?.executionTime /
                                            (data?.player1Submissions?.executionTime +
                                                data?.player2Submissions?.executionTime)) *
                                            100,
                                    ) + '%',
                            }}
                        ></div>
                    </div>

                    {/* Bộ nhớ sử dụng */}
                    <div className="flex justify-between">
                        <span>Memory</span>
                        <span>
                            {data?.player1Submissions?.memoryUsage?.toFixed(3)}(B) -{' '}
                            {data?.player2Submissions?.memoryUsage?.toFixed(3)}(B)
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded mb-7">
                        <div
                            className="bg-blue-500 h-2 rounded"
                            style={{
                                width:
                                    Math.floor(
                                        (data?.player1Submissions?.memoryUsage /
                                            (data?.player1Submissions?.memoryUsage +
                                                data?.player2Submissions?.memoryUsage)) *
                                            100,
                                    ) + '%',
                            }}
                        ></div>
                    </div>

                    {/* Thời gian còn lại khi nộp (nhiều hơn = nộp sớm hơn = tốt hơn) */}
                    <div className="flex justify-between">
                        <span>submission time</span>
                        <span>
                            {data?.player1Submissions?.timeSubmission?.toFixed(0)}(s) -{' '}
                            {data?.player2Submissions?.timeSubmission?.toFixed(0)}(s)
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded mb-7">
                        <div
                            className="bg-blue-500 h-2 rounded"
                            style={{
                                width:
                                    Math.floor(
                                        (data?.player1Submissions?.timeSubmission /
                                            (data?.player1Submissions?.timeSubmission +
                                                data?.player2Submissions?.timeSubmission)) *
                                            100,
                                    ) + '%',
                            }}
                        ></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MatchResult;