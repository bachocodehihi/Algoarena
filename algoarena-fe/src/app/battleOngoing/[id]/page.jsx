'use client';

import { Editor } from '@monaco-editor/react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { FaCode, FaPlay } from 'react-icons/fa6';
import { RiFullscreenLine } from 'react-icons/ri';
import { IoIosArrowUp, IoIosArrowDown } from 'react-icons/io';
import { LuTerminal } from 'react-icons/lu';
import { MdOutlineCloudUpload } from 'react-icons/md';
import { use, useEffect, useRef, useState } from 'react';
import { Button, Popover, Spin } from 'antd';
import axios from 'axios';
import DetailProblem from '@/components/DetailProblem';
import request from '@/utils/server';
import { toastInfo, toastSuccess } from '@/utils/toasty';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSocket } from '@/components/ContextProvider';

function Submit({ params }) {
    const [fullCodeEditor, setFullCodeEditor] = useState(false);   // Toggle toàn màn hình cho editor
    const [languages, setLanguages] = useState([]);                 // Danh sách ngôn ngữ từ Judge0
    const [idLanguage, setIdLanguage] = useState({});              // Ngôn ngữ đang chọn { id, name }
    const [open, setOpen] = useState(false);                       // Trạng thái mở dropdown ngôn ngữ
    const [sourceCode, setSourceCode] = useState('');              // Source code người dùng đang viết
    const [isLoading, setIsLoading] = useState(false);             // Đang chờ kết quả
    const [isSubmitting, setIsSubmitting] = useState(false);       // Đã nộp bài (tránh nộp lại)
    const editorRef = useRef(null);                                 // Ref tới Monaco Editor instance
    const [testResult, setTestResult] = useState(null);            // Kết quả sau khi nộp/chạy thử
    const router = useRouter();

    // Lấy problemId từ query string (?problemId=...) và roomId từ dynamic route
    const problemId = useSearchParams().get('problemId');
    const { id } = use(params);
    const roomId = id;
    const socket = useSocket(); // Socket.IO instance từ ContextProvider (dùng chung toàn app)

    // Callback khi Monaco Editor mount xong → lưu instance vào ref
    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;
    }

    // Lắng nghe sự kiện kết nối socket thành công
    useEffect(() => {
        if (!socket) return;
        socket.on('connect', () => {
            console.log('Connected to socket server');
        });
    }, [socket]);

    // Lấy danh sách ngôn ngữ lập trình từ Judge0 khi component mount
    useEffect(() => {
        const fetchLanguages = async () => {
            try {
                const response = await axios.get('https://ce.judge0.com/languages');
                if (response.status === 200) {
                    const data = response.data || [];
                    const languageMap = {};

                    // Gom nhóm ngôn ngữ trùng tên, chỉ giữ lại 1 ID
                    data.forEach((item) => {
                        const name = item.name.split(' ')[0];
                        if (!languageMap[name]) {
                            languageMap[name] = item.id;
                        }
                    });

                    // Chuyển từ object sang array
                    const languages = Object.entries(languageMap).map(([name, id]) => ({
                        id,
                        name,
                    }));

                    setLanguages(languages);
                    setIdLanguage({
                        id: languages[4]?.id,
                        name: languages[4]?.name,
                    });
                }
            } catch (error) {
                console.error('Error fetching languages:', error);
                toastInfo('Failed to load languages');
            }
        };

        fetchLanguages();
    }, []);

    // Lắng nghe các Socket event liên quan đến kết quả nộp bài trong trận battle
    useEffect(() => {
        if (!socket) return;

        // Khi server xác nhận nộp bài thành công → cập nhật kết quả
        socket.on('submission_success', (submission) => {
            setTestResult({
                status: 'success',
                data: {
                    status: submission.status,
                    score: `${submission.grade}/${submission.total}`,
                    memory: submission.memoryUsage,
                    time: submission.executionTime,
                },
            });
            toastSuccess('Submission is successfully');
            setIsSubmitting(false);
        });

        // Khi có cập nhật về bài nộp (vd: người khác nộp xong)
        // Nếu isComplete = true → tất cả đã nộp → redirect sang kết quả
        socket.on('submission_update', ({ submission, isComplete, redirectUrl }) => {
            setTestResult({
                status: 'success',
                data: {
                    status: submission.status,
                    score: `${submission.grade}/${submission.total}`,
                    memory: submission.memoryUsage,
                    time: submission.executionTime,
                    timeSubmission: submission.timeSubmission,
                },
            });

            if (isComplete) {
                toastSuccess('Tất cả người chơi đã nộp bài!');
                if (redirectUrl) {
                    router.push(redirectUrl);
                }
            }
        });

        // Khi trận đấu kết thúc (thời gian hết hoặc tất cả đã nộp)
        // Lưu kết quả vào localStorage và redirect sang trang kết quả
        socket.on('battle_finished', ({ message, room, rankings, winner, redirectUrl }) => {
            toastSuccess(message || 'Trận đấu đã kết thúc!');

            // Lưu kết quả vào localStorage để trang matchResult đọc
            localStorage.setItem(
                'battleResult',
                JSON.stringify({
                    rankings,
                    winner,
                    room,
                }),
            );

            if (redirectUrl) {
                router.push(redirectUrl);
            }
        });

        // Khi có lỗi trong quá trình nộp bài
        socket.on('submission_error', ({ message }) => {
            setTestResult({
                status: 'warning',
                message: message,
            });
            setIsSubmitting(false);
            setIsLoading(false);
            toastInfo(message);
        });

        // Cleanup: hủy đăng ký khi component unmount
        return () => {
            socket.off('submission_success');
            socket.off('submission_update');
            socket.off('submission_error');
            socket.off('battle_finished');
        };
    }, [socket, router, roomId]);

    // Hàm nộp bài trong trận battle: emit socket event thay vì gọi REST API
    const handleSubmit = async () => {
        try {
            if (isSubmitting) return; // Tránh nộp nhiều lần

            const code = editorRef.current?.getValue();
            if (!code) {
                toastInfo('Please fill your code');
                return;
            }

            setIsLoading(true);
            setIsSubmitting(true);

            // Emit event nộp bài lên server qua Socket
            socket.emit('submit_code', {
                roomId,
                username: localStorage.getItem('username'),
                sourceCode: code,
                languageId: idLanguage.id,
            });
            // Chuyển sang trang chờ kết quả trận
            router.push(`/battleOngoing/matchResult/${roomId}`);
        } catch (error) {
            console.error('Submission error:', error);
            setTestResult({
                status: 'warning',
                message: 'Failed to submit solution',
            });
            toastInfo('Failed to submit solution');
        } finally {
            setIsLoading(false);
        }
    };

    // Hàm chạy thử code (Run) với test case công khai của bài
    const handleRunCode = async () => {
        try {
            const code = editorRef.current?.getValue();
            if (!code) {
                toastInfo('Please fill your code');
                return;
            }

            setIsLoading(true);
            const response = await request.post('/submission/run', {
                sourceCode: code,
                languageId: idLanguage.id,
                problemId: problemId,
            });

            if (response.data) {
                setTestResult(response.data); // Cập nhật kết quả chạy thử
            }
        } catch (error) {
            console.error('Run code error:', error);
            setTestResult({
                status: 'warning',
                message: error.response?.data?.message || 'Failed to run code',
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Khi người dùng chọn ngôn ngữ mới: gọi AI tạo skeleton code (template nhập liệu)
    useEffect(() => {
        const fetchAndSetupProblem = async () => {
            try {
                if (!problemId || !idLanguage?.name) {
                    return;
                }

                const response = await request.get(`/problems/${problemId}`);
                const problemData = response.data?.data;

                if (!problemData?.description) {
                    throw new Error('Invalid problem data');
                }

                // Prompt gửi AI: yêu cầu tạo skeleton code theo ngôn ngữ đã chọn
                const text = `
                   Yêu cầu:
- Chỉ viết phần khai báo thư viện, khai báo hàm (chỉ phần signature, tên hàm tùy ý), và hàm main chỉ chứa phần nhập dữ liệu theo đúng thứ tự input đã cho.
- Không bao gồm bất kỳ lời giải thích, comment, hay phần thân của hàm.
- Chỉ trả về code thuần dạng text, không có blockcode, không có đánh dấu ngôn ngữ, không có markdown.

Đề bài: ${problemData.description}

- Ngôn ngữ: ${idLanguage.name}

Chỉ trả về code thuần dạng text, không có blockcode, không có đánh dấu ngôn ngữ, không có markdown.
                `.trim();

                const source = await request.post('/user/chatbot', { text });
                const sourceCode = source?.data?.data?.response?.candidates?.[0]?.content?.parts?.[0]?.text;

                // Điền skeleton code vào editor
                if (editorRef.current && sourceCode) {
                    editorRef.current.setValue(sourceCode);
                    setSourceCode(sourceCode);
                }
            } catch (error) {
                console.error('Error fetching problem:', error);
                toastInfo('Failed to load problem');
            }
        };

        fetchAndSetupProblem();
    }, [idLanguage?.id, problemId]); // Chạy lại khi ngôn ngữ hoặc bài tập thay đổi

    return (
        <div className="min-h-[88vh] relative bg-gray-100">
            {/* Layout chia đôi: trái = đề bài, phải = code editor */}
            <PanelGroup className="!h-[88vh]" direction="horizontal">
                {/* Panel trái: chi tiết đề bài */}
                <Panel defaultSize={fullCodeEditor ? 0 : 50}>
                    <div className="bg-white h-full rounded-lg overflow-hidden">
                        <DetailProblem languages={languages} problemId={problemId} />
                    </div>
                </Panel>

                <PanelResizeHandle className="w-3 bg-transparent cursor-ew-resize" />

                {/* Panel phải: code editor + kết quả */}
                <Panel defaultSize={fullCodeEditor ? 100 : 50}>
                    <PanelGroup direction="vertical">
                        <Panel defaultSize={95}>
                            <div className="bg-white rounded-lg overflow-hidden h-full">
                                {/* Toolbar: Code, Run, Submit, Fullscreen */}
                                <div className="flex bg-gray-100 items-center justify-between h-[30px] px-3 py-2">
                                    <div className="flex items-center space-x-4">
                                        <div className="flex items-center space-x-1">
                                            <FaCode className="text-green-500 text-xl" />
                                            <span>Code</span>
                                        </div>
                                        {/* Nút chạy thử */}
                                        <button
                                            onClick={handleRunCode}
                                            className="flex items-center space-x-1 hover:opacity-60 hover:bg-gray-200 px-2"
                                            disabled={isLoading}
                                        >
                                            <FaPlay className="text-sm" />
                                            <span>Run</span>
                                        </button>
                                        {/* Nút nộp bài (disabled khi đang loading hoặc đã submit) */}
                                        <button
                                            onClick={handleSubmit}
                                            className={`flex items-center text-green-500 space-x-1 hover:opacity-60 hover:bg-gray-200 px-2
                                                        ${isLoading || isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            disabled={isLoading || isSubmitting}
                                        >
                                            <MdOutlineCloudUpload className="text-xl" />
                                            <span>Submit</span>
                                        </button>
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        {/* Toggle toàn màn hình */}
                                        <button onClick={() => setFullCodeEditor(!fullCodeEditor)}>
                                            <RiFullscreenLine className="text-xl" />
                                        </button>
                                        <button>
                                            <IoIosArrowUp className="text-xl" />
                                        </button>
                                    </div>
                                </div>

                                {/* Dropdown chọn ngôn ngữ lập trình */}
                                <div>
                                    <Popover
                                        open={open}
                                        onOpenChange={() => setOpen(!open)}
                                        placement="bottomLeft"
                                        content={
                                            <div className="max-h-[300px] overflow-y-scroll space-y-1">
                                                {languages.map((item) => (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => {
                                                            setIdLanguage(item);
                                                            setOpen(false);
                                                        }}
                                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                                    >
                                                        {item.name}
                                                    </button>
                                                ))}
                                            </div>
                                        }
                                    >
                                        <Button className="!border-none hover:!text-black" icon={<IoIosArrowDown />}>
                                            {idLanguage.name || 'Select Language'}
                                        </Button>
                                    </Popover>
                                </div>

                                {/* Monaco Code Editor - theme tối, có số dòng và minimap */}
                                <Editor
                                    height="calc(100% - 80px)"
                                    defaultLanguage={(idLanguage?.name || '').toLowerCase()}
                                    value={sourceCode}
                                    theme="vs-dark"
                                    onMount={handleEditorDidMount}
                                    onChange={setSourceCode}
                                    options={{
                                        minimap: { enabled: true },
                                        lineNumbers: 'on',
                                        fontSize: 14,
                                        tabSize: 2,
                                    }}
                                />
                            </div>
                        </Panel>

                        <PanelResizeHandle className="h-2 bg-transparent cursor-ns-resize" />

                        {/* Panel kết quả: hiển thị sau khi nộp bài hoặc chạy thử */}
                        <Panel className="min-h-[47px]">
                            <div className="bg-white h-full rounded-lg overflow-y-auto">
                                <div className="bg-gray-200 p-3 sticky top-0">
                                    {isLoading ? (
                                        <Spin /> // Spinner khi đang chờ kết quả
                                    ) : (
                                        <div className="flex items-center">
                                            <LuTerminal className="text-xl text-green-500 mr-2" />
                                            <span className="text-sm">Test Result</span>
                                        </div>
                                    )}
                                </div>

                                {/* Kết quả thành công */}
                                {testResult?.status === 'success' && (
                                    <div className="p-4">
                                        <h2
                                            className={`text-3xl ${
                                                testResult.data.status === 'Accepted'
                                                    ? 'text-green-600'
                                                    : 'text-red-600'
                                            }`}
                                        >
                                            {testResult.data.status}
                                        </h2>
                                        <div className="mt-4 space-y-2">
                                            <h3 className="text-yellow-600">Score: {testResult.data.score}</h3>
                                            <h3 className="text-purple-600">Time: {testResult.data.time} ms</h3>
                                            <h3 className="text-sky-600">Memory: {testResult.data.memory} KB</h3>
                                        </div>
                                    </div>
                                )}

                                {/* Kết quả sai / lỗi */}
                                {testResult?.status === 'warning' && (
                                    <div className="p-4">
                                        <h2 className="text-red-600 text-3xl">Error</h2>
                                        <p className="mt-2 text-orange-600">{testResult.message}</p>
                                        {testResult.data && (
                                            <div className="mt-4 space-y-2">
                                                <h3 className="text-green-600">
                                                    Input: <span className="font-mono">{testResult.data.testcase?.input}</span>
                                                </h3>
                                                <h3 className="text-purple-600">
                                                    Expected: <span className="font-mono">{testResult.data.testcase?.expectedOutput}</span>
                                                </h3>
                                                <h3 className="text-sky-600">
                                                    Output: <span className="font-mono">{testResult.data.result?.stdout}</span>
                                                </h3>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </Panel>
                    </PanelGroup>
                </Panel>
            </PanelGroup>
        </div>
    );
}

export default Submit;
