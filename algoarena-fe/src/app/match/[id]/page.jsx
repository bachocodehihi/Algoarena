'use client';

import { Editor } from '@monaco-editor/react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { FaCode } from 'react-icons/fa6';
import { RiFullscreenLine } from 'react-icons/ri';
import { IoIosArrowUp } from 'react-icons/io';
import { LuTerminal } from 'react-icons/lu';
import { FaPlay } from 'react-icons/fa6';
import { MdOutlineCloudUpload } from 'react-icons/md';
import { IoIosArrowDown } from 'react-icons/io';
import { useEffect, useRef, useState } from 'react';
import { Button, Popover, Spin } from 'antd';
import axios from 'axios';
import DetailProblem from '@/components/DetailProblem';
import request from '@/utils/server';
import { useSocket } from '@/components/ContextProvider';
import { useRouter, useParams } from 'next/navigation';
import { toastError, toastInfo, toastSuccess } from '@/utils/toasty';
import ChatMatch from '@/components/ChatMatch';
import Webcam from 'react-webcam';

// Số lần gian lận tối đa được phép trước khi bị phát hiện
const countAccept = 3;

function Submit() {
    const [fullCodeEditor, setFullCodeEditor] = useState(false);   // Toggle toàn màn hình editor
    const [languages, setLanguges] = useState([]);                  // Danh sách ngôn ngữ từ Judge0
    const [idLanguage, setIdlanguage] = useState({});              // Ngôn ngữ đang được chọn
    const [open, setOpen] = useState(false);                        // Trạng thái mở/đóng dropdown ngôn ngữ
    const [sourseCode, setSourceCode] = useState('');               // Source code người dùng viết
    const [isLoading, setIsLoading] = useState(false);             // Đang chờ kết quả
    const editorRef = useRef(null);                                  // Ref tới Monaco Editor instance
    const [testResult, setTestResult] = useState(null);            // Kết quả sau khi chạy thử
    const endTime = sessionStorage.getItem('endTime');             // Thời gian kết thúc trận (từ session)
    const socket = useSocket();                                     // Socket.IO instance từ ContextProvider
    const router = useRouter();
    const params = useParams();
    const [hasSubmission, setHasSubmission] = useState(false);     // Đã nộp bài hay chưa
    const { id: matchId } = params;                                 // ID trận đấu từ URL
    const submitButton = useRef(null);                              // Ref tới nút Submit (để tự click)
    const webcamRef = useRef(null);                                 // Ref tới Webcam (dùng để chống gian lận)
    const [count, setCount] = useState(0);                         // Đếm số lần phát hiện gian lận
    const [idInterval, setIdInterval] = useState();                // ID của interval chụp ảnh webcam

    // Callback khi Monaco Editor đã mount xong
    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;
    }

    // Lắng nghe các Socket event của trận đấu (match_ended, finish_match, competitor_submission)
    useEffect(() => {
        if (socket) {
            // Khi hết thời gian → tự động nộp bài nếu chưa nộp
            const handleMatchEnded = (data) => {
                setIsLoading(true);
                if (!hasSubmission) {
                    submitButton.current && submitButton.current.click(); // Tự click nút Submit
                    setHasSubmission(true);
                }
            };

            // Khi server xác nhận match kết thúc → chuyển sang trang kết quả
            const handleFinishMatch = (data) => {
                router.push(`/matchResult/${matchId}`);
                console.log('finish');
            };

            // Khi đối thủ nộp bài → hiển thị thông báo
            const handleCompetitorSubmission = (data) => {
                toastInfo('The competitor was submission');
            };

            // Đăng ký các sự kiện
            socket.on('match_ended', handleMatchEnded);
            socket.on('finish_match', handleFinishMatch);
            socket.on('competitor_submission', handleCompetitorSubmission);

            // Cleanup: hủy khi component unmount hoặc socket thay đổi
            return () => {
                socket.off('match_ended', handleMatchEnded);
                socket.off('finish_match', handleFinishMatch);
                socket.off('competitor_submission', handleCompetitorSubmission);
            };
        }
    }, [socket, submitButton.current]);

    // Lấy danh sách ngôn ngữ từ Judge0 API khi component mount
    useEffect(() => {
        (async () => {
            const response = await axios.get('https://ce.judge0.com/languages');
            if (response.status === 200) {
                let data = response.data || [];
                data = data.reverse();
                const dataDic = {};
                // Loại bỏ ngôn ngữ trùng tên
                data.forEach((item) => {
                    const name = item.name.split(' ')[0];
                    if (!dataDic.hasOwnProperty(name)) {
                        dataDic[name] = item.id;
                    }
                });
                data = [];
                for (const item in dataDic) {
                    data.push({ id: dataDic[item], name: item });
                }
                data = data.reverse();
                setLanguges(data);
                setIdlanguage({ id: data[4].id, name: data[4].name });
            }
        })();
    }, []);

    // Hàm chụp ảnh webcam và gửi lên server AI để phát hiện gian lận (nhìn ra ngoài màn hình)
    const captureAndSend = async () => {
        if (!webcamRef.current || !webcamRef.current?.getScreenshot) return;
        const imageSrcs = webcamRef.current.getScreenshot();
        if (imageSrcs) {
            try {
                // Chuyển base64 ảnh thành file và gửi lên Flask server AI
                const blob = await fetch(imageSrcs).then((res) => res.blob());
                const file = new File([blob], 'webcam-image.jpg', { type: 'image/jpeg' });
                const formData = new FormData();
                formData.append('image', file);
                const data = await axios.post('http://127.0.0.1:5000/detect', formData, {});
                // Logic đếm gian lận đang được comment (có thể bật lại):
                // Nếu trạng thái 'Closed' (nhìn chỗ khác) → tăng count
                // Nếu 'Open' (nhìn vào màn hình) → giảm count
            } catch (error) {
                console.error('Error sending image:', error);
            }
        }
    };

    // Hàm chạy thử code với test case công khai
    const handleRunCode = async () => {
        try {
            setIsLoading(true);
            // Lấy problemId của trận từ server
            const problemId = await request.post('/match/get-problemId', { matchId: matchId });
            const response = await request.post('/submission/run', {
                sourceCode: editorRef.current.getValue(),
                languageId: idLanguage.id,
                problemId: problemId.data?.data,
            });
            if (response.status === 200) {
                setTestResult(response.data);
            }
        } catch (error) {
            console.log(error);
        } finally {
            setIsLoading(false);
        }
    };

    // Hàm nộp bài trong trận Online Battle: emit Socket event 'submit_match'
    const handleSubmit = async () => {
        try {
            setIsLoading(true);
            setHasSubmission(true); // Đánh dấu đã nộp để disable nút Submit
            socket.emit('submit_match', {
                languageId: idLanguage.id,
                sourceCode: editorRef.current.getValue(),
                matchId: matchId,
            });
            toastSuccess('Submission is successfully');
        } catch (error) {
            console.log(error);
        } finally {
            setIsLoading(false);
        }
    };

    // Chụp ảnh webcam mỗi 3 giây để phát hiện gian lận
    useEffect(() => {
        let id = setInterval(() => {
            captureAndSend();
        }, 3000);
        setIdInterval(id);
        return () => {
            clearInterval(id); // Dừng khi component unmount
        };
    }, []);

    // Khi số lần gian lận vượt ngưỡng → tự động nộp bài trống (phạt)
    useEffect(() => {
        if (count > countAccept) {
            toastInfo('We found you cheating, your assignment will be submited with black page!');
            (async () => {
                try {
                    if (hasSubmission) return;
                    setIsLoading(true);
                    setHasSubmission(true);
                    // Nộp source code trống "// cheating" để phạt
                    socket.emit('submit_match', {
                        languageId: idLanguage.id,
                        sourceCode: '// cheating',
                        matchId: matchId,
                    });
                    toastSuccess('Submission is successfully');
                } catch (error) {
                    console.log(error);
                } finally {
                    setIsLoading(false);
                }
            })();
            clearInterval(idInterval); // Dừng chụp ảnh sau khi phát hiện gian lận
        }
    }, [count]);

    // Phát hiện chuyển tab / đóng cửa sổ → nộp bài trống (coi là gian lận)
    useEffect(() => {
        const handleBeforeUnload = (event) => {
            event.preventDefault();
            router.push('/');
        };

        // Khi người dùng chuyển sang tab khác
        const handleVisibilityChange = async () => {
            if (document.visibilityState === 'hidden') {
                try {
                    socket.emit('submit_match', {
                        languageId: 72,
                        sourceCode: '//cheating',
                        matchId: matchId,
                    });
                    setHasSubmission(true);
                } catch (error) {
                    console.error('Error submitting code:', error);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    // Khi chọn ngôn ngữ mới: dùng AI tạo skeleton code (khai báo hàm + nhập liệu)
    useEffect(() => {
        if (!idLanguage?.id) return;
        (async () => {
            // Lấy problemId của trận
            const problemId = await request.post('/match/get-problemId', { matchId: matchId });
            const response = await request.get(`/problems/${problemId.data?.data}`);
            const data = response.data.data;
            const text = `
            Yêu cầu:
- Chỉ viết phần khai báo thư viện, khai báo hàm (chỉ phần signature, tên hàm tùy ý), và hàm main chỉ chứa phần nhập dữ liệu theo đúng thứ tự input đã cho.
- Không bao gồm bất kỳ lời giải thích, comment, hay phần thân của hàm.
- Chỉ trả về code thuần dạng text, không có blockcode, không có đánh dấu ngôn ngữ, không có markdown.

Đề bài: ${data.description}

- Ngôn ngữ: ${idLanguage.name}

Chỉ trả về code thuần dạng text, không có blockcode, không có đánh dấu ngôn ngữ, không có markdown.
            `;
            const source = await request.post('/user/chatbot', { text: text });
            // Điền skeleton code vào editor
            editorRef.current.setValue(source.data.data.response.candidates[0].content.parts[0].text);
        })();
    }, [idLanguage.id]);

    return (
        <div className="min-h-[88vh] relative bg-gray-100">
            {/* Webcam ẩn dưới nền, dùng để chụp ảnh phát hiện gian lận */}
            <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" className="absolute -z-10" />

            <PanelGroup className="!h-[88vh]" direction="horizontal">
                {/* Panel trái: đề bài + chat */}
                <Panel>
                    <PanelGroup>
                        {/* Đề bài với countdown timer */}
                        <Panel defaultSize={fullCodeEditor ? 0 : 50}>
                            <div className="bg-white h-full rounded-lg overflow-hidden relative min-h-full">
                                <DetailProblem
                                    router={router}
                                    endTime={endTime}
                                    languages={languages}
                                    matchId={matchId}
                                />
                            </div>
                        </Panel>
                        <PanelResizeHandle className="w-full h-3 bg-transparent cursor-ew-resize" />
                        {/* Chat realtime giữa 2 người chơi */}
                        <Panel className="min-h-[47px]">
                            <ChatMatch matchId={matchId} />
                        </Panel>
                    </PanelGroup>
                </Panel>

                <PanelResizeHandle className="w-3 bg-transparent cursor-ew-resize" />

                {/* Panel phải: code editor + kết quả */}
                <Panel defaultSize={fullCodeEditor ? 100 : 50}>
                    <PanelGroup>
                        <Panel defaultSize={95}>
                            <div className="bg-white rounded-lg overflow-hidden relative h-full">
                                {/* Toolbar */}
                                <div className="flex bg-gray-100 items-center justify-between h-[30px] space-x-3 px-3 py-2 ">
                                    <div className="flex items-center space-x-4">
                                        <div className="flex items-center space-x-1">
                                            <FaCode className="text-green-500 text-xl " />
                                            <span>Code</span>
                                        </div>
                                        {/* Nút Run (disabled sau khi nộp) */}
                                        <button
                                            disabled={hasSubmission}
                                            onClick={handleRunCode}
                                            className="flex items-center space-x-1 hover:opacity-60 hover:bg-gray-200 px-2"
                                        >
                                            <FaPlay className="text-sm" />
                                            <span className="text-base">Run</span>
                                        </button>
                                        {/* Nút Submit (disabled sau khi nộp) */}
                                        <button
                                            ref={submitButton}
                                            disabled={hasSubmission}
                                            onClick={handleSubmit}
                                            className="flex items-center text-green-500 space-x-1 hover:opacity-60 hover:bg-gray-200 px-2"
                                        >
                                            <MdOutlineCloudUpload className="text-xl" />
                                            <span>Submit</span>
                                        </button>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <button onClick={() => setFullCodeEditor(!fullCodeEditor)}>
                                            <RiFullscreenLine className="text-xl" />
                                        </button>
                                        <button>
                                            <IoIosArrowUp className="text-xl" />
                                        </button>
                                    </div>
                                </div>

                                {/* Dropdown chọn ngôn ngữ */}
                                <div>
                                    <Popover
                                        open={open}
                                        onOpenChange={() => setOpen(!open)}
                                        placement="bottomLeft"
                                        content={
                                            <div className="max-h-[300px] overflow-y-scroll space-y-1">
                                                {languages.map((item) => (
                                                    <button
                                                        onClick={() => {
                                                            setIdlanguage({ id: item.id, name: item.name });
                                                            setOpen(!open);
                                                        }}
                                                        className="block hover:opacity-60"
                                                    >
                                                        {item.name}
                                                    </button>
                                                ))}
                                            </div>
                                        }
                                        title="Title"
                                        trigger="click"
                                    >
                                        <Button className="!border-none hover:!text-black" iconPosition="end" icon={<IoIosArrowDown />}>
                                            {idLanguage.name}
                                        </Button>
                                    </Popover>
                                </div>

                                {/* Monaco Code Editor */}
                                <Editor
                                    className="h-full"
                                    defaultLanguage={(idLanguage?.name || '').toUpperCase()}
                                    defaultValue="// Type your code here..."
                                    theme="dark"
                                    onMount={handleEditorDidMount}
                                    onChange={(value) => setSourceCode(value)}
                                    options={{
                                        lineNumbers: 'on',
                                        minimap: { enabled: true },
                                    }}
                                />
                            </div>
                        </Panel>
                        <PanelResizeHandle className="w-full h-3 bg-transparent cursor-ew-resize" />

                        {/* Kết quả chạy thử */}
                        <Panel className="min-h-[47px]">
                            <div className="bg-white h-full rounded-lg overflow-y-scroll">
                                <div className="bg-gray-200 p-3">
                                    {isLoading ? <Spin /> : (
                                        <button className="flex items-center">
                                            <LuTerminal className="text-xl text-green-500" />
                                            <span className="text-sm">Test Result</span>
                                        </button>
                                    )}
                                </div>
                                {testResult && testResult.status === 'success' && (
                                    <div className="p-4">
                                        <h2 className="text-green-600 text-3xl">Success</h2>
                                        <h3 className="mt-2 text-yellow-600">Memory: {testResult.data.memory}(KB)</h3>
                                        <h3 className="text-purple-600">Time: {testResult.data.time}(ms)</h3>
                                        <h3 className="text-sky-600">point: {testResult.data.score}</h3>
                                    </div>
                                )}
                                {testResult && testResult.status === 'warning' && (
                                    <div className="p-4">
                                        <h2 className="text-red-600 text-3xl">Error</h2>
                                        <p className="mt-2 text-orange-600">{testResult.message}</p>
                                        <div className="mt-2">
                                            <h3 className="text-green-600">Input: <span>{testResult?.data?.testcase?.input}</span></h3>
                                            <h3 className="text-purple-600">Expected output: <span>{testResult?.data?.testcase?.expectedOutput}</span></h3>
                                            <h3 className="text-sky-600">Actual output: <span>{testResult?.data?.result?.stdout}</span></h3>
                                        </div>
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
