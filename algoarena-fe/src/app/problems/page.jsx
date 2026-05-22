'use client';
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaCheck, FaRegCalendarCheck, FaChevronDown, FaSearch, FaCog, FaRandom } from 'react-icons/fa';
import './page.css';
import TopicFilters from '@/components/problems/TopicFilters';
import FilterBar from '@/components/problems/FilterBar';
import Pagination from '@/components/problems/Pagination';
import ProblemsTable from '@/components/problems/ProblemTable';
import CourseSlider from '@/components/problems/CodingPlatformSlider';
import AlgorithmType from '@/components/problems/AlgorithmType';
import CodingPlatformSlider from '@/components/problems/CodingPlatformSlider';

const ProblemList = () => {
    // State lưu danh sách loại thuật toán (để lọc)
    const [algorithmTypes, setAlgorithmTypes] = useState([]);
    // State lưu toàn bộ bài tập lấy từ API
    const [problems, setProblems] = useState([]);
    // State lưu danh sách bài tập sau khi lọc (hiển thị ra màn hình)
    const [filteredProblems, setFilteredProblems] = useState([]);
    // State trạng thái đang tải dữ liệu
    const [loading, setLoading] = useState(true);
    // State thông tin phân trang
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalProblems: 0,
    });
    // State lưu các điều kiện lọc hiện tại
    const [filters, setFilters] = useState({
        difficulty: '',
        title: '',
        page: 1,
        limit: 5,
        algorithmTypes: [],
    });

    // Gọi API lần đầu khi component mount
    useEffect(() => {
        fetchProblems();
        fetchAlgorithmTypes();
    }, []);

    // Mỗi khi filters hoặc danh sách problems thay đổi → áp dụng lọc lại
    useEffect(() => {
        applyFilters();
    }, [filters, problems]);

    // Hàm lấy toàn bộ danh sách bài tập từ API
    const fetchProblems = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:8080/api/v1/problems/viewAllProblems', {
                params: {
                    page: filters.page,
                    limit: filters.limit,
                    difficulty: filters.difficulty || undefined,
                    title: filters.title || undefined,
                    userId: localStorage.getItem('userId') || undefined, // Lấy userId từ localStorage để biết bài nào đã giải
                },
            });
            const allProblems = response.data.problems || [];

            setProblems(allProblems);
            setFilteredProblems(allProblems);
            // Tính toán thông tin phân trang dựa trên tổng số bài
            setPagination({
                currentPage: 1,
                totalPages: Math.ceil(allProblems.length / filters.limit),
                totalProblems: allProblems.length,
            });
        } catch (error) {
            console.error('Error fetching problems:', error);
        } finally {
            setLoading(false);
        }
    };

    // Hàm lấy danh sách các loại thuật toán từ API (dùng cho filter)
    const fetchAlgorithmTypes = async () => {
        try {
            const response = await axios.get('http://localhost:8080/api/v1/algorithmTypes/ViewalgorithmTypes');
            const allAlgorithmTypes = response.data.data || [];
            setAlgorithmTypes(allAlgorithmTypes);
        } catch (error) {
            console.error('Error fetching algorithm types:', error);
        }
    };

    // Hàm lọc bài tập phía client dựa trên các điều kiện trong state `filters`
    const applyFilters = () => {
        let filtered = [...problems];

        // Lọc theo độ khó (difficulty)
        if (filters.difficulty) {
            filtered = filtered.filter((problem) => {
                const difficulties = problem.difficulty.map((d) => d.name.toLowerCase());
                return difficulties.includes(filters.difficulty.toLowerCase());
            });
        }

        // Lọc theo tên bài tập (tìm kiếm theo từ khóa)
        if (filters.title) {
            filtered = filtered.filter((problem) => problem.title.toLowerCase().includes(filters.title.toLowerCase()));
        }

        // Lọc theo trạng thái (đã giải / chưa giải)
        if (filters.status) {
            filtered = filtered.filter((problem) => {
                const isSolved = problem.isSolved;
                return filters.status === 'Solved' ? isSolved : !isSolved;
            });
        }

        // Lọc theo loại thuật toán được chọn
        if (filters.algorithmTypes.length > 0) {
            filtered = filtered.filter((problem) => {
                if (problem.algorithmTypes && Array.isArray(problem.algorithmTypes)) {
                    return problem.algorithmTypes.some((type) => filters.algorithmTypes.includes(type.name || type));
                } else if (problem.algorithmType && typeof problem.algorithmType === 'object') {
                    return filters.algorithmTypes.includes(problem.algorithmType.name);
                } else if (problem.categories && Array.isArray(problem.categories)) {
                    return problem.categories.some((cat) => filters.algorithmTypes.includes(cat.name || cat));
                }
                return false;
            });
        }

        // Cắt danh sách theo trang hiện tại (phân trang phía client)
        const start = (filters.page - 1) * filters.limit;
        const end = start + filters.limit;
        console.log('Filtered problems:', filtered);

        setFilteredProblems(filtered.slice(start, end));
        // Cập nhật thông tin phân trang sau khi lọc
        setPagination({
            currentPage: filters.page,
            totalPages: Math.ceil(filtered.length / filters.limit),
            totalProblems: filtered.length,
        });
    };

    // Hàm cập nhật 1 điều kiện lọc bất kỳ (difficulty, title, status, page...)
    // Khi thay đổi filter khác page thì reset về trang 1
    const handleFilterChange = (key, value) => {
        setFilters((prev) => ({
            ...prev,
            [key]: value,
            page: key === 'page' ? value : 1,
        }));
    };

    // Hàm cập nhật lọc theo danh sách loại thuật toán được chọn
    const handleAlgorithmTypeFilter = (selectedTypes) => {
        setFilters((prev) => ({
            ...prev,
            algorithmTypes: selectedTypes,
            page: 1,
        }));
    };

    // Hàm trả về class màu CSS tương ứng với độ khó của bài tập
    const getDifficultyColor = (difficulty) => {
        if (!difficulty) return '';
        let level;
        if (Array.isArray(difficulty) && difficulty.length > 0) {
            level = difficulty[0].name?.toLowerCase();
        } else if (typeof difficulty === 'object') {
            level = difficulty.name?.toLowerCase();
        } else {
            level = String(difficulty).toLowerCase();
        }

        switch (level) {
            case 'bronze':
                return 'text-orange-500';
            case 'silver':
                return 'text-gray-400';
            case 'gold':
                return 'text-yellow-500';
            case 'platinum':
                return 'text-blue-500';
            default:
                return '';
        }
    };

    return (
        <div className="container mx-auto px-4 py-6 bg-gray-50 ">
            {/* Slider giới thiệu platform */}
            <CodingPlatformSlider />

            {/* Component lọc theo loại thuật toán (đang tắt) */}
            {/* <AlgorithmType
                algorithmType={algorithmTypes}
                loading={loading}
                onFilterSelect={handleAlgorithmTypeFilter}
            /> */}

            {/* Thanh lọc (tìm kiếm, độ khó, trạng thái) */}
            <FilterBar filters={filters} handleFilterChange={handleFilterChange} />

            {/* Hiển thị các loại thuật toán đang được lọc (nếu có) */}
            {filters.algorithmTypes.length > 0 && (
                <div className="mb-4 bg-blue-50 p-3 rounded-md border border-blue-200 text-blue-800 text-sm">
                    <strong>Filtered by Algorithm Types:</strong> {filters.algorithmTypes.join(', ')}
                </div>
            )}

            {/* Bảng hiển thị danh sách bài tập đã lọc */}
            <ProblemsTable
                problems={filteredProblems}
                loading={loading}
                getDifficultyColor={getDifficultyColor}
                filteredDifficulty={filters.difficulty}
            />

            {/* Component phân trang */}
            <Pagination pagination={pagination} filters={filters} handleFilterChange={handleFilterChange} />
        </div>
    );
};

export default ProblemList;
