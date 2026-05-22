import React from 'react';
import { MdNavigateBefore, MdNavigateNext } from 'react-icons/md';

/**
 * Component Phân Trang (Pagination)
 * Quản lý giao diện chuyển đổi giữa các trang dữ liệu trong danh sách bài tập.
 * 
 * Props:
 * - pagination: Đối tượng chứa thông tin phân trang từ server (currentPage, totalProblems, totalPages)
 * - filters: Chứa các bộ lọc hiện tại bao gồm cả limit (số lượng bài tập hiển thị trên 1 trang)
 * - handleFilterChange: Hàm callback để thông báo khi người dùng nhấn chuyển trang
 */
const Pagination = ({ pagination, filters, handleFilterChange }) => {
    return (
        <div className="flex justify-between items-center mt-4 bg-white p-4 rounded-lg shadow-sm">
            {/* Hiển thị phạm vi bài tập đang xem (ví dụ: Showing 1 to 10 of 42 problems) */}
            <div className="text-sm text-gray-700 font-medium">
                Showing {(pagination.currentPage - 1) * filters.limit + 1} to{' '}
                {Math.min(pagination.currentPage * filters.limit, pagination.totalProblems)} of{' '}
                {pagination.totalProblems} problems
            </div>
            
            {/* Nút bấm chuyển hướng trang */}
            <div className="flex gap-2 items-center">
                {/* Nút Trang Trước (Prev) */}
                <button
                    className="px-3 py-1.5 border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 cursor-pointer transition-all flex items-center"
                    disabled={pagination.currentPage === 1}
                    onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                >
                    <MdNavigateBefore className="text-lg" />
                </button>

                {/* Danh sách các số trang (tối đa hiện 5 trang xung quanh trang hiện tại) */}
                {[...Array(Math.min(5, pagination.totalPages))].map((_, index) => {
                    // Thuật toán tính toán số trang hiển thị (giữ trang hiện tại làm trung tâm)
                    const pageNum = pagination.currentPage <= 3 ? index + 1 : pagination.currentPage + index - 2;

                    // Nếu số trang vượt quá tổng số trang thì không hiển thị
                    if (pageNum > pagination.totalPages) return null;

                    return (
                        <button
                            key={pageNum}
                            className={`px-3 py-1 rounded-lg cursor-pointer text-sm font-medium transition-all ${
                                pagination.currentPage === pageNum 
                                    ? 'bg-blue-500 text-white shadow-sm' 
                                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                            }`}
                            onClick={() => handleFilterChange('page', pageNum)}
                        >
                            {pageNum}
                        </button>
                    );
                })}

                {/* Nút Trang Sau (Next) */}
                <button
                    className="px-3 py-1.5 border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 cursor-pointer transition-all flex items-center"
                    disabled={pagination.currentPage === pagination.totalPages}
                    onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                >
                    <MdNavigateNext className="text-lg" />
                </button>
            </div>
        </div>
    );
};

export default Pagination;
