'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Trash2, Plus } from 'lucide-react';
import axios from 'axios';
import { Button, message, Table } from 'antd';
import { useRouter } from 'next/navigation';
import request from '@/utils/server';

export default function ManageProblems() {
    const [problems, setProblems] = useState([]);         // Danh sách toàn bộ bài tập
    const [currentPage, setCurrentPage] = useState(1);    // Trang hiện tại (dự phòng, hiện dùng Table của Ant Design)
    const [itemsPerPage] = useState(10);                   // Số bài mỗi trang
    const router = useRouter();

    // Cấu hình cột cho bảng Ant Design Table
    const columns = [
        {
            title: 'Title',
            dataIndex: 'title',
            key: 'title',
            render: (text) => <span className="text-gray-800">{text}</span>,
        },
        {
            title: 'Difficulty',
            dataIndex: ['difficulty', 0, 'name'], // Lấy tên độ khó đầu tiên trong mảng
            key: 'difficulty',
            render: (text) => <span className="text-gray-800">{text}</span>,
        },
        {
            title: 'Test Cases',
            dataIndex: 'testCases',
            key: 'testCases',
            render: (testCases) => <span className="text-gray-800">{testCases?.length || 0}</span>,
        },
        {
            title: 'Actions',
            key: 'actions',
            align: 'center',
            render: (_, record) => (
                <div className="flex justify-center space-x-2">
                    {/* Nút chuyển đến trang sửa bài tập */}
                    <Button onClick={() => router.push(`/problems/edit/${record._id}`)}>Edit</Button>
                    {/* Nút xóa bài tập */}
                    <Button danger icon={<Trash2 size={16} />} onClick={() => handleDelete(record._id)} />
                </div>
            ),
        },
    ];

    // Lấy danh sách bài tập khi component mount
    useEffect(() => {
        fetchProblems();
    }, []);

    // Hàm lấy toàn bộ bài tập từ API
    const fetchProblems = async () => {
        try {
            const { data } = await axios.get('http://localhost:8080/api/v1/problems/viewAllProblems');
            setProblems(data.problems);
        } catch (err) {
            message.error('Failed to fetch problems');
        }
    };

    // Hàm xóa bài tập theo ID
    // Hiển thị confirm dialog trước khi xóa, sau đó cập nhật danh sách local
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this problem?')) return;

        try {
            await request.delete(`/problems/deleteProblems/${id}`);
            // Xóa bài tập khỏi state local mà không cần gọi lại API
            setProblems(problems.filter((problem) => problem._id !== id));
            message.success('Deleted successfully!');
        } catch (error) {
            message.error('Error deleting problem');
        }
    };

    // Tính toán phân trang thủ công (hiện không dùng, Table Ant Design tự xử lý)
    const currentProblems = problems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(problems.length / itemsPerPage);

    return (
        <div className="max-w-7xl mx-auto px-4 py-10">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800">🧠 Problem Management</h1>
                {/* Nút tạo bài tập mới → điều hướng sang trang /problems/create */}
                <Link href="/problems/create">
                    <Button type="primary" icon={<Plus size={16} />}>
                        Create New Problem
                    </Button>
                </Link>
            </div>

            <div className="bg-white rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    {/* Bảng hiển thị danh sách bài tập với Ant Design Table */}
                    <Table columns={columns} dataSource={problems} rowKey="_id" />
                </div>
            </div>
        </div>
    );
}
