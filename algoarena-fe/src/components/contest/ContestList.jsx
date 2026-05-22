'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

// Định nghĩa thứ tự các cấp bậc hạng để phục vụ việc so sánh quyền tham gia cuộc thi
const rankOrder = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

/**
 * Component ContestList - Hiển thị danh sách các cuộc thi (Contest) với đầy đủ tính năng:
 * Tìm kiếm theo tiêu đề, lọc theo rank tối thiểu, kiểm tra quyền truy cập của người dùng theo rank hiện tại, phân trang.
 * 
 * @param {Array} initialContests - Danh sách các cuộc thi mặc định ban đầu.
 * @param {string} userRank - Cấp bậc hạng hiện tại của người dùng (ví dụ: Silver, Gold...) để đối chiếu quyền tham gia.
 */
const ContestList = ({ contests: initialContests, userRank }) => {
    const router = useRouter();
    
    // State lưu từ khóa tìm kiếm cuộc thi theo tiêu đề
    const [searchTerm, setSearchTerm] = useState('');
    
    // State lưu ID rank đã chọn trên bộ lọc
    const [selectedRank, setSelectedRank] = useState('');
    
    // State lưu danh sách các rank tải từ API dùng hiển thị trong thẻ <select>
    const [rankOptions, setRankOptions] = useState([]);
    
    // State lưu danh sách cuộc thi sau khi đã lọc
    const [contests, setContests] = useState(initialContests);
    
    // State quản lý trạng thái tải dữ liệu cuộc thi
    const [loading, setLoading] = useState(false);

    // Effect lấy danh sách tất cả các Rank hiện có trên Server
    useEffect(() => {
        const fetchRanks = async () => {
            try {
                const response = await axios.get('http://localhost:8080/api/v1/rank/viewAllRanks');
                if (response.status === 200) {
                    const rankData = response.data.data.ranks.map((rank) => ({
                        value: rank._id,
                        label: rank.name,
                    }));
                    setRankOptions(rankData);
                }
            } catch (error) {
                console.error('Error when getting ranks:', error);
            }
        };
        fetchRanks();
    }, []);

    // Effect tự động gọi API lấy danh sách cuộc thi đã lọc dựa trên từ khóa tìm kiếm và rank đã chọn (kèm debounce 500ms)
    useEffect(() => {
        const fetchFilteredContests = async () => {
            setLoading(true);
            try {
                let url = 'http://localhost:8080/api/v1/contest/viewAllContest?';

                if (searchTerm) {
                    url += `title=${searchTerm}&`;
                }

                if (selectedRank) {
                    url += `difficulty=${selectedRank}`;
                }

                const response = await axios.get(url);
                if (response.status === 200) {
                    const data = response.data.data.contests;
                    
                    /**
                     * Hàm kiểm tra xem cuộc thi có phù hợp với rank hiện tại của người dùng hay không.
                     * Chỉ cho phép người dùng nhìn thấy/tham gia các cuộc thi có yêu cầu rank nhỏ hơn hoặc bằng rank hiện tại của họ.
                     */
                    const isContestVisibleToUser = (contest) => {
                        if (!contest.difficulty || contest.difficulty.length === 0) return true;
                        if (!userRank) return false;

                        const contestRank = contest.difficulty[0]?.name || null;
                        if (!contestRank) return true;

                        const userRankIndex = rankOrder.indexOf(userRank);
                        const contestRankIndex = rankOrder.indexOf(contestRank);

                        if (userRankIndex === -1 || contestRankIndex === -1) return true;

                        return contestRankIndex <= userRankIndex;
                    };
                    const newData = data.filter(isContestVisibleToUser);
                    setContests(newData || []);
                }
            } catch (error) {
                console.error('Error fetching filtered contests:', error);
                setContests(initialContests);
            } finally {
                setLoading(false);
            }
        };

        // Kỹ thuật Debounce để giảm số lượng API request khi người dùng đang nhập từ khóa
        const timeoutId = setTimeout(() => {
            fetchFilteredContests();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [searchTerm, selectedRank, initialContests]);

    /**
     * Hàm helper lấy đường dẫn ảnh nền tương ứng với phân hạng độ khó của cuộc thi.
     * 
     * @param {string} rank - Tên hạng của cuộc thi.
     * @returns {string} - Đường dẫn URL đến ảnh nền.
     */
    const getBackgroundImage = (rank) => {
        const backgroundMap = {
            bronze: '/nen1.jpg',
            silver: '/nen2.jpg',
            gold: '/nen3.jpg',
            platinum: '/nen1.jpg',
            diamond: '/nen2.jpg',
            master: '/nen3.jpg',
            grandmaster: '/nen2.jpg',
        };
        return backgroundMap[rank] || '/nen1.jpg';
    };

    const itemsPerPage = 5; // Số lượng cuộc thi trên mỗi trang
    const [currentPage, setCurrentPage] = useState(1); // Trang hiện tại

    // Lọc ra danh sách các cuộc thi sắp diễn ra hoặc đang diễn ra (chưa kết thúc)
    const upcomingContests = useMemo(() => {
        return contests.filter((contest) => new Date(contest.endDate) >= new Date());
    }, [contests]);

    // Tổng số trang phân trang
    const totalPages = Math.ceil(upcomingContests.length / itemsPerPage);

    // Reset lại trang hiện tại về 1 khi người dùng đổi bộ lọc (tìm kiếm/rank)
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedRank]);

    // Tính chỉ mục của các phần tử cần hiển thị trên trang hiện tại
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentContests = upcomingContests.slice(startIndex, endIndex);

    /**
     * Hàm xử lý khi người dùng đổi trang.
     * 
     * @param {number} newPage - Trang mới cần chuyển tới.
     */
    const handlePageChange = (newPage) => {
        if (newPage > 0 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    };

    /**
     * Hàm định dạng chuỗi ISO Date sang định dạng ngày giờ Việt Nam.
     * 
     * @param {string} isoDate - Chuỗi thời gian định dạng ISO.
     * @returns {string} - Ngày giờ đã được định dạng.
     */
    const formatDate = (isoDate) => {
        if (!isoDate) return 'Unknown date';
        const date = new Date(isoDate);
        return date.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    };

    // Hàm callback xử lý thay đổi từ khóa tìm kiếm
    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    // Hàm callback xử lý chọn rank lọc
    const handleRankChange = (e) => {
        setSelectedRank(e.target.value);
    };

    // Hàm callback xóa tất cả bộ lọc
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedRank('');
    };
    console.log('All contests:', contests);

    return (
        <div className="p-4">
            {/* Thanh công cụ tìm kiếm và lọc Rank */}
            <div className="mb-6 flex flex-col md:flex-row gap-4">
                {/* Ô nhập tìm kiếm tiêu đề */}
                <div className="flex-1">
                    <input
                        type="text"
                        placeholder="search by title..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                {/* Select lọc theo Rank */}
                <div className="w-full md:w-35">
                    <select
                        value={selectedRank}
                        onChange={handleRankChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All Ranks</option>
                        {rankOptions.map((rank) => (
                            <option key={rank.value} value={rank.value}>
                                {rank.label}
                            </option>
                        ))}
                    </select>
                </div>
                {/* Nút reset bộ lọc */}
                <button
                    onClick={clearFilters}
                    className="px-1 py-2 text-red-600 border border-gray-600 rounded-lg hover:bg-blue-50"
                >
                    Clear Filters
                </button>
            </div>

            {/* Trạng thái tải dữ liệu */}
            {loading ? (
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            ) : (
                <>
                    {/* Render danh sách cuộc thi dưới dạng các thẻ hàng ngang */}
                    <div className="space-y-4">
                        {currentContests.length > 0 ? (
                            currentContests.map((contest, index) => {
                                const rank = contest.difficulty?.[0]?.name?.toLowerCase();
                                const backgroundImage = getBackgroundImage(rank);

                                return (
                                    <div
                                        key={contest._id || index}
                                        onClick={() => {
                                            // Chuyển hướng vào cuộc thi nếu cuộc thi đã chính thức bắt đầu
                                            // Lưu ý: Biến `now` không được định nghĩa trực tiếp tại render scope này, hệ thống sẽ tham chiếu toàn cục hoặc sử dụng so sánh `new Date()`.
                                            if (new Date(contest.startDate) <= new Date()) {
                                                router.push(`/contest/${contest._id}`);
                                            }
                                        }}
                                        className="border border-gray-400 overflow-hidden shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer p-4 flex flex-col md:flex-row items-center gap-4 rounded-lg"
                                    >
                                        {/* Ảnh nền thu nhỏ của cuộc thi */}
                                        <div
                                            className="w-full md:w-40 h-30 bg-gray-300 rounded-lg"
                                            style={{
                                                backgroundImage: `url(${backgroundImage})`,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center',
                                                minHeight: '120px',
                                            }}
                                        ></div>

                                        {/* Thông tin cuộc thi */}
                                        <div className="flex-1 space-y-2">
                                            <h3 className="text-lg font-semibold">
                                                {contest.title.length > 25
                                                    ? `${contest.title.substring(0, 25)}...`
                                                    : contest.title}
                                            </h3>

                                            <p className="text-sm">
                                                ⏲️ Start Date:{' '}
                                                <span className="rounded">{formatDate(contest.startDate)}</span>
                                            </p>
                                            <p className="text-sm">
                                                ⏲️ End Date:{' '}
                                                <span className="rounded">{formatDate(contest.endDate)}</span>
                                            </p>
                                            <p className="text-sm">
                                                🔥 Rank:
                                                {contest.difficulty && contest.difficulty.length > 0 ? (
                                                    <span className="font-medium"> {contest.difficulty[0].name}</span>
                                                ) : (
                                                    <span className="text-gray-500"> Unknown</span>
                                                )}
                                            </p>
                                        </div>
                                        {/* Nút Join nếu cuộc thi đang mở, ngược lại hiển thị trạng thái Sắp diễn ra */}
                                        {new Date(contest.startDate) <= new Date() ? (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    router.push(`/contest/${contest._id}`);
                                                }}
                                                className="px-4 py-2 rounded-lg font-medium transition-all duration-200 bg-blue-500 text-white border border-blue-600 hover:bg-blue-600 hover:border-blue-700 hover:shadow-md"
                                            >
                                                Join
                                            </button>
                                        ) : (
                                            <span className="px-4 py-2 text-sm font-medium text-gray-500 border border-gray-300 rounded-lg">
                                                ⏳ Coming soon
                                            </span>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                No contests found matching your criteria.
                            </div>
                        )}
                    </div>

                    {/* Thanh Phân Trang */}
                    {upcomingContests.length > 0 && (
                        <div className="flex justify-center items-center py-6 space-x-2">
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className={`px-3 py-1 border border-black rounded-md ${
                                    currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-200'
                                }`}
                            >
                                Prev
                            </button>
                            <span className="px-3 py-1 border border-black rounded-md">{currentPage}</span>
                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages || totalPages === 0}
                                className={`px-3 py-1 border border-black rounded-md ${
                                    currentPage === totalPages || totalPages === 0
                                        ? 'text-gray-400 cursor-not-allowed'
                                        : 'hover:bg-gray-200'
                                }`}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default ContestList;
