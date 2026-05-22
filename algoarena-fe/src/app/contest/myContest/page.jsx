'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Trash2, Edit, Plus, Eye } from 'lucide-react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Modal, Form, Input, Select, DatePicker, Button, Divider, Row, Col, message } from 'antd';
const { Option } = Select;
const { RangePicker } = DatePicker;
import dayjs from 'dayjs';
import '@ant-design/v5-patch-for-react-19';
import Description from '../create/Description';
import truncateHTML from '@/utils/truncateHTML';

/**
 * Trang Quản Lý Cuộc Thi Của Tôi (ContestManagementPage)
 * Chức năng:
 *  - Hiển thị danh sách các cuộc thi (Contest) do chính người dùng hiện tại tạo.
 *  - Cung cấp biểu đồ phân bố cuộc thi theo Rank sử dụng Recharts.
 *  - Hiển thị số liệu thống kê (Tổng số, Đang diễn ra, Đã kết thúc) với hiệu ứng chạy số mượt mà.
 *  - Cho phép sửa đổi thông tin cuộc thi và các bộ test case thông qua một Modal Form tiện lợi.
 *  - Cho phép xóa cuộc thi.
 */
export default function ContestManagementPage() {
    const [contests, setContests] = useState([]); // Danh sách toàn bộ cuộc thi của tôi
    const [currentPage, setCurrentPage] = useState(1); // Trang hiện tại trong bảng phân trang
    const [descriptions, setDescription] = useState(''); // State tạm để lưu trữ mô tả cuộc thi khi chỉnh sửa (dùng trong mô tả RichText)
    const [itemsPerPage] = useState(10); // Số lượng dòng hiển thị trên một trang
    
    // State lưu trữ dữ liệu thống kê tĩnh
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        closed: 0,
        byRank: [], // Lưu trữ số lượng contest theo từng Rank để vẽ biểu đồ
    });
    
    // State lưu trữ các số liệu thống kê đang chạy hiệu ứng tăng số (animated)
    const [animatedStats, setAnimatedStats] = useState({
        total: 0,
        active: 0,
        closed: 0,
    });

    const animationRef = useRef(null); // Ref lưu ID của requestAnimationFrame nhằm phục vụ việc dọn dẹp (cancel)
    const [dataLoaded, setDataLoaded] = useState(false); // Trạng thái xác nhận dữ liệu từ API đã tải xong
    const [isModalOpen, setIsModalOpen] = useState(false); // Trạng thái ẩn/hiện Modal chỉnh sửa
    const [selectedContest, setSelectedContest] = useState(null); // Đối tượng cuộc thi đang được lựa chọn để sửa
    const [ranks, setRanks] = useState([]); // Danh sách các Rank khả dụng lấy từ hệ thống
    const [form] = Form.useForm(); // Hook của Ant Design dùng để quản lý trạng thái form chỉnh sửa

    // Effect đầu tiên thực thi khi component mount: Lấy danh sách cuộc thi và các Rank hiện có
    useEffect(() => {
        // Hàm lấy danh sách cuộc thi của tôi
        const fetchContests = async () => {
            try {
                const response = await axios.get('http://localhost:8080/api/v1/contest/viewAllMyContest', {
                    withCredentials: true, // Gửi cookie xác thực phiên
                });
                const contestsData = response.data.data.contests;
                setContests(contestsData);
                calculateStats(contestsData); // Tính toán dữ liệu thống kê
                setDataLoaded(true); // Kích hoạt chạy hiệu ứng đếm số
            } catch (error) {
                console.error('Error fetching contests:', error);
            }
        };

        // Hàm lấy toàn bộ danh sách Rank hiện có
        const fetchRanks = async () => {
            try {
                const response = await axios.get('http://localhost:8080/api/v1/rank/viewAllRanks');
                setRanks(response.data.data.ranks);
            } catch (error) {
                console.error('Error fetching ranks:', error);
            }
        };
        fetchRanks();
        fetchContests();

        // Cleanup function hủy animation đang chạy dở nếu component unmount
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, []);

    // Effect thứ hai: Tạo hiệu ứng số chạy tăng dần khi dữ liệu thống kê thay đổi
    useEffect(() => {
        if (!dataLoaded) return;

        let startTime;
        const duration = 1500; // Thời gian chạy hiệu ứng kéo dài 1.5 giây

        const startTotal = animatedStats.total;
        const startActive = animatedStats.active;
        const startClosed = animatedStats.closed;

        const targetTotal = stats.total;
        const targetActive = stats.active;
        const targetClosed = stats.closed;

        // Hàm xử lý tăng giá trị số theo thời gian thực (easing function)
        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Hàm ease-out giúp hiệu ứng chạy chậm dần khi gần đạt mục tiêu
            const easeOutQuad = (t) => t * (2 - t);
            const easedProgress = easeOutQuad(progress);

            setAnimatedStats({
                total: Math.floor(startTotal + (targetTotal - startTotal) * easedProgress),
                active: Math.floor(startActive + (targetActive - startActive) * easedProgress),
                closed: Math.floor(startClosed + (targetClosed - startClosed) * easedProgress),
            });

            if (progress < 1) {
                // Tiếp tục vòng lặp animation ở frame tiếp theo
                animationRef.current = requestAnimationFrame(animate);
            }
        };

        animationRef.current = requestAnimationFrame(animate);
    }, [stats, dataLoaded]);

    // Hàm tính toán các chỉ số thống kê từ danh sách cuộc thi tải về
    const calculateStats = (contestsData) => {
        const total = contestsData.length;
        // Lọc các cuộc thi có end date lớn hơn thời điểm hiện tại (đang diễn ra)
        const active = contestsData.filter((contest) => new Date(contest.endDate) > new Date()).length;
        const closed = total - active;

        // Thống kê số lượng cuộc thi theo từng Rank (độ khó) để đưa vào biểu đồ
        const rankMap = new Map();
        contestsData.forEach((contest) => {
            const rankName = contest.difficulty?.[0]?.name || 'Unspecified';
            if (!rankMap.has(rankName)) {
                rankMap.set(rankName, 0);
            }
            rankMap.set(rankName, rankMap.get(rankName) + 1);
        });

        // Chuyển Map thành mảng dạng [{name, value}] dùng cho Recharts
        const byRank = Array.from(rankMap).map(([name, value]) => ({ name, value }));

        setStats({ total, active, closed, byRank });
    };

    // Hàm xóa một cuộc thi
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this contest?')) return;

        try {
            await axios.delete(`http://localhost:8080/api/v1/contest/deleteContest/${id}`);
            // Loại bỏ cuộc thi đã xóa khỏi state cục bộ và cập nhật lại thống kê
            const updatedContests = contests.filter((contest) => contest._id !== id);
            setContests(updatedContests);
            calculateStats(updatedContests);
            message.success('Deleted successfully !');
        } catch (error) {
            console.error('Error deleting contest:', error);
        }
    };

    // Hàm chuẩn bị dữ liệu và mở Modal chỉnh sửa cuộc thi
    const showEditModal = (contest) => {
        setSelectedContest(contest);

        // Chuẩn bị định dạng cho danh sách các Test Cases cũ
        const formattedTestCases =
            contest.testCases?.map((testCase) => ({
                input: testCase.input,
                expectedOutput: testCase.expectedOutput,
            })) || [];

        // Đổ dữ liệu cũ vào các trường trong Form Antd
        form.setFieldsValue({
            title: contest.title,
            rank: contest.difficulty?.[0]?._id,
            dateRange: [dayjs(contest.startDate), dayjs(contest.endDate)], // Định dạng dạng Dayjs cho DatePicker
            testCases: formattedTestCases,
        });

        setIsModalOpen(true);
    };

    // Hàm gửi yêu cầu cập nhật cuộc thi lên backend
    const handleUpdateContest = async () => {
        try {
            // Xác thực dữ liệu của các trường trong Form
            const values = await form.validateFields();
            let updatedDescription = descriptions;

            // Nếu có test case, lấy test case đầu tiên để chèn thêm mẫu Ví dụ vào cuối phần mô tả mới
            if (values.testCases && values.testCases.length > 0) {
                const firstTestCase = values.testCases[0];
                const testCaseText = `
<br/>
<b>Example:</b><br/>
<pre>
Input:
${firstTestCase.input}

Expected Output:
${firstTestCase.expectedOutput}
</pre>
            `;
                updatedDescription += testCaseText;
            }
            const updatedData = {
                title: values.title,
                description: updatedDescription,
                difficulty: [values.rank],
                startDate: values.dateRange[0].toISOString(),
                endDate: values.dateRange[1].toISOString(),
                sourceCode: values.sourceCode,
                testCases: values.testCases || [],
            };

            const response = await axios.patch(
                `http://localhost:8080/api/v1/contest/updateContest/${selectedContest._id}`,
                updatedData,
            );

            // Cập nhật lại cuộc thi trong danh sách cục bộ sau khi chỉnh sửa thành công
            const updatedContests = contests.map((contest) =>
                contest._id === selectedContest._id ? response.data.data.contest : contest,
            );

            setContests(updatedContests);
            calculateStats(updatedContests);
            setIsModalOpen(false); // Đóng modal
            message.success('Updated successfully !');
        } catch (error) {
            console.error('Error updating contest:', error);
        }
    };

    // Mở chỉnh sửa và lưu giá trị HTML mô tả vào state
    const handleEdit = (contest) => {
        showEditModal(contest);
        setDescription(contest.description);
    };

    // Hàm phụ lấy ra chuỗi trạng thái Active/Closed tùy theo thời điểm kết thúc
    const getStatus = (startDate, endDate) => {
        return new Date(endDate) > new Date() ? 'Active' : 'Closed';
    };

    // Phân trang dữ liệu hiển thị trên bảng ở Client-side
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentContests = contests.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(contests.length / itemsPerPage);

    // Bảng màu cho các cột của biểu đồ
    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="bg-gray-100 p-6 rounded-lg mb-8">
                <div className="flex justify-between mb-4">
                    <h1 className="text-2xl font-bold">My Contests</h1>
                </div>

                {/* Khu vực thống kê và biểu đồ */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    {/* Biểu đồ Recharts */}
                    <div className="col-span-1 md:col-span-3 bg-white p-4 rounded-lg shadow-sm h-64">
                        <h2 className="text-lg font-semibold mb-2">Contest Distribution by Rank</h2>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={stats.byRank}
                                margin={{
                                    top: 5,
                                    right: 30,
                                    left: 20,
                                    bottom: 5,
                                }}
                            >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip formatter={(value) => [`${value} contests`, 'Count']} />
                                <Legend
                                    wrapperStyle={{ padding: '15px 15px', fontSize: '14px', letterSpacing: '2px' }}
                                />
                                <Bar dataKey="value" name="Number of Contests" fill="#8884d8" animationDuration={1500}>
                                    {stats.byRank.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Các thẻ Thống Kê Số Liệu Chạy Số (Animated) */}
                    <div className="col-span-1 grid grid-cols-1 gap-4">
                        {/* Tổng số cuộc thi */}
                        <div className="bg-blue-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center transition-all duration-300 hover:shadow-lg hover:bg-blue-200 transform hover:-translate-y-1">
                            <span className="text-blue-800 text-sm font-semibold">Total Contests</span>
                            <div className="relative">
                                <span className="text-blue-900 text-3xl font-bold">{animatedStats.total}</span>
                            </div>
                        </div>
                        {/* Đang hoạt động */}
                        <div className="bg-green-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center transition-all duration-300 hover:shadow-lg hover:bg-green-200 transform hover:-translate-y-1">
                            <span className="text-green-800 text-sm font-semibold">Active Contests</span>
                            <div className="relative">
                                <span className="text-green-900 text-3xl font-bold">{animatedStats.active}</span>
                            </div>
                        </div>
                        {/* Đã kết thúc */}
                        <div className="bg-red-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center transition-all duration-300 hover:shadow-lg hover:bg-red-200 transform hover:-translate-y-1">
                            <span className="text-red-800 text-sm font-semibold">Closed Contests</span>
                            <div className="relative">
                                <span className="text-red-900 text-3xl font-bold">{animatedStats.closed}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Nút Tạo cuộc thi mới */}
            <div className="flex justify-end mb-10">
                <Link href="/contest/create">
                    <button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center">
                        <Plus className="w-4 h-4 mr-2" />
                        Create New Contest
                    </button>
                </Link>
            </div>

            {/* Bảng danh sách cuộc thi */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Title</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Description</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Rank</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Test Case</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Start Date</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">End Date</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Status</th>
                                <th className="px-6 py-3 text-left font-medium text-xs text-blue-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {currentContests.map((contest) => (
                                <tr key={contest._id} className="hover:bg-gray-50">
                                    {/* Tiêu đề cuộc thi (cắt ngắn) */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="max-w-xs truncate" title={contest.title}>
                                            {truncateHTML(contest.title, 15)}
                                        </div>
                                    </td>
                                    {/* Mô tả cuộc thi (dạng HTML được render an toàn) */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div
                                            className="max-w-xs w-full h-6 overflow-hidden whitespace-nowrap text-ellipsis"
                                            title={contest.description}
                                            dangerouslySetInnerHTML={{
                                                __html: truncateHTML(
                                                    contest.description ||
                                                        'This CodeWars contest is sponsored by FunPlus.',
                                                    15,
                                                ),
                                            }}
                                        ></div>
                                    </td>
                                    {/* Rank và số testcase */}
                                    <td className="px-6 py-4 whitespace-nowrap">{contest.difficulty?.[0]?.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{contest.testCases?.length ?? 0}</td>
                                    {/* Ngày bắt đầu/kết thúc */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {new Date(contest.startDate).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {new Date(contest.endDate).toLocaleString()}
                                    </td>
                                    {/* Trạng thái hoạt động */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span
                                            className={`px-2 py-1 rounded-full text-xs font-medium ${getStatus(contest.startDate, contest.endDate) === 'Active' ? 'bg-green-200 text-green-700' : 'bg-red-200 text-red-700'}`}
                                        >
                                            {getStatus(contest.startDate, contest.endDate)}
                                        </span>
                                    </td>
                                    {/* Các hành động */}
                                    <td className="px-6 py-4 whitespace-nowrap flex space-x-2">
                                        {/* Xem chi tiết */}
                                        <Link
                                            href={`/contest/list/${contest._id}`}
                                            className="text-blue-500 hover:text-blue-700"
                                            title="View"
                                        >
                                            <Eye size={18} />
                                        </Link>
                                        {/* Sửa */}
                                        <button
                                            onClick={() => handleEdit(contest)}
                                            className="text-blue-500 hover:text-blue-700 transition-colors duration-200"
                                        >
                                            <Edit className="w-5 h-5 transform hover:scale-110 transition-transform duration-200" />
                                        </button>
                                        {/* Xóa */}
                                        <button
                                            onClick={() => handleDelete(contest._id)}
                                            className="text-red-500 hover:text-red-700 transition-colors duration-200"
                                        >
                                            <Trash2 className="w-5 h-5 transform hover:scale-110 transition-transform duration-200" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {currentContests.length === 0 && <h1 className="text-center p-7">Empty Data</h1>}
                </div>
                
                {/* Phần phân trang */}
                {totalPages > 1 && (
                    <div className="px-4 py-3 border-t flex items-center justify-center">
                        <nav className="flex items-center space-x-2">
                            <button
                                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className={`px-4 py-2 rounded-md transition-all duration-200 font-medium flex items-center ${
                                    currentPage === 1
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-blue-50 text-blue-600 hover:bg-blue-100 hover:shadow-sm'
                                }}`}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-4 w-4 mr-1"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 19l-7-7 7-7"
                                    />
                                </svg>
                                Previous
                            </button>

                            <div className="px-4 py-2 rounded-md bg-gray-50 text-gray-700 font-medium">
                                {currentPage} / {totalPages}
                            </div>

                            <button
                                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className={`px-4 py-2 rounded-md transition-all duration-200 font-medium flex items-center ${
                                    currentPage === totalPages
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-blue-50 text-blue-600 hover:bg-blue-100 hover:shadow-sm'
                                }}`}
                            >
                                Next
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-4 w-4 ml-1"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 5l7 7-7 7"
                                    />
                                </svg>
                            </button>
                        </nav>
                    </div>
                )}
            </div>

            {/* Modal cập nhật thông tin Cuộc Thi */}
            <Modal
                title="Update Contest"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                onOk={handleUpdateContest}
                width={800}
            >
                <Form form={form} layout="vertical">
                    {/* Nhập tiêu đề */}
                    <Form.Item label="Title" name="title" rules={[{ required: true, message: 'Please enter title!' }]}>
                        <Input />
                    </Form.Item>

                    {/* Soạn thảo mô tả bằng Rich Text component */}
                    <Form.Item label="Description">
                        <Description value={descriptions} setValue={setDescription} />
                    </Form.Item>

                    {/* Chọn độ khó */}
                    <Form.Item label="Rank" name="rank" rules={[{ required: true, message: 'Please select rank!' }]}>
                        <Select>
                            {ranks.map((rank) => (
                                <Option key={rank._id} value={rank._id}>
                                    {rank.name}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    {/* Chọn khoảng thời gian */}
                    <Form.Item
                        label="Time Range"
                        name="dateRange"
                        rules={[{ required: true, message: 'Please select time range!' }]}
                    >
                        <RangePicker showTime format="DD/MM/YYYY HH:mm:ss" style={{ width: '100%' }} />
                    </Form.Item>

                    <Divider orientation="left">Test Cases</Divider>

                    {/* Quản lý danh sách các test case chỉnh sửa sử dụng Form.List */}
                    <Form.List name="testCases">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map(({ key, name, ...restField }) => (
                                    <div
                                        key={key}
                                        style={{
                                            marginBottom: 24,
                                            border: '1px dashed #d9d9d9',
                                            padding: 16,
                                            borderRadius: 8,
                                        }}
                                    >
                                        <Row gutter={16}>
                                            {/* Dữ liệu đầu vào */}
                                            <Col span={11}>
                                                <Form.Item
                                                    {...restField}
                                                    name={[name, 'input']}
                                                    label="Input"
                                                    rules={[{ required: true, message: 'Input is required' }]}
                                                >
                                                    <Input.TextArea
                                                        autoSize={{ minRows: 3, maxRows: 6 }}
                                                        style={{ fontFamily: 'monospace' }}
                                                    />
                                                </Form.Item>
                                            </Col>
                                            {/* Dữ liệu đầu ra mong đợi */}
                                            <Col span={11}>
                                                <Form.Item
                                                    {...restField}
                                                    name={[name, 'expectedOutput']}
                                                    label="Expected Output"
                                                    rules={[{ required: true, message: 'Expected output is required' }]}
                                                >
                                                    <Input.TextArea
                                                        autoSize={{ minRows: 3, maxRows: 6 }}
                                                        style={{ fontFamily: 'monospace' }}
                                                    />
                                                </Form.Item>
                                            </Col>
                                            {/* Nút xóa testcase */}
                                            <Col
                                                span={2}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                <Button
                                                    type="text"
                                                    danger
                                                    icon={<Trash2 size={16} />}
                                                    onClick={() => remove(name)}
                                                    style={{ marginTop: 24 }}
                                                />
                                            </Col>
                                        </Row>
                                    </div>
                                ))}

                                {/* Nút thêm mới testcase */}
                                <Form.Item>
                                    <Button type="dashed" onClick={() => add()} block icon={<Plus size={16} />}>
                                        Add Test Case
                                    </Button>
                                </Form.Item>
                            </>
                        )}
                    </Form.List>
                </Form>
            </Modal>

            <style jsx global>{`
                @keyframes pulse {
                    0% {
                        transform: scale(1);
                    }
                    50% {
                        transform: scale(1.1);
                    }
                    100% {
                        transform: scale(1);
                    }
                }

                .animate-pulse {
                    animation: pulse 1.5s infinite;
                }
                .code-editor {
                    font-family: 'Courier New', monospace;
                    background-color: #f5f5f5;
                }
            `}</style>
        </div>
    );
}
;
}
