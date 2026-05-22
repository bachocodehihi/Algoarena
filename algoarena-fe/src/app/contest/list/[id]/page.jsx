'use client';

import request from '@/utils/server';
import { toastInfo } from '@/utils/toasty';
import { Table } from 'antd';
import { use, useEffect, useState } from 'react';

/**
 * ContestListPage - Bảng xếp hạng cuộc thi (Leaderboard của contest)
 * Hiển thị danh sách các bài nộp trong cuộc thi sắp xếp theo thứ tự điểm số, thời gian, bộ nhớ.
 */
export default function ContestListPage({ params }) {
    // Giải nén ID cuộc thi từ tham số đường dẫn (params) trong Next.js
    const { id } = use(params);
    const [data, setData] = useState([]);

    // Gọi API lấy dữ liệu bảng xếp hạng cuộc thi khi component mount
    useEffect(() => {
        (async () => {
            const response = await request.get('/leaderboard/' + id);
            if (response.status !== 200) {
                toastInfo('Failed to fetch leaderboard data');
                return;
            }
            console.log(response.data.data);
            const newData = response.data.data;
            let arr = [];
            // Dàn phẳng (flatten) dữ liệu: gộp thuộc tính từ đối tượng user lồng bên trong
            for (let i = 0; i < newData.length; i++) {
                arr.push({ ...newData[i], ...newData[i].user });
            }
            setData(arr);
        })();
    }, []);

    // Danh sách định nghĩa Rank mặc định theo khoảng điểm Elo
    const defaultRanks = [
        { name: 'Bronze', minElo: 0, maxElo: 999, badge: 'bronze.png' },
        { name: 'Silver', minElo: 1000, maxElo: 1999, badge: 'silver.png' },
        { name: 'Gold', minElo: 2000, maxElo: 2999, badge: 'gold.png' },
        { name: 'Platinum', minElo: 3000, maxElo: 3999, badge: 'platinum.png' },
    ];

    /**
     * getRankName - Xác định tên Rank dựa trên điểm số Elo
     * @param {number} elo - Điểm elo của người chơi
     * @returns {string} Tên rank tương ứng (Bronze, Silver, Gold, Platinum, Legend)
     */
    const getRankName = (elo) => {
        const rank = defaultRanks.find((r) => elo >= r.minElo && elo <= r.maxElo);
        return rank ? rank.name : 'Legend'; // Mặc định là Legend nếu Elo vượt mức Platinum (>= 4000)
    };

    // Định nghĩa các cột hiển thị trong bảng dữ liệu Ant Design Table
    const columns = [
        {
            title: 'Rank',
            key: 'rank',
            render: (_text, _record, index) => <span>{index + 1}</span>,
        },
        {
            title: 'Username',
            dataIndex: 'username',
            key: 'username',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
        },
        {
            title: 'Time',
            dataIndex: 'time',
            key: 'time',
        },
        {
            title: 'Memory',
            dataIndex: 'memory',
            key: 'memory',
        },
        {
            title: 'Score',
            dataIndex: 'score',
            key: 'score',
        },
        {
            title: 'Rank',
            key: 'elo',
            render: (_, record) => <span>{getRankName(record.elo)}</span>,
        },
        {
            title: 'Created At',
            key: 'createdAt',
            render: (_, record) => {
                const date = new Date(record.createdAt);
                return <span>{date.toLocaleString()}</span>;
            },
        },
    ];

    return (
        <div className="flex gap-5 flex-col mt-5">
            <h1 className="font-bold text-2xl">Submission List</h1>
            <Table columns={columns} dataSource={data.map((u) => ({ ...u, key: u._id }))} pagination={true} />
        </div>
    );
}
