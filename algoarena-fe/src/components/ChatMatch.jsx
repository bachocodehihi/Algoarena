import Chat, { Bubble, useMessages } from '@chatui/core';
import '@chatui/core/dist/index.css';
import { useSocket } from './ContextProvider';
import { useEffect } from 'react';
import { toastInfo } from '@/utils/toasty';

/**
 * Component chat realtime giữa 2 người chơi trong Online Match
 * Sử dụng thư viện @chatui/core để render UI chat
 * 
 * @param matchId - ID của trận đấu (dùng làm Socket room ID)
 * 
 * Luồng:
 * - Người gửi: bấm Send → appendMsg (hiện ngay ở phải) → emit "send_message_match"
 * - Người nhận: socket emit "receive_message_match" → appendMsg (hiện ở trái)
 */
function ChatMatch({ matchId }) {
    const { messages, appendMsg } = useMessages([]); // Hook của chatui: quản lý danh sách tin nhắn
    const socket = useSocket();                       // Socket.IO instance từ ContextProvider

    /**
     * Xử lý khi người dùng gửi tin nhắn
     * - Thêm tin nhắn ngay vào UI (position: 'right' = tin nhắn của mình, hiển thị bên phải)
     * - Emit socket event để gửi cho đối thủ
     */
    function handleSend(type, val) {
        if (type === 'text' && val.trim()) {
            appendMsg({
                type: 'text',
                content: { text: val },
                position: 'right', // Tin nhắn của mình hiển thị bên phải
            });

            socket.emit('send_message_match', {
                matchId,
                message: val.trim(),
            });
        }
    }

    // Lắng nghe tin nhắn từ đối thủ
    useEffect(() => {
        const handleReceiveMessage = (data) => {
            // Tin nhắn của đối thủ: không có position → hiển thị bên trái (mặc định chatui)
            appendMsg({
                type: 'text',
                content: { text: data?.message || '' },
            });
        };

        if (socket) {
            socket.on('receive_message_match', handleReceiveMessage);
        }
        return () => {
            socket.off('receive_message_match', handleReceiveMessage); // Cleanup
        };
    }, [socket]);

    /**
     * Render nội dung của từng tin nhắn trong danh sách
     * Hiện tại chỉ hỗ trợ type 'text'
     */
    function renderMessageContent(msg) {
        const { type, content } = msg;
        switch (type) {
            case 'text':
                return <Bubble content={content.text} />;
            default:
                return null;
        }
    }

    return (
        <Chat
            placeholder="Entering your message"
            locale="Send"
            navbar={{ title: 'Chat' }}
            messages={messages}
            renderMessageContent={renderMessageContent}
            onSend={handleSend}
        />
    );
}

export default ChatMatch;
