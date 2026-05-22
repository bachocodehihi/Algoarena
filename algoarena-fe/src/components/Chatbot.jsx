'use client';

import request from '@/utils/server';
import React, { useState } from 'react';
import Markdown from 'react-markdown';

/**
 * Component Chatbot tích hợp Gemini AI trợ giúp người dùng giải đáp thắc mắc về lập trình và thuật toán.
 * Hiển thị dưới dạng một nút chat tròn ở góc phải dưới màn hình. Khi click sẽ mở ra hộp thoại chat.
 */
export default function Chatbot() {
    // Lưu trữ danh sách tin nhắn chat (gồm tin của user và bot)
    const [messages, setMessages] = useState([{ sender: 'bot', text: 'Xin chào! Tôi có thể giúp gì cho bạn?' }]);
    // Nội dung ô input đang nhập
    const [input, setInput] = useState('');
    // Trạng thái đang gọi API chatbot (chờ bot trả lời)
    const [isLoading, setIsLoading] = useState(false);
    // Trạng thái đóng/mở cửa sổ chatbot
    const [isOpen, setIsOpen] = useState(false);

    /**
     * Gửi tin nhắn của người dùng lên Backend API chatbot.
     * Thêm tin nhắn của user vào state trước, sau đó gọi API và thêm câu trả lời của bot sau.
     */
    const sendMessage = async () => {
        if (!input.trim()) return;
        const userMessage = { sender: 'user', text: input };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Gửi text lên backend endpoint chatbot
            const res = await request.post('/user/chatbot', {
                text: input,
            });
            
            // Lấy câu trả lời định dạng markdown từ Gemini API phản hồi thông qua backend
            const botReplyText = res.data.data.response.candidates[0].content.parts[0].text;
            
            setMessages((prev) => [
                ...prev,
                {
                    sender: 'bot',
                    text: <Markdown>{botReplyText}</Markdown> || 'Xin lỗi, có lỗi xảy ra.',
                },
            ]);
        } catch (err) {
            setMessages((prev) => [...prev, { sender: 'bot', text: 'Đã xảy ra lỗi khi gọi API.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Cho phép gửi tin nhắn bằng phím Enter thay vì bắt buộc click nút Gửi
     */
    const handleKeyDown = (e) => {
        if (e.key === 'Enter') sendMessage();
    };

    return (
        <div className="fixed bottom-4 right-4 z-50">
            {isOpen ? (
                /* Hộp thoại Chatbot chi tiết */
                <div className="bg-white w-[500] h-[500] shadow-xl rounded-lg flex flex-col overflow-hidden border border-gray-300">
                    {/* Header cửa sổ chat */}
                    <div className="bg-blue-500 text-white p-3 font-bold flex justify-between items-center">
                        <span>💬 Chatbot</span>
                        <button onClick={() => setIsOpen(false)}>✖️</button>
                    </div>
                    {/* Danh sách các tin nhắn đã chat */}
                    <div className="flex-1 p-3 overflow-y-auto space-y-2 text-sm bg-gray-50">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`${
                                    msg.sender === 'user' ? 'text-right text-blue-700' : 'text-left text-gray-700'
                                }`}
                            >
                                <span
                                    className={`inline-block px-3 py-2 rounded-lg ${
                                        msg.sender === 'user' ? 'bg-blue-100' : 'bg-gray-200'
                                    }`}
                                >
                                    {msg.text}
                                </span>
                            </div>
                        ))}
                        {/* Hiển thị hiệu ứng loading khi chờ AI trả lời */}
                        {isLoading && <div className="text-left text-gray-400 italic">Đang suy nghĩ...</div>}
                    </div>
                    {/* Ô nhập nội dung và nút gửi */}
                    <div className="p-2 border-t flex">
                        <input
                            type="text"
                            className="flex-1 px-3 py-2 border rounded-l-md focus:outline-none"
                            placeholder="Nhập câu hỏi..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        <button
                            onClick={sendMessage}
                            className="bg-blue-500 text-white px-4 rounded-r-md hover:bg-blue-600"
                        >
                            Gửi
                        </button>
                    </div>
                </div>
            ) : (
                /* Nút Icon Chatbot tròn ở góc màn hình */
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-blue-500 text-white rounded-full p-4 shadow-lg hover:bg-blue-600"
                >
                    💬
                </button>
            )}
        </div>
    );
}
