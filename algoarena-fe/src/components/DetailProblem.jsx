'use client';

import { TbNotes } from 'react-icons/tb';
import { GrPowerCycle } from 'react-icons/gr';
import { useEffect, useRef, useState } from 'react';
import TagLevel from './TagLevel';
import DOMPurify from 'dompurify';
import request from '../utils/server';
import { Space, Table, Tag } from 'antd';
import formatDate from '../utils/formatDay';
import fortmantRunTime from '@/utils/fortmatRunTime';
import { toastInfo } from '@/utils/toasty';
import ChatMatch from './ChatMatch';

// Các tab hiển thị chính trong phần chi tiết bài tập
const tags = {
    description: 'description', // Tab hiển thị đề bài / mô tả
    submissions: 'submissions', // Tab hiển thị lịch sử nộp bài
    chat: 'chat',               // Tab chat (nếu là trong trận đấu)
};

// Cấu hình các cột của bảng danh sách lịch sử nộp bài (Ant Design Table)
const columns = [
    {
        title: 'Index',
        dataIndex: 'index',
        key: 'index',
        width: '10%',
        align: 'center',
        render: (text, record, index) => index + 1, // Hiển thị số thứ tự tăng dần
    },
    {
        title: 'Date',
        dataIndex: 'date',
        sorter: (a, b) => new Date(a.date) - new Date(b.date), // Sắp xếp theo ngày nộp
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
        sorter: (a, b) => a.runtime - b.runtime, // Sắp xếp theo thời gian chạy
        width: '18%',
        align: 'center',
    },
    {
        title: 'Memory (MB)',
        dataIndex: 'memory',
        sorter: (a, b) => a.memory - b.memory,   // Sắp xếp theo dung lượng RAM sử dụng
        width: '18%',
        align: 'center',
    },
    {
        title: 'Score',
        dataIndex: 'score',
        sorter: (a, b) => a.score - b.score,     // Sắp xếp theo điểm đạt được (ví dụ: 100/100)
        width: '18%',
        align: 'center',
    },
];

/**
 * Component hiển thị thông tin chi tiết bài tập bao gồm đề bài (Description) và Lịch sử nộp bài (Submissions).
 * Đồng thời hiển thị bộ đếm ngược thời gian nếu người dùng đang ở trong trận đấu trực tuyến (Match).
 */
function DetailProblem({ matchId, languages, endTime, problemId, router }) {
    // Trạng thái tab đang chọn (mặc định hiển thị mô tả đề bài)
    const [tag, setTag] = useState(tags.description);
    // Trạng thái lưu trữ dữ liệu bài tập
    const [data, setData] = useState({
        _id: '',
        title: '',
        description: '',
    });
    // Trạng thái lưu lịch sử nộp bài
    const [submission, setSubmission] = useState([]);
    // Trạng thái đếm ngược thời gian của trận đấu (tính theo giây)
    const [time, setTime] = useState(Math.max(Math.floor((new Date(endTime).getTime() - Date.now()) / 1000), 0));
    // Ref ngăn chặn việc gọi API fetch trùng lặp 2 lần do React StrictMode
    const isFetched = useRef(false);

    const onChange = (pagination, filters, sorter, extra) => {
        console.log('params', pagination, filters, sorter, extra);
    };

    /**
     * Hàm map languageId nhận từ API sang tên ngôn ngữ hiển thị (vd: 71 -> "Python (3.8.1)")
     */
    const checkLanguage = (languageId) => {
        for (let item of languages) {
            if (item.id == languageId) return item.name;
        }
    };

    // Effect: Lấy thông tin bài tập khi khởi tạo hoặc khi matchId thay đổi
    useEffect(() => {
        if (isFetched.current) return;
        isFetched.current = true;

        const fetchData = async () => {
            try {
                let response;
                if (matchId) {
                    // Nếu ở trong phòng đấu, lấy dữ liệu qua API match
                    response = await request.get(`/match/${matchId}`);
                    // Nếu trận đấu đã kết thúc, thông báo và chuyển hướng về phòng chờ
                    if (response.status === 200 && response.data.data.matchStatus === 'Completed') {
                        toastInfo('The match finished!');
                        router.push('/room');
                    }
                } else {
                    // Nếu tự luyện tập bình thường, lấy dữ liệu bài tập qua API problem
                    response = await request.get(`/problems/${problemId}`);
                }
                if (response.status === 200) {
                    setData(response.data.data);
                }
            } catch (error) {
                console.log(error);
            }
        };

        fetchData();
    }, [matchId]);

    // Effect: Đồng hồ đếm ngược thời gian thi đấu cập nhật mỗi giây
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

    // Effect: Khi người dùng chuyển sang tab Submissions, tiến hành gọi API lấy lịch sử nộp bài của bài tập này
    useEffect(() => {
        if (tag == tags.submissions) {
            async function query() {
                const response = await request.get('/submission/history/' + problemId);
                if (response.status === 200) {
                    let dataSource = response.data.data;

                    // Định dạng lại các trường dữ liệu để phù hợp với định nghĩa columns của Ant Table
                    dataSource = dataSource.map((item, index) => ({
                        key: index,
                        date: formatDate(item.createdAt),
                        language: checkLanguage(item.languageId),
                        runtime: item.time,
                        memory: item.memory,
                        score: item.score,
                    }));
                    setSubmission(dataSource);
                }
            }
            query();
        }
    }, [tag]);

    console.log(tag === tags.submissions);

    return (
        <div className=" h-full">
            {/* Header chứa các nút chuyển tab */}
            <div className="flex bg-gray-50 items-center h-[30px] space-x-3 px-3 py-2">
                <button
                    onClick={(e) => {
                        setTag(e.currentTarget.value);
                    }}
                    value={tags.description}
                    className={'flex items-center cursor-pointer ' + `${tag !== tags.description ? 'opacity-60' : ''}`}
                >
                    <TbNotes className="text-xl text-sky-300" />
                    <span className="block ml-1 text-sm ">Description</span>
                </button>
                <div className="h-[20px] w-[2px] rounded-lg bg-gray-300 "></div>
                
                {/* Nếu không ở trong trận đấu thì hiện Tab Lịch sử nộp bài, ngược lại thì hiện bộ đếm ngược thời gian */}
                {!matchId ? (
                    <button
                        onClick={(e) => {
                            setTag(e.currentTarget.value);
                        }}
                        value={tags.submissions}
                        className={
                            'flex items-center cursor-pointer ' + `${tag !== tags.submissions ? 'opacity-60' : ''}`
                        }
                    >
                        <GrPowerCycle className="text-xl text-amber-300" />
                        <span className="block ml-2 text-sm">Submissions</span>
                    </button>
                ) : (
                    <>
                        {/* Định dạng số giây đếm ngược thành MM:SS và hiển thị */}
                        <span className="text-green-600 font-bold">{fortmantRunTime(time)}</span>
                    </>
                )}
            </div>

            {/* Hiển thị chi tiết đề bài (Tab Description) */}
            {tag === tags.description ? (
                <div className="px-4 py-5 space-y-3 overflow-y-scroll pb-12  h-full">
                    {/* ID bài tập được rút gọn lấy 6 ký tự cuối cùng */}
                    <h1 className="text-3xl font-semibold">
                        {'#' + data._id.slice(data._id.length - 6, data._id.length) + '. ' + data?.title}
                    </h1>
                    <div>
                        <span className="text-base font-light">Level: </span>
                        <TagLevel />
                    </div>
                    {/* Render nội dung HTML đề bài an toàn chống XSS nhờ DOMPurify */}
                    <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(data?.description || '') }}></div>
                </div>
            ) : (
                /* Hiển thị danh sách lịch sử các lần nộp bài (Tab Submissions) */
                <>
                    <div className="px-4 py-5 space-y-3 pb-12  h-full">
                        <Table pagination={false} columns={columns} dataSource={submission} onChange={onChange} />
                    </div>
                </>
            )}
        </div>
    );
}

export default DetailProblem;
