// components/EditProblemModal.jsx
import React from 'react';

/**
 * Component EditProblemModal - Hộp thoại (Modal) dùng để chỉnh sửa thông tin một bài tập thuật toán.
 * 
 * @param {boolean} isOpen - Trạng thái xác định Modal có hiển thị hay không.
 * @param {function} onClose - Hàm callback xử lý sự kiện đóng Modal khi click hủy bỏ hoặc tắt.
 * @param {object} formData - Object chứa dữ liệu của bài tập đang được chỉnh sửa (title, description).
 * @param {function} onChange - Hàm callback xử lý sự kiện thay đổi dữ liệu trên các ô nhập (input/textarea).
 * @param {function} onSubmit - Hàm callback xử lý sự kiện lưu (lưu lại thay đổi lên Server).
 */
export default function EditProblemModal({ isOpen, onClose, formData, onChange, onSubmit }) {
    // Nếu trạng thái isOpen là false, không render bất cứ giao diện nào
    if (!isOpen) return null;

    return (
        // Phủ lớp background mờ đen toàn màn hình (fixed inset-0), căn giữa hộp thoại
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            {/* Thẻ chứa nội dung chính của Form chỉnh sửa */}
            <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
                <h2 className="text-lg font-bold mb-4">Edit Problem</h2>
                
                {/* Ô nhập tiêu đề bài tập */}
                <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={onChange}
                    className="w-full border p-2 mb-3"
                    placeholder="Title"
                />

                {/* Ô nhập mô tả đề bài */}
                <textarea
                    name="description"
                    value={formData.description}
                    onChange={onChange}
                    className="w-full border p-2 mb-3"
                    placeholder="Description"
                />

                {/* Các nút hành động: Hủy (Cancel) và Lưu (Save) */}
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="bg-gray-200 px-4 py-2 rounded">Cancel</button>
                    <button onClick={onSubmit} className="bg-blue-500 text-white px-4 py-2 rounded">Save</button>
                </div>
            </div>
        </div>
    );
}
