'use client';

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Description from './Description'; // Sử dụng Editor Rich Text (TipTap) cho phần mô tả
import { DatePicker, Input, Select, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import Link from 'next/link';
import '@ant-design/v5-patch-for-react-19'; // Sửa lỗi tương thích Ant Design trên React 19
const { RangePicker } = DatePicker;

/**
 * Trang Tạo Contest (Tổ chức cuộc thi lập trình mới)
 * Chức năng: Cho phép giảng viên/admin nhập tiêu đề cuộc thi, mô tả chi tiết,
 * chọn rank (độ khó), chọn khoảng thời gian bắt đầu & kết thúc và nhập các bộ test case mẫu.
 */
const Contest = () => {
    // State quản lý các giá trị nhập vào của Form
    const [title, setTitle] = useState(''); // Tiêu đề cuộc thi
    const [description, setDescription] = useState(''); // Nội dung mô tả cuộc thi (HTML từ RichText Editor)
    const [testCases, setTestCases] = useState([]); // Danh sách các testcase {key, input, expectedOutput}
    const [rankOptions, setRankOptions] = useState([]); // Danh sách Rank lấy từ API để làm options cho Select
    const [selectedRank, setSelectedRank] = useState(null); // Rank được admin lựa chọn
    const [selectedTime, setSelectedTime] = useState(null); // Khoảng thời gian bắt đầu và kết thúc (mảng 2 phần tử Dayjs)
    const [errors, setErrors] = useState({}); // Lưu các thông báo lỗi kiểm tra dữ liệu ở client
    const [loading, setLoading] = useState(false); // Trạng thái đang gửi yêu cầu tạo cuộc thi lên server

    // Effect tự động tải danh sách các Ranks từ backend khi trang được load
    useEffect(() => {
        const fetchRanks = async () => {
            try {
                const response = await axios.get('http://localhost:8080/api/v1/rank/viewAllRanks');
                if (response.status === 200) {
                    // Ánh xạ danh sách rank từ API sang định dạng dùng được cho component Select của Ant Design
                    const rankData = response.data.data.ranks.map((rank) => ({
                        value: rank.name,
                        label: rank.name,
                    }));
                    setRankOptions(rankData);
                }
            } catch (error) {
                message.error('Cannot load rank list!');
                console.error('Error when getting ranks:', error);
            }
        };

        fetchRanks();
    }, []);

    // Hàm thêm một bộ test case mới vào danh sách
    const handleAddTestCase = () => {
        setTestCases([...testCases, { key: Date.now(), input: '', expectedOutput: '' }]);
    };

    // Hàm cập nhật nội dung (input hoặc expectedOutput) của một test case dựa vào key duy nhất
    const handleEditTestCase = (key, field, value) => {
        setTestCases((prev) => prev.map((tc) => (tc.key === key ? { ...tc, [field]: value } : tc)));
    };

    // Hàm xóa một test case khỏi danh sách dựa vào key
    const handleDeleteTestCase = (key) => {
        setTestCases((prev) => prev.filter((tc) => tc.key !== key));
    };

    // Hàm xóa toàn bộ dữ liệu hiện tại của form
    const clearFormFields = () => {
        setTitle('');
        setDescription('');
        setTestCases([]);
        setSelectedRank(null);
        setSelectedTime(null);
    };

    // Hàm phụ để trích xuất text thuần từ chuỗi HTML (phục vụ việc kiểm tra mô tả không bị rỗng)
    const extractTextFromHtml = (html) => {
        const temp = document.createElement('div');
        temp.innerHTML = html;
        return temp.textContent || temp.innerText || '';
    };

    // Hàm xác thực toàn bộ các trường dữ liệu trước khi submit lên server
    const validateFields = () => {
        const newErrors = {};
        const currentDate = new Date();

        // 1. Kiểm tra tiêu đề
        if (!title.trim()) newErrors.title = 'Please enter a title';

        // 2. Kiểm tra mô tả (chuyển HTML sang văn bản thuần để kiểm tra khoảng trắng)
        const plainDescription = extractTextFromHtml(description);
        if (!plainDescription.trim()) newErrors.description = 'Please enter a description';

        // 3. Kiểm tra rank
        if (!selectedRank) newErrors.selectedRank = 'Please select a rank';

        // 4. Kiểm tra thời gian bắt đầu và kết thúc
        if (!selectedTime || selectedTime.length !== 2) {
            newErrors.selectedTime = 'Please select a valid time';
        } else {
            const startTime = selectedTime[0].toDate();
            const endTime = selectedTime[1].toDate();

            if (startTime >= endTime) {
                newErrors.selectedTime = 'Start time must be before end time';
            } else if (startTime < currentDate) {
                newErrors.selectedTime = 'Start time must be from now onwards';
            }
        }

        // 5. Kiểm tra test case
        if (testCases.length === 0) {
            newErrors.testCases = 'Please add at least one test case';
        } else {
            testCases.forEach((tc, index) => {
                if (!tc.input.trim() || !tc.expectedOutput.trim()) {
                    newErrors[`testCase-${index}`] = 'Test case cannot be empty';
                }
            });
        }

        setErrors(newErrors);
        // Trả về true nếu không có bất kỳ lỗi nào
        return Object.keys(newErrors).length === 0;
    };

    // Hàm xử lý submit tạo cuộc thi
    const handleSubmit = async () => {
        if (!validateFields()) {
            message.error('Please fill in all the information!');
            return;
        }

        let updatedDescription = description;

        // Nếu có test case, lấy test case đầu tiên để chèn thêm mẫu Ví dụ (Example) vào cuối nội dung mô tả
        if (testCases && testCases.length > 0) {
            const firstTestCase = testCases[0];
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
        setLoading(true);

        // Chuẩn bị dữ liệu gửi lên API backend
        const requestData = {
            title,
            description: updatedDescription,
            difficulty: [selectedRank],
            startDate: selectedTime[0].toISOString(),
            endDate: selectedTime[1].toISOString(),
            testCases: testCases.map((tc) => ({
                input: tc.input,
                expectedOutput: tc.expectedOutput,
            })),
        };

        try {
            const response = await axios.post('http://localhost:8080/api/v1/contest/createContest', requestData, {
                withCredentials: true, // Gửi cookie định danh phiên đăng nhập của admin
            });
            if (response.status === 200) {
                message.success('Contest has been posted successfully!');
                // Reload lại trang sau khi đăng thành công để reset trạng thái cuộc thi mới
                window.location.reload();
            } else {
                message.error('An error occurred, please try again!');
            }
        } catch (error) {
            console.error('Error when sending data:', error);
            message.error('Cannot send data, please check the server!');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto bg-white rounded-lg shadow-md">
            {/* Thanh tiêu đề */}
            <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h2 className="text-2xl font-semibold text-gray-800">Post Contest</h2>
                {/* Đường dẫn tới danh sách contest cá nhân */}
                <Link href="/contest/myContest">
                    <button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center">
                        List My Contest
                    </button>
                </Link>
            </div>

            <div className="space-y-6">
                {/* Nhập tiêu đề */}
                <div className="form-group">
                    <label className="block text-gray-700 font-medium mb-2">Title</label>
                    <Input
                        placeholder="Enter title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        size="large"
                        className="rounded-lg"
                    />
                    {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
                </div>

                {/* Nhập nội dung mô tả chi tiết bằng Rich Text editor */}
                <div className="form-group">
                    <label className="block text-gray-700 font-medium mb-2">Description</label>
                    <Description value={description} setValue={setDescription} />
                    {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                </div>

                {/* Phần chọn Rank (Độ khó) và Khoảng thời gian */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Chọn độ khó */}
                    <div className="form-group">
                        <label className="block text-gray-700 font-medium mb-2">Select Rank:</label>
                        <Select
                            placeholder="Select rank"
                            options={rankOptions}
                            value={selectedRank || undefined}
                            style={{ width: '100%' }}
                            size="large"
                            onChange={setSelectedRank}
                            className="rounded-lg"
                        />
                        {errors.selectedRank && <p className="text-red-500 text-sm mt-1">{errors.selectedRank}</p>}
                    </div>

                    {/* Chọn thời gian diễn ra cuộc thi */}
                    <div className="form-group">
                        <label className="block text-gray-700 font-medium mb-2">Select Time:</label>
                        <RangePicker
                            showTime
                            style={{ width: '100%' }}
                            size="large"
                            onChange={(value) => setSelectedTime(value)}
                            className="rounded-lg"
                        />
                        {errors.selectedTime && <p className="text-red-500 text-sm mt-1">{errors.selectedTime}</p>}
                    </div>
                </div>

                {/* Phần cấu hình các Test Cases */}
                <div className="form-group mt-6">
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-gray-700 font-medium">Test Cases List</label>
                        {/* Nút thêm mới test case */}
                        <button
                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-lg transition-colors flex items-center"
                            onClick={handleAddTestCase}
                        >
                            <PlusOutlined className="mr-1" /> Add Test Case
                        </button>
                    </div>
                    {errors.testCases && <p className="text-red-500 text-sm">{errors.testCases}</p>}

                    {/* Danh sách các testcase hiện có */}
                    <div className="mt-2 space-y-3">
                        {testCases.length === 0 ? (
                            <div className="text-center py-8 border-2 border-dashed rounded-lg text-gray-500">
                                No test cases yet. Click "Add Test Case" to start.
                            </div>
                        ) : (
                            testCases.map((testCase, index) => (
                                <div key={testCase.key} className="flex gap-2 items-start bg-gray-50 p-3 rounded-lg">
                                    <div className="font-medium text-gray-500 w-8 mt-2">{index + 1}.</div>
                                    {/* Textarea nhập Dữ liệu đầu vào (Input) */}
                                    <div className="flex-1">
                                        <textarea
                                            className="w-full p-2 border rounded-lg"
                                            placeholder="📥 Input"
                                            value={testCase.input}
                                            onChange={(e) => handleEditTestCase(testCase.key, 'input', e.target.value)}
                                            rows={3}
                                        />
                                    </div>
                                    {/* Textarea nhập Kết quả mong đợi (Expected Output) */}
                                    <div className="flex-1 max-w-md">
                                        <textarea
                                            className="w-full p-2 border rounded-lg"
                                            placeholder="📤 Expected Output"
                                            value={testCase.expectedOutput}
                                            onChange={(e) =>
                                                handleEditTestCase(testCase.key, 'expectedOutput', e.target.value)
                                            }
                                            rows={3}
                                        />
                                    </div>
                                    {/* Nút xóa bộ test case này */}
                                    <button
                                        className="p-2 text-red-500 hover:text-red-700 transition-colors"
                                        onClick={() => handleDeleteTestCase(testCase.key)}
                                    >
                                        <DeleteOutlined />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Nút xác nhận gửi yêu cầu đăng cuộc thi */}
                <button
                    className={`${loading ? 'bg-green-400' : 'bg-green-500 hover:bg-green-600'} text-white px-4 py-3 rounded-lg mt-6 w-full transition-colors font-medium`}
                    onClick={handleSubmit}
                    disabled={loading}
                >
                    {loading ? 'Processing...' : 'Post Contest'}
                </button>
            </div>
        </div>
    );
};

export default Contest;

