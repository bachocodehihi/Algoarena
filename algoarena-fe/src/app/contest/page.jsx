'use client';

import React, { useState, useEffect } from 'react';
import FeaturedContests from '../../components/contest/FeaturedContests';
import ContestList from '../../components/contest/ContestList';
import GlobalRanking from '../../components/contest/GlobalRanking';
import axios from 'axios';
import styles from './page.module.css';
import Link from 'next/link';

// Khai báo thứ tự phân hạng từ thấp đến cao để so sánh quyền tham gia cuộc thi
const rankOrder = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

/**
 * Component chính hiển thị danh sách các cuộc thi đấu (Contest Page)
 * Tự động lọc các cuộc thi phù hợp với phân hạng hiện tại của người dùng
 */
const Page = () => {
    // Trạng thái tab đang hoạt động
    const [activeTab, setActiveTab] = useState('global');
    // Danh sách toàn bộ các cuộc thi đấu lấy từ cơ sở dữ liệu
    const [contests, setContests] = useState([]);
    // Danh sách các cuộc thi nổi bật (featured contests)
    const [featuredContests, setFeaturedContests] = useState([]);
    // Trạng thái tải danh sách cuộc thi thông thường
    const [loading, setLoading] = useState(false);
    // Trạng thái tải danh sách cuộc thi nổi bật
    const [loadingFeatured, setLoadingFeatured] = useState(false);
    // Phân hạng hiện tại của người dùng (Bronze, Silver, Gold, etc.)
    const [userRank, setUserRank] = useState(null);
    // Trạng thái tải thông tin phân hạng của người dùng
    const [loadingUserRank, setLoadingUserRank] = useState(false);

    /**
     * Hàm gọi API lấy thông tin phân hạng (rank) hiện tại của người dùng
     */
    const fetchUserRank = async () => {
        setLoadingUserRank(true);
        try {
            const res = await axios.get('http://localhost:8080/api/v1/user/rank', {
                withCredentials: true,
            });
            const rankName = res.data.data.name || null;
            setUserRank(rankName);
            console.log('User Rank:', rankName);
        } catch (error) {
            console.error('Error fetching user rank:', error);
            setUserRank(null);
        }
        setLoadingUserRank(false);
    };

    /**
     * Hàm gọi API lấy danh sách toàn bộ các cuộc thi đấu có trong hệ thống
     */
    const fetchContests = async () => {
        setLoading(true);
        try {
            const { data } = await axios.get('http://localhost:8080/api/v1/contest/viewAllContest');
            setContests(data?.data?.contests || []);
            console.log('Fetched Contests:', data?.data?.contests);
        } catch (error) {
            console.error('Error fetching contests:', error);
        }
        setLoading(false);
    };

    /**
     * Hàm gọi API lấy danh sách các cuộc thi nổi bật
     */
    const fetchFeaturedContests = async () => {
        setLoadingFeatured(true);
        try {
            const { data } = await axios.get('http://localhost:8080/api/v1/contest/FeaturedContest');
            setFeaturedContests(data?.data?.contests || []);
            console.log('Fetched Featured Contests:', data?.data?.contests);
        } catch (error) {
            console.error('Error fetching featured contests:', error);
        }
        setLoadingFeatured(false);
    };

    // Tự động tải tất cả dữ liệu khi component được hiển thị
    useEffect(() => {
        fetchUserRank();
        fetchContests();
        fetchFeaturedContests();
    }, []);

    /**
     * Hàm kiểm tra xem một cuộc thi có hiển thị với người dùng hay không
     * Quy tắc: Người dùng chỉ được tham gia các cuộc thi có độ khó nhỏ hơn hoặc bằng phân hạng hiện tại của mình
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

    // Lọc danh sách các cuộc thi hiển thị phù hợp với phân hạng của người dùng
    const filteredContests = contests.filter(isContestVisibleToUser);
    const filteredFeaturedContests = featuredContests.filter(isContestVisibleToUser);

    return (
        <div className="bg-white min-h-screen text-gray-800">
            {/* Header Banner */}
            <Link href="/contest" className="block">
                <div className="bg-gray-800 py-10 text-center text-white relative hover:bg-gray-700 transition cursor-pointer">
                    <div className="mb-2">
                        <img src="/cup.png" alt="Trophy" className="w-35 h-40 mx-auto" />
                    </div>
                    <h1 className="text-2xl font-semibold mb-1">AlgoArena Contest</h1>
                    <p className="text-gray-300 text-sm">Challenge yourself every week and rise in the rankings!</p>
                </div>
            </Link>

            <div className="max-w-5xl mx-auto px-4 py-8">
                {/* Featured Contests */}
                {loadingFeatured ? (
                    <p className="text-center p-4">Loading featured contests...</p>
                ) : (
                    <FeaturedContests styles={styles} contests={filteredFeaturedContests} />
                )}

                {/* Contest List and Rankings */}
                <div className="flex flex-col md:flex-row gap-4 mt-8">
                    <div className="w-full md:w-2/3">
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow">
                            <div className="border-b border-gray-200 flex justify-start">
                                <button
                                    className={`py-3 px-6 text-lg font-bold flex-1 text-left transition-colors duration-300 ${
                                        activeTab === 'global' ? 'text-black-500 font-bold' : 'text-gray-500'
                                    } hover:text-orange-600`}
                                    onClick={() => setActiveTab('global')}
                                >
                                    Global Contests
                                </button>
                            </div>
                            {loading || loadingUserRank ? (
                                <p className="text-center p-4">Loading contests...</p>
                            ) : filteredContests.length === 0 ? (
                                <p className="text-center p-4">No contests available for your rank.</p>
                            ) : (
                                <ContestList styles={styles} contests={filteredContests} userRank={userRank} />
                            )}
                        </div>
                    </div>
                    <div className="w-full md:w-1/3">
                        <GlobalRanking styles={styles} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Page;
