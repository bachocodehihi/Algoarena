'use client';
import { useState } from 'react';

/**
 * Component PostComponent - Hiển thị thông tin tóm tắt của một bài thảo luận (Post Card) trên bảng tin.
 * Người dùng có thể click vào toàn bộ thẻ để xem chi tiết bài đăng hoặc click riêng nút Like để tương tác thích bài viết.
 * 
 * @param {object} post - Đối tượng dữ liệu bài đăng (chứa title, content, author, avatar, likes, commentsCount, isLiked...).
 * @param {object} currentUser - Đối tượng thông tin người dùng hiện tại đang đăng nhập.
 * @param {function} onToggleLike - Hàm callback xử lý tăng/giảm lượt thích khi click vào nút Like.
 * @param {function} onPostClick - Hàm callback chuyển hướng đến trang xem chi tiết bài thảo luận khi click vào thẻ.
 */
export default function PostComponent({ post, currentUser, onToggleLike, onPostClick }) {
    return (
        <div
            className="p-5 hover:bg-bluea-50 transition duration-200 cursor-pointer mb-4 border-b-[1px]"
            onClick={() => onPostClick(post._id)} // Sự kiện click vào thẻ để mở xem chi tiết
        >
            <div className="flex space-x-4">
                {/* Ảnh đại diện (Avatar) của tác giả bài viết */}
                <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-transparent overflow-hidden rounded-full p-1">
                        <img
                            src={post.avatar}
                            alt={post.author ? post.author.username : 'User'}
                            className="w-full h-full rounded-full object-cover"
                        />
                    </div>
                </div>

                {/* Phần nội dung chính của bài viết */}
                <div className="flex-grow">
                    {/* Header thông tin tác giả và thời gian tạo bài */}
                    <div className="mb-1">
                        <div className="font-medium text-gray-700">
                            {post.author ? post.author.username : 'Guest'}
                        </div>
                        <div className="text-xs text-gray-500 ">{new Date(post.createdAt).toLocaleDateString()}</div>
                    </div>

                    {/* Tiêu đề bài thảo luận */}
                    <h3 className="text-xl font-bold boder-b boder-gray-200 mb-2 text-gray-900 hover:text-blue-700 transition duration-200">
                        {post.title}
                    </h3>

                    {/* Đoạn văn xem trước nội dung bài đăng (hỗ trợ render mã HTML và giới hạn tối đa hiển thị 5 dòng) */}
                    <div
                        className="text-black-500 mb-5 line-clamp-5"
                        dangerouslySetInnerHTML={{ __html: post.content }}
                    />

                    {/* Các chỉ số tương tác: Likes, Comments */}
                    <div className="flex items-center space-x-6 text-gray-500">
                        {/* Nút thích bài viết (Like) */}
                        <div
                            className={`flex items-center space-x-1 hover:text-blue-700 transition duration-200 ${post.isLiked ? 'text-blue-600' : 'text-gray-500'}`}
                            onClick={(e) => {
                                // Ngăn chặn sự kiện nổi bọt (bubbling) lên thẻ div cha làm kích hoạt onClick của thẻ bài đăng
                                e.stopPropagation();
                                onToggleLike(post._id, e);
                            }}
                        >
                            {/* Icon Like (hình ngón tay cái) */}
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                fill={post.isLiked ? 'currentColor' : 'none'}
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
                                />
                            </svg>
                            <span>{post.likes}</span>
                        </div>

                        {/* Icon và số lượng bình luận */}
                        <div className="flex items-center space-x-1 hover:text-blue-700 transition duration-200">
                            {/* Icon Message Bubble */}
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                />
                            </svg>
                            <span>{post.commentsCount}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}