'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css'; // Import giao diện mặc định dạng Snow của Quill

// Nạp động (Dynamic Import) component ReactQuill và tắt tính năng Server-Side Rendering (ssr: false)
// Do Quill cần làm việc trực tiếp với đối tượng window/document của trình duyệt (chỉ tồn tại ở Client-side)
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

/**
 * Component Description (Rich Text Editor)
 * Chức năng: Cung cấp khung soạn thảo văn bản phong phú (WYSIWYG) để viết nội dung mô tả cuộc thi/bài tập,
 * hỗ trợ các công cụ định dạng chữ, chèn link, code block, danh sách, v.v.
 * Props:
 *  - value: Nội dung văn bản hiện tại (dạng HTML)
 *  - setValue: Hàm callback để cập nhật nội dung văn bản khi thay đổi
 */
const Description = ({ value, setValue }) => {
    // Định nghĩa cấu trúc thanh công cụ (Toolbar) và các nút chức năng trong Editor
    const modules = {
        toolbar: [
            [{ font: [] }, { size: [] }], // Chọn font chữ và kích thước chữ
            ['bold', 'italic', 'underline', 'strike'], // In đậm, in nghiêng, gạch chân, gạch ngang
            [{ color: [] }, { background: [] }], // Chọn màu chữ và màu nền chữ
            [{ script: 'sub' }, { script: 'super' }], // Chỉ số dưới, chỉ số trên
            [{ header: '1' }, { header: '2' }, 'blockquote', 'code-block'], // Header H1, H2, Trích dẫn, Khối mã nguồn
            [{ list: 'ordered' }, [{ list: 'bullet' }]], // Danh sách có thứ tự, danh sách không thứ tự
            [{ indent: '-1' }, { indent: '+1' }], // Thụt lề trái/phải
            [{ direction: 'rtl' }], // Hướng văn bản từ phải sang trái
            [{ align: [] }], // Căn lề trái, giữa, phải, đều 2 bên
            ['link', 'image', 'video'], // Chèn liên kết, hình ảnh, video
            ['clean'], // Nút xóa bỏ tất cả định dạng về mặc định
        ],
    };

    // Định nghĩa danh sách các định dạng được chấp nhận bởi Editor này
    const formats = [
        'font',
        'size',
        'bold',
        'italic',
        'underline',
        'strike',
        'color',
        'background',
        'script',
        'header',
        'blockquote',
        'code-block',
        'list',
        'indent',
        'direction',
        'align',
        'link',
        'image',
        'video',
    ];

    return (
        <div>
            {/* Sử dụng component ReactQuill */}
            <ReactQuill
                theme="snow" // Sử dụng theme Snow thanh lịch
                value={value}
                onChange={setValue}
                modules={modules}
                formats={formats}
                placeholder="Write content here ..."
                style={{ height: '200px', marginBottom: '80px' }} // Thiết lập chiều cao và khoảng cách lề dưới
            />
        </div>
    );
};

export default Description;

