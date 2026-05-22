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
import { use, useEffect, useRef, useState } from 'react';
import { Button, Popover, Spin } from 'antd';
import axios from 'axios';
import DetailProblem from '@/components/DetailProblem';
import request from '@/utils/server';
import { toastInfo, toastSuccess } from '@/utils/toasty';

function Submit({ params }) {
    const [fullCodeEditor, setFullCodeEditor] = useState(false);  // Toggle chế độ toàn màn hình editor
    const [languages, setLanguges] = useState([]);                 // Danh sách ngôn ngữ lập trình từ Judge0
    const [idLanguage, setIdlanguage] = useState({});              // Ngôn ngữ đang được chọn { id, name }
    const [open, setOpen] = useState(false);                       // Trạng thái mở/đóng dropdown ngôn ngữ
    const [sourseCode, setSourceCode] = useState('');              // Source code người dùng nhập
    const [isLoading, setIsLoading] = useState(false);            // Đang chờ kết quả chấm bài
    const editorRef = useRef(null);                                // Ref để truy cập Monaco Editor instance
    const [testResult, setTestResult] = useState(null);           // Kết quả chấm bài / chạy thử
    const [problem, setProblem] = useState();                      // Thông tin bài tập hiện tại

    const { id: problemId } = use(params); // Lấy problemId từ URL (dynamic route)

    // Hàm callback khi Monaco Editor đã mount xong → lưu editor instance vào ref
    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;
    }

    // Khi component mount: lấy danh sách ngôn ngữ từ Judge0 API
    useEffect(() => {
        (async () => {
            const response = await axios.get('https://ce.judge0.com/languages');
            if (response.status === 200) {
                let data = response.data || [];
                data = data.reverse();
                // Tạo dictionary để loại bỏ ngôn ngữ trùng tên (chỉ giữ ID nhỏ nhất)
                const dataDic = {};
                data.forEach((item) => {
                    const name = item.name.split(' ')[0]; // Lấy tên chính (bỏ phiên bản)
                    if (!dataDic.hasOwnProperty(name)) {
                        dataDic[name] = item.id;
                    }
                });
                data = [];
                for (const item in dataDic) {
                    data.push({
                        id: dataDic[item],
                        name: item,
                    });
                }
                data = data.reverse();

                setLanguges(data);
                // Mặc định chọn ngôn ngữ thứ 5 trong danh sách
                setIdlanguage({
                    id: data[4].id,
                    name: data[4].name,
                });
            }
        })();
    }, []);

    // Hàm xử lý nộp bài (Submit)
    const handleSubmit = async () => {
        try {
            if (!editorRef.current.getValue()) {
                toastInfo('Fill your code, please');
            }
            setIsLoading(true);
            // Gọi API nộp bài với source code, ngôn ngữ và ID bài tập
            const response = await request.post('/submission', {
                sourceCode: editorRef.current.getValue(),
                languageId: idLanguage.id,
                problemId: problemId,
            });
            if (response.status === 200) {
                toastSuccess('Submit successfully');
                setTestResult(response.data);

                // Nếu nộp đúng (AC): gọi AI gợi ý cách tối ưu code
                if (response.data.status === 'success') {
                    const text = `cải thiện đoạn code này lại sao cho tối ưu hơn:
                   - code: ${editorRef.current.getValue()}
                   - Đề bài: ${problem.description}
                   - Chỉ trả về code thuần dạng text, không có blockcode, không có đánh dấu ngôn ngữ, không có markdown.
                   - có comment giải thích
                   `;
                    const source = await request.post('/user/chatbot', { text: text });
                    console.log(source);
                    // Gắn gợi ý tối ưu của AI vào cuối editor
                    editorRef.current.setValue(
                        editorRef.current.getValue() +
                            '\n' +
                            source.data.data.response.candidates[0].content.parts[0].text,
                    );
                } else {
                    // Nếu sai (WA/TLE): gọi AI gợi ý cách làm bài
                    const text = `Gợi ý cách làm cho bài này:
                    
                    - Đề bài: ${problem.description}
                    
                    - có comment để để bỏ vào editor không lỗi(ngôn ngữ comment: ${idLanguage.name})
                    `;
                    const source = await request.post('/user/chatbot', { text: text });
                    console.log(source);
                    // Gắn gợi ý của AI vào cuối editor
                    editorRef.current.setValue(
                        editorRef.current.getValue() +
                            '\n' +
                            source.data.data.response.candidates[0].content.parts[0].text,
                    );
                }
            }
        } catch (error) {
            console.log(error);
        } finally {
            setIsLoading(false);
        }
    };

    // Hàm chạy thử code (Run) với test case công khai của bài
    const handleRunCode = async () => {
        try {
            if (!editorRef.current.getValue()) {
                toastInfo('Fill your code, please');
            }
            setIsLoading(true);
            const response = await request.post('/submission/run', {
                sourceCode: editorRef.current.getValue(),
                languageId: idLanguage.id,
                problemId: problemId,
            });
            if (response.status === 200) {
                setTestResult(response.data); // Hiển thị kết quả chạy thử
            }
        } catch (error) {
            console.log(error);
        } finally {
            setIsLoading(false);
        }
    };

    // Khi người dùng chọn ngôn ngữ mới: lấy đề bài và dùng AI tạo code template
    useEffect(() => {
        if (!idLanguage?.id) return;
        (async () => {
            const response = await request.get(`/problems/${problemId}`);
            const data = response.data.data;
            setProblem(response.data.data);

            // Prompt gửi cho AI: yêu cầu tạo skeleton code (chỉ khai báo hàm + nhập input)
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
            // Điền code template do AI tạo vào editor
            editorRef.current.setValue(source.data.data.response.candidates[0].content.parts[0].text);
        })();
    }, [idLanguage.id]); // Chạy lại mỗi khi ngôn ngữ được thay đổi

    return (
        <div className="min-h-[88vh] relative bg-gray-100">
            {/* Layout chia đôi: trái = đề bài, phải = code editor */}
            <PanelGroup className="!h-[88vh]" direction="horizontal">
                {/* Panel trái: hiển thị đề bài */}
                <Panel defaultSize={fullCodeEditor ? 0 : 50}>
                    <div className="bg-white h-full rounded-lg overflow-hidden relative min-h-full">
                        <DetailProblem languages={languages} problemId={problemId} />
                    </div>
                </Panel>
                <PanelResizeHandle className="w-3 bg-transparent cursor-ew-resize" />

                {/* Panel phải: code editor + kết quả */}
                <Panel defaultSize={fullCodeEditor ? 100 : 50}>
                    <PanelGroup>
                        {/* Code editor */}
                        <Panel defaultSize={95}>
                            <div className="bg-white rounded-lg overflow-hidden relative h-full">
                                {/* Toolbar: Code, Run, Submit, Fullscreen */}
                                <div className="flex bg-gray-100 items-center justify-between h-[30px] space-x-3 px-3 py-2 ">
                                    <div className="flex items-center space-x-4">
                                        <div className="flex items-center space-x-1">
                                            <FaCode className="text-green-500 text-xl " />
                                            <span>Code</span>
                                        </div>
                                        {/* Nút chạy thử code */}
                                        <button
                                            onClick={handleRunCode}
                                            className="flex items-center space-x-1 hover:opacity-60 hover:bg-gray-200 px-2"
                                        >
                                            <FaPlay className="text-sm" />
                                            <span className="text-base">Run</span>
                                        </button>
                                        {/* Nút nộp bài */}
                                        <button
                                            onClick={handleSubmit}
                                            className="flex items-center text-green-500 space-x-1 hover:opacity-60 hover:bg-gray-200 px-2"
                                        >
                                            <MdOutlineCloudUpload className="text-xl" />
                                            <span>Submit</span>
                                        </button>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        {/* Nút toggle toàn màn hình */}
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
                                    defaultValue={sourseCode}
                                    theme="dark"
                                    onMount={handleEditorDidMount}
                                    onChange={(value) => setSourceCode(value)}
                                    options={{
                                        lineNumbers: 'on',       // Hiển thị số dòng
                                        minimap: { enabled: true }, // Hiển thị bản đồ thu nhỏ
                                    }}
                                />
                            </div>
                        </Panel>
                        <PanelResizeHandle className="w-full h-3 bg-transparent cursor-ew-resize" />

                        {/* Panel kết quả chấm bài / chạy thử */}
                        <Panel className="min-h-[47px]">
                            <div className="bg-white h-full rounded-lg overflow-y-scroll">
                                <div className="bg-gray-200 p-3">
                                    {/* Hiển thị spinner khi đang chờ kết quả */}
                                    {isLoading ? (
                                        <Spin />
                                    ) : (
                                        <button className="flex items-center">
                                            <LuTerminal className="text-xl text-green-500" />
                                            <span className="text-sm">Test Result</span>
                                        </button>
                                    )}
                                </div>

                                {/* Kết quả đúng (Accepted) */}
                                {testResult && testResult.status === 'success' && (
                                    <div className="p-4">
                                        <h2 className="text-green-600 text-3xl">Success</h2>
                                        <h3 className="mt-2 text-yellow-600">Memory: {testResult.data.memory}(KB)</h3>
                                        <h3 className="text-purple-600">Time: {testResult.data.time}(ms)</h3>
                                        <h3 className="text-sky-600">point: {testResult.data.score}</h3>
                                    </div>
                                )}

                                {/* Kết quả sai (Wrong Answer / TLE...) */}
                                {testResult && testResult.status === 'warning' && (
                                    <div className="p-4">
                                        <h2 className="text-red-600 text-3xl">Error</h2>
                                        <p className="mt-2 text-orange-600">{testResult.message}</p>
                                        <div className="mt-2">
                                            <h3 className="text-green-600">
                                                Input: <span>{testResult?.data?.testcase?.input}</span>
                                            </h3>
                                            <h3 className="text-purple-600">
                                                Expected output: <span>{testResult?.data?.testcase?.expectedOutput}</span>
                                            </h3>
                                            <h3 className="text-sky-600">
                                                Actual output: <span>{testResult?.data?.result?.stdout}</span>
                                            </h3>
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
