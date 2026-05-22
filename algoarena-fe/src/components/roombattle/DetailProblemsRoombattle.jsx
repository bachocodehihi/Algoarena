'use client';

import { useEffect, useRef, useState } from 'react';
import { GrPowerCycle } from 'react-icons/gr';
import { TbNotes } from 'react-icons/tb';
import TagLevel from '../TagLevel';
import formatDate from '@/utils/formatDay';
import fortmantRunTime from '@/utils/fortmatRunTime';
import { DOMPurify } from '@chatui/core';
import { Table } from 'antd';
import axios from 'axios';
import request from '@/utils/server';

const tags = {
    description: 'description',
    submissions: 'submissions',
    chat: 'chat',
};

const columns = [
    {
        title: 'Index',
        dataIndex: 'index',
        key: 'index',
        width: '10%',
        align: 'center',
        render: (text, record, index) => index + 1,
    },
    {
        title: 'Date',
        dataIndex: 'date',
        sorter: (a, b) => new Date(a.date) - new Date(b.date),
        width: '18%',
        align: 'center',
    },
    {
        title: 'Language',
        dataIndex: 'language',
        onFilter: (value, record) => record.language === value,
        filterSearch: true,
        width: '18%',
        align: 'center',
    },
    {
        title: 'Runtime (ms)',
        dataIndex: 'runtime',
        sorter: (a, b) => a.runtime - b.runtime,
        width: '18%',
        align: 'center',
    },
    {
        title: 'Memory (MB)',
        dataIndex: 'memory',
        sorter: (a, b) => a.memory - b.memory,
        width: '18%',
        align: 'center',
    },
    {
        title: 'Score',
        dataIndex: 'score',
        sorter: (a, b) => a.score - b.score,
        width: '18%',
        align: 'center',
    },
];

/**
 * Component hiển thị chi tiết bài tập trong phòng đấu (DetailProblemsRoombattle)
 * Tương tự như DetailProblem nhưng được tối ưu hóa cho màn hình Room Battle:
 * - Gọi API chuyên biệt `/problems/viewOneProblems/${problemId}` để lấy đề bài.
 * - Quản lý độc lập trạng thái gọi API cho đề bài và lịch sử nộp bài nhờ các Ref.
 * - Tích hợp đếm ngược thời gian thi đấu và bảo mật XSS bằng DOMPurify.
 */
function DetailProblemsRoombattle({ matchId, languages, endTime, problemId, router }) {
    // Quản lý tab đang chọn (Mô tả đề bài / Lịch sử nộp bài)
    const [tag, setTag] = useState(tags.description);
    // Quản lý dữ liệu đề bài (tiêu đề, nội dung mô tả)
    const [data, setData] = useState({
        _id: '',
        title: '',
        description: '',
    });
    // Quản lý lịch sử nộp bài của bài tập này
    const [submission, setSubmission] = useState([]);
    // Trạng thái đếm ngược thời gian thi đấu (tính theo giây)
    const [time, setTime] = useState(Math.max(Math.floor((new Date(endTime).getTime() - Date.now()) / 1000), 0));
    
    // Các Ref đóng vai trò làm cờ hiệu, ngăn chặn React Strict Mode gọi lại API trùng lặp
    const isFetchedProblem = useRef(false);
    const isFetchedSubmission = useRef(false);

    const onChange = (pagination, filters, sorter, extra) => {
        console.log('params', pagination, filters, sorter, extra);
    };

    /**
     * Ánh xạ languageId sang tên ngôn ngữ tương ứng
     */
    const checkLanguage = (languageId) => {
        for (let item of languages) {
            if (item.id == languageId) return item.name;
        }
        return 'Unknown';
    };

    // Effect: Gọi API lấy đề bài dựa vào problemId
    useEffect(() => {
        if (isFetchedProblem.current || !problemId) return;
        isFetchedProblem.current = true;

        const fetchData = async () => {
            try {
                const response = await request.get(`/problems/viewOneProblems/${problemId}`);
                console.log('res 1 ', response);

                if (response.status === 200) {
                    setData(response.data.problem);
                }
            } catch (err) {
                console.error('Lỗi khi fetch problem:', err);
            }
        };

        fetchData();
    }, [problemId]);

    // Effect: Đồng hồ đếm ngược thời gian của phòng đấu, tự động cập nhật mỗi giây
    useEffect(() => {
        let id = setInterval(() => {
            setTime((prev) => {
                if (prev === 0) {
                    clearInterval(id);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => {
            if (id) clearInterval(id);
        };
    }, [endTime]);

    // Effect: Khi người dùng chọn tab Submissions, gọi API để lấy lịch sử nộp bài của bài tập này
    useEffect(() => {
        if (tag === tags.submissions && problemId && !isFetchedSubmission.current) {
            isFetchedSubmission.current = true;

            async function query() {
                try {
                    const response = await axios.get('/submission/history/' + problemId);
                    if (response.status === 200) {
                        let dataSource = response.data.data.map((item, index) => ({
                            key: index,
                            date: formatDate(item.createdAt),
                            language: checkLanguage(item.languageId),
                            runtime: item.time,
                            memory: item.memory,
                            score: item.score,
                        }));
                        setSubmission(dataSource);
                    }
                } catch (err) {
                    console.error('Lỗi khi fetch submissions:', err);
                }
            }
            query();
        }
    }, [tag, problemId]);

    return (
        <div className="h-full">
            {/* Header tab điều hướng */}
            <div className="flex bg-gray-50 items-center h-[30px] space-x-3 px-3 py-2">
                <button
                    onClick={(e) => setTag(e.currentTarget.value)}
                    value={tags.description}
                    className={'flex items-center cursor-pointer ' + `${tag !== tags.description ? 'opacity-60' : ''}`}
                >
                    <TbNotes className="text-xl text-sky-300" />
                    <span className="block ml-1 text-sm ">Description</span>
                </button>
                <div className="h-[20px] w-[2px] rounded-lg bg-gray-300 "></div>
                
                {/* Nếu đang trong trận đấu thì hiển thị đếm ngược thời gian thay vì tab Submissions */}
                {matchId ? (
                    <span className="text-green-600 font-bold">{fortmantRunTime(time)}</span>
                ) : (
                    <button
                        onClick={(e) => setTag(e.currentTarget.value)}
                        value={tags.submissions}
                        className={
                            'flex items-center cursor-pointer ' + `${tag !== tags.submissions ? 'opacity-60' : ''}`
                        }
                    >
                        <GrPowerCycle className="text-xl text-amber-300" />
                        <span className="block ml-2 text-sm">Submissions</span>
                    </button>
                )}
            </div>

            {/* Hiển thị Tab Đề bài */}
            {tag === tags.description ? (
                <div className="px-4 py-5 space-y-3 overflow-y-scroll pb-12 h-full">
                    {/* Hiển thị mã đề bài lấy 6 ký tự cuối cùng */}
                    <h1 className="text-3xl font-semibold">{'#' + data?._id?.slice(-6) + '. ' + data?.title}</h1>
                    <div>
                        <span className="text-base font-light">Level: </span>
                        <TagLevel />
                    </div>
                    {/* Render HTML mô tả an toàn chống XSS nhờ DOMPurify */}
                    <div
                        dangerouslySetInnerHTML={{
                            __html: DOMPurify.sanitize(data?.description || ''),
                        }}
                    ></div>
                </div>
            ) : (
                /* Hiển thị Tab Lịch sử nộp bài */
                <div className="px-4 py-5 space-y-3 pb-12 h-full">
                    <Table pagination={false} columns={columns} dataSource={submission} onChange={onChange} />
                </div>
            )}
        </div>
    );
}

export default DetailProblemsRoombattle;
