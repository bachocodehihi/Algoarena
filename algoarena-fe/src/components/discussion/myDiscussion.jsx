'use client';
import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Eye } from 'lucide-react';
import axios from 'axios';
import EditPage from './editPage';
import truncateHTML from '@/utils/truncateHTML';
import Link from 'next/link';
import { toastError, toastSuccess } from '@/utils/toasty';

/**
 * Component MyDiscussions - Hiển thị danh sách các bài đăng thảo luận mà người dùng hiện tại đã tạo.
 * Cung cấp các thao tác quản lý: Xem chi tiết (đầu dẫn link), Chỉnh sửa (mở modal EditPage), Xóa bài đăng (gọi API DELETE).
 */
const MyDiscussions = () => {
    // State lưu danh sách bài đăng thảo luận của tôi
    const [discussions, setDiscussions] = useState([]);
    
    // State quản lý trạng thái tải danh sách
    const [loading, setLoading] = useState(true);
    
    // State lưu thông báo lỗi khi tải dữ liệu
    const [error, setError] = useState(null);
    
    // State lưu ID của bài thảo luận đang được chọn để chỉnh sửa (null nếu không chỉnh sửa)
    const [editingDiscussionId, setEditingDiscussionId] = useState(null);
    
    // State kiểm soát trạng thái đang thực hiện xóa để tránh click đúp hoặc click đồng thời
    const [isDeleting, setIsDeleting] = useState(false);

    // Effect tự động tải danh sách bài thảo luận khi component mount lần đầu
    useEffect(() => {
        fetchDiscussions();
    }, []);

    /**
     * Hàm gọi API lấy danh sách bài thảo luận cá nhân của tôi.
     * Sử dụng credentials (cookie) để chứng thực.
     */
    const fetchDiscussions = async () => {
        try {
            setLoading(true);
            const response = await axios.get('http://localhost:8080/api/v1/discussion/me', {
                withCredentials: true,
            });

            if (response.data.status === 'success') {
                setDiscussions(response.data.data);
            }
        } catch (err) {
            console.error('Error fetching discussions:', err);
            setError('Failed to load discussions');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Thiết lập ID bài thảo luận đang chỉnh sửa để hiển thị modal sửa.
     * 
     * @param {string} id - ID của bài thảo luận cần sửa.
     */
    const handleEdit = (id) => {
        setEditingDiscussionId(id);
    };

    /**
     * Đóng modal chỉnh sửa và làm mới lại danh sách bài đăng.
     */
    const handleCloseEdit = () => {
        setEditingDiscussionId(null);
        // Refresh lại danh sách thảo luận sau khi chỉnh sửa
        fetchDiscussions();
    };

    /**
     * Xử lý xóa bài thảo luận sau khi người dùng xác nhận qua hộp thoại confirm của trình duyệt.
     * Gọi API DELETE tới endpoint `/discussion/${id}`.
     * 
     * @param {string} id - ID bài thảo luận cần xóa.
     */
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this discussion?')) {
            return;
        }

        try {
            setIsDeleting(true);
            const response = await axios.delete(`http://localhost:8080/api/v1/discussion/${id}`, {
                withCredentials: true,
            });

            if (response.status === 200) {
                // Lọc bỏ bài viết vừa xóa ra khỏi State của component để UI cập nhật ngay lập tức
                setDiscussions((prevDiscussions) => prevDiscussions.filter((discussion) => discussion._id !== id));
                toastSuccess('Discussion deleted successfully');
            }
        } catch (err) {
            console.error('Error deleting discussion:', err);
            // Hiển thị thông điệp lỗi cụ thể từ Server nếu có
            if (err.response && err.response.data && err.response.data.message) {
                toastError(`Failed to delete discussion: ${err.response.data.message}`);
            } else {
                toastError('Failed to delete discussion. Please try again.');
            }
        } finally {
            setIsDeleting(false);
        }
    };

    // Màn hình loading danh sách bài viết
    if (loading) {
        return <div className="text-center py-8">Loading discussions...</div>;
    }

    // Màn hình báo lỗi
    if (error) {
        return <div className="text-center py-8 text-red-500">{error}</div>;
    }

    // Giao diện khi chưa có bài thảo luận nào được tạo
    if (discussions.length === 0) {
        return <div className="text-center py-8 text-gray-500">You haven't created any discussions yet.</div>;
    }

    return (
        <>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left font-medium text-sm text-blue-700">Title</th>
                            <th className="py-3 px-4 text-left font-medium text-sm text-blue-700">Content</th>
                            <th className="py-3 px-4 text-center font-medium text-sm text-blue-700">Likes</th>
                            <th className="py-3 px-4 text-center font-medium text-sm text-blue-700">Comments</th>
                            <th className="py-3 px-4 text-center font-medium text-sm text-blue-700">Created</th>
                            <th className="py-3 px-4 text-center font-medium text-sm text-blue-700">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {discussions.map((discussion) => (
                            <tr key={discussion._id} className="hover:bg-gray-50">
                                {/* Cột Tiêu Đề */}
                                <td className="py-3 px-4 text-sm text-gray-800 font-medium">
                                    <div className="max-w-xs truncate" title={discussion.title}>
                                        {truncateHTML(discussion.title, 20)}
                                    </div>
                                </td>

                                {/* Cột nội dung (hỗ trợ render HTML an toàn qua dangerouslySetInnerHTML và rút gọn) */}
                                <td className="py-3 px-4 text-sm text-gray-600">
                                    <div
                                        className="max-w-xs w-full h-6 overflow-hidden whitespace-nowrap text-ellipsis"
                                        title={discussion.content}
                                        dangerouslySetInnerHTML={{
                                            __html: truncateHTML(
                                                discussion.content || 'This CodeWars contest is sponsored by FunPlus.',
                                                25,
                                            ),
                                        }}
                                    ></div>
                                </td>
                                {/* Số lượng lượt thích (yêu thích) */}
                                <td className="py-3 px-4 text-center text-sm text-gray-600">
                                    {discussion.favourite ? discussion.favourite.length : 0}
                                </td>
                                {/* Số lượng bình luận */}
                                <td className="py-3 px-4 text-center text-sm text-gray-600">{discussion.comments}</td>
                                {/* Ngày tạo */}
                                <td className="py-3 px-4 text-center text-sm text-gray-600">
                                    {new Date(discussion.createdAt).toLocaleDateString()}
                                </td>
                                {/* Các nút Thao Tác: Xem, Sửa, Xóa */}
                                <td className="py-3 px-4 text-center">
                                    <div className="flex justify-center space-x-2">
                                        {/* Xem chi tiết thảo luận */}
                                        <Link
                                            href={`/discussion/${discussion._id}`}
                                            className="text-blue-500 hover:text-blue-700"
                                            title="View"
                                        >
                                            <Eye size={18} />
                                        </Link>
                                        {/* Sửa thảo luận */}
                                        <button
                                            onClick={() => handleEdit(discussion._id)}
                                            className="text-green-500 hover:text-green-700"
                                            title="Edit"
                                            disabled={isDeleting}
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        {/* Xóa thảo luận */}
                                        <button
                                            onClick={() => handleDelete(discussion._id)}
                                            className="text-red-500 hover:text-red-700"
                                            title="Delete"
                                            disabled={isDeleting}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal Edit Discussion (Chỉ render khi chọn một thảo luận để edit) */}
            {editingDiscussionId && <EditPage discussionId={editingDiscussionId} onClose={handleCloseEdit} />}
        </>
    );
};

export default MyDiscussions;
