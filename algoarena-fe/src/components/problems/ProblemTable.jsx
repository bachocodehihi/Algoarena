'use client';

import React, { useState } from 'react';
import { FaCheck, FaLock, FaSort, FaSortUp, FaSortDown } from 'react-icons/fa';
import { useRouter } from 'next/navigation';

/**
 * Component ProblemsTable - Hiển thị danh sách các bài tập thuật toán dưới dạng bảng.
 * Hỗ trợ các tính năng: phân trang, lọc theo độ khó, sắp xếp theo trạng thái/tiêu đề/độ khó.
 *
 * @param {Array} problems - Danh sách các bài tập được truyền từ component cha.
 * @param {boolean} loading - Trạng thái đang tải dữ liệu bài tập từ API.
 * @param {function} getDifficultyColor - Hàm định dạng màu sắc CSS tương ứng với từng cấp độ khó.
 * @param {string} filteredDifficulty - Giá trị độ khó đang được chọn để lọc (nếu có).
 * @param {number} currentPage - Trang hiện tại của dữ liệu phân trang (mặc định: 1).
 * @param {number} limit - Số lượng bài tập giới hạn trên mỗi trang (mặc định: 10).
 */
const ProblemsTable = ({ problems, loading, getDifficultyColor, filteredDifficulty, currentPage = 1, limit = 10 }) => {
    const router = useRouter();
    
    // State lưu tên trường đang được sắp xếp (ví dụ: 'status', 'title', 'difficulty')
    const [sortField, setSortField] = useState('');
    
    // State lưu hướng sắp xếp: 'asc' (tăng dần) hoặc 'desc' (giảm dần)
    const [sortDirection, setSortDirection] = useState('asc');

    // Tính số thứ tự bắt đầu của bài tập cho trang hiện tại (phục vụ hiển thị hoặc các logic liên quan)
    const startIndex = (currentPage - 1) * limit;

    /**
     * Hàm helper chuẩn hóa và lấy tên độ khó từ thuộc tính difficulty của bài tập.
     * Thuộc tính difficulty có thể là object, array hoặc string tùy thuộc vào dữ liệu API trả về.
     * 
     * @param {any} difficulty - Thông tin độ khó của bài tập.
     * @returns {string} - Tên độ khó được chuẩn hóa (ví dụ: Bronze, Silver, Gold, Platinum).
     */
    const getDifficultyName = (difficulty) => {
        if (!difficulty) return 'Unknown';
        if (Array.isArray(difficulty) && difficulty.length > 0) {
            return difficulty[0].name || 'Unknown';
        }
        if (typeof difficulty === 'object') {
            return difficulty.name || 'Unknown';
        }
        return difficulty;
    };

    /**
     * Hàm hiển thị Icon trạng thái của bài tập (đã giải quyết hay đang khóa).
     * 
     * @param {object} problem - Dữ liệu của một bài tập cụ thể.
     * @returns {JSX.Element} - Icon check xanh lá nếu đã giải, khóa xám nếu bị khóa, hoặc thẻ trống.
     */
    const getStatusIcon = (problem) => {
        if (problem.isSolved) {
            return (
                <div className="flex items-center justify-center">
                    <FaCheck className="text-green-500" /> {/* ✅ Đã giải */}
                </div>
            );
        }
        if (problem.locked) {
            return (
                <div className="flex items-center justify-center">
                    <FaLock className="text-gray-400" /> {/* 🔒 Bài khóa */}
                </div>
            );
        }
        return <div className="w-4 h-4"></div>; // Placeholder để giữ căn lề đồng đều
    };

    /**
     * Xử lý sự kiện click vào tiêu đề cột để thực hiện sắp xếp dữ liệu.
     * Nếu nhấn lại vào cột đang được sắp xếp, hướng sắp xếp sẽ đảo ngược (asc <-> desc).
     * Nếu nhấn cột khác, cột đó sẽ được thiết lập sắp xếp tăng dần ('asc').
     * 
     * @param {string} field - Tên cột cần sắp xếp.
     */
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    /**
     * Trả về icon sắp xếp (Sort Up, Sort Down, hoặc Sort mặc định) tùy theo trạng thái sắp xếp hiện tại.
     * 
     * @param {string} field - Tên cột.
     * @returns {JSX.Element} - Icon tương ứng với trạng thái sắp xếp của cột.
     */
    const getSortIcon = (field) => {
        if (sortField !== field) return <FaSort className="ml-1 text-gray-300" />;
        return sortDirection === 'asc' ? (
            <FaSortUp className="ml-1 text-blue-500" />
        ) : (
            <FaSortDown className="ml-1 text-blue-500" />
        );
    };

    /**
     * Điều hướng người dùng sang trang làm bài chi tiết khi nhấn vào tên bài tập.
     * 
     * @param {string} problemId - ID của bài tập.
     */
    const handleProblemClick = (problemId) => {
        router.push(`/submit/${problemId}`);
    };

    // Lọc danh sách bài tập theo độ khó được truyền từ thanh lọc filter
    const filteredProblems = filteredDifficulty
        ? problems.filter((p) => {
              const diffName = getDifficultyName(p.difficulty);
              return diffName.toLowerCase() === filteredDifficulty.toLowerCase();
          })
        : problems;

    // Tiến hành sắp xếp danh sách bài tập đã lọc dựa trên cột sortField và hướng sortDirection
    const sortedProblems = [...filteredProblems].sort((a, b) => {
        if (sortField === 'title') {
            // Sắp xếp theo thứ tự bảng chữ cái tiếng Anh của tiêu đề bài tập
            return sortDirection === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
        } else if (sortField === 'difficulty') {
            // Sắp xếp theo cấp độ tăng/giảm dần dựa trên định nghĩa thứ tự (Bronze -> Platinum)
            const diffA = getDifficultyName(a.difficulty);
            const diffB = getDifficultyName(b.difficulty);
            const difficultyOrder = { Bronze: 1, Silver: 2, Gold: 3, Platinum: 4 };
            const valueA = difficultyOrder[diffA] || 0;
            const valueB = difficultyOrder[diffB] || 0;
            return sortDirection === 'asc' ? valueA - valueB : valueB - valueA;
        } else if (sortField === 'status') {
            // Sắp xếp theo trạng thái làm bài (bài đã giải xong vs bài chưa giải)
            return sortDirection === 'asc'
                ? Number(a.isSolved) - Number(b.isSolved)
                : Number(b.isSolved) - Number(a.isSolved);
        }
        return 0;
    });

    return (
        <div className="bg-white rounded-lg shadow overflow-hidden z-0">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        {/* Cột trạng thái: Sắp xếp theo bài đã giải / chưa giải */}
                        <th
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20 cursor-pointer"
                            onClick={() => handleSort('status')}
                        >
                            <div className="flex items-center justify-center">Status {getSortIcon('status')}</div>
                        </th>
                        {/* Cột tiêu đề: Sắp xếp theo bảng chữ cái A-Z/Z-A */}
                        <th
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                            onClick={() => handleSort('title')}
                        >
                            <div className="flex items-center">Title {getSortIcon('title')}</div>
                        </th>
                        {/* Cột hiển thị nút lời giải (Solution) */}
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                            Solution
                        </th>
                        {/* Cột độ khó: Sắp xếp theo độ khó (Bronze, Silver, Gold, Platinum) */}
                        <th
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32 cursor-pointer"
                            onClick={() => handleSort('difficulty')}
                        >
                            <div className="flex items-center">Difficulty {getSortIcon('difficulty')}</div>
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                        // Trạng thái đang tải dữ liệu
                        <tr>
                            <td colSpan={4} className="px-6 py-4">
                                <div className="flex justify-center items-center">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                                    <span className="ml-2 text-gray-500">Loading problems...</span>
                                </div>
                            </td>
                        </tr>
                    ) : sortedProblems.length === 0 ? (
                        // Không tìm thấy bài tập nào khớp bộ lọc
                        <tr>
                            <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                                No problems found
                            </td>
                        </tr>
                    ) : (
                        // Render danh sách bài tập sau khi lọc và sắp xếp
                        sortedProblems.map((problem, index) => (
                            <tr
                                key={problem._id}
                                className={`hover:bg-gray-50 transition-colors duration-150 ${
                                    problem.isSolved ? 'bg-green-50' : ''
                                }`}
                            >
                                {/* Cột hiển thị icon trạng thái */}
                                <td className="px-6 py-4 whitespace-nowrap">{getStatusIcon(problem)}</td>
                                {/* Cột hiển thị tiêu đề và điều hướng */}
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div
                                        onClick={() => handleProblemClick(problem._id)}
                                        className={`text-sm font-medium cursor-pointer hover:text-blue-600 ${
                                            problem.isSolved ? 'text-green-700' : 'text-gray-900'
                                        }`}
                                    >
                                        {problem.title}
                                    </div>
                                </td>
                                {/* Cột xem lời giải của hệ thống hoặc bài nộp của tôi */}
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                                    {problem.source_code ? (
                                        <button
                                            className="text-blue-500 hover:text-blue-700 transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                // Xử lý xem mã nguồn giải mẫu của bài tập
                                            }}
                                        >
                                            📄 View
                                        </button>
                                    ) : problem.isSolved ? (
                                        <button
                                            className="text-green-500 hover:text-green-700 transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                // Xử lý xem lời giải đã nộp và được chấp nhận của bản thân
                                            }}
                                        >
                                            📄 My Solution
                                        </button>
                                    ) : (
                                        <span className="text-gray-400">-</span>
                                    )}
                                </td>
                                {/* Cột hiển thị độ khó có màu sắc */}
                                <td
                                    className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${getDifficultyColor(
                                        getDifficultyName(problem.difficulty),
                                    )}`}
                                >
                                    {getDifficultyName(problem.difficulty)}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default ProblemsTable;
