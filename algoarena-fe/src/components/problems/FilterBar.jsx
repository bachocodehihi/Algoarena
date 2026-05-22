'use client';

import React, { useState, useRef, useEffect } from 'react';
import { FaChevronDown, FaSearch, FaRandom } from 'react-icons/fa';

/**
 * Component Thanh Bộ Lọc (FilterBar)
 * Cho phép lọc danh sách bài tập theo Độ khó (Difficulty: Bronze, Silver, Gold, Platinum),
 * Trạng thái làm bài (Status: Solved, Unsolved) và Tìm kiếm theo tiêu đề bài tập.
 * 
 * Props:
 * - filters: Đối tượng chứa trạng thái bộ lọc hiện tại (difficulty, status, title...)
 * - handleFilterChange: Hàm callback gọi khi có bất kỳ tiêu chí lọc nào thay đổi để cập nhật danh sách ở component cha
 */
const FilterBar = ({ filters, handleFilterChange }) => {
    // Trạng thái mở/đóng của dropdown độ khó
    const [difficultyOpen, setDifficultyOpen] = useState(false);
    // Trạng thái mở/đóng của dropdown trạng thái bài làm
    const [statusOpen, setStatusOpen] = useState(false);

    // Sử dụng Ref để xác định vùng click chuột của dropdown, phục vụ đóng khi click ra ngoài
    const difficultyRef = useRef(null);
    const statusRef = useRef(null);

    // Danh sách các cấp bậc độ khó
    const difficultyOptions = ['All', 'Bronze', 'Silver', 'Gold', 'Platinum'];

    // Danh sách các trạng thái làm bài tập
    const statusOptions = ['All', 'Solved', 'Unsolved'];

    // Effect: Lắng nghe sự kiện click chuột bên ngoài dropdown để tự động đóng dropdown lại
    useEffect(() => {
        function handleClickOutside(event) {
            if (difficultyRef.current && !difficultyRef.current.contains(event.target)) {
                setDifficultyOpen(false);
            }
            if (statusRef.current && !statusRef.current.contains(event.target)) {
                setStatusOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside); // Cleanup event listener
        };
    }, []);

    return (
        <div className="flex flex-wrap gap-2 mb-6 items-center mt-5">
            {/* 1. Dropdown chọn Độ Khó */}
            <div className="relative" ref={difficultyRef}>
                <button
                    className="flex items-center px-4 py-2 border rounded-md bg-white hover:bg-gray-50 transition-all"
                    onClick={() => {
                        setDifficultyOpen(!difficultyOpen);
                        setStatusOpen(false); // Đóng dropdown kia lại
                    }}
                >
                    Difficulty: {filters.difficulty || 'All'} <FaChevronDown className="ml-2" />
                </button>

                {difficultyOpen && (
                    <div className="absolute top-full left-0 mt-1 z-50 bg-white border rounded-md shadow-lg w-40">
                        {difficultyOptions.map((option) => (
                            <div
                                key={option}
                                className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm text-gray-700"
                                onClick={() => {
                                    // Option 'All' tương đương với việc xóa bộ lọc độ khó (chuỗi rỗng)
                                    handleFilterChange('difficulty', option === 'All' ? '' : option);
                                    setDifficultyOpen(false);
                                }}
                            >
                                {option}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 2. Dropdown chọn Trạng thái làm bài */}
            <div className="relative" ref={statusRef}>
                <button
                    className="flex items-center px-4 py-2 border rounded-md bg-white hover:bg-gray-50 transition-all"
                    onClick={() => {
                        setStatusOpen(!statusOpen);
                        setDifficultyOpen(false); // Đóng dropdown kia lại
                    }}
                >
                    Status: {filters.status || 'All'} <FaChevronDown className="ml-2" />
                </button>

                {statusOpen && (
                    <div className="absolute top-full left-0 mt-1 z-50 bg-white border rounded-md shadow-lg w-40">
                        {statusOptions.map((option) => (
                            <div
                                key={option}
                                className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm text-gray-700"
                                onClick={() => {
                                    // Option 'All' tương đương với xóa bộ lọc trạng thái (chuỗi rỗng)
                                    handleFilterChange('status', option === 'All' ? '' : option);
                                    setStatusOpen(false);
                                }}
                            >
                                {option}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 3. Ô tìm kiếm theo Tiêu đề bài viết/bài tập */}
            <div className="flex-grow relative">
                <div className="flex items-center border rounded-md px-3 py-2 bg-white focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 transition-all">
                    <FaSearch className="text-gray-400 mr-2" />
                    <input
                        type="text"
                        placeholder="Search questions"
                        className="w-full outline-none text-sm text-gray-700"
                        value={filters.title || ''}
                        onChange={(e) => handleFilterChange('title', e.target.value)}
                    />
                </div>
            </div>

            {/* 4. Nút bấm chọn ngẫu nhiên bài tập (Pick One) */}
            <button className="flex items-center bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors shadow-sm">
                <FaRandom className="mr-2" />
                Pick One
            </button>
        </div>
    );
};

export default FilterBar;
