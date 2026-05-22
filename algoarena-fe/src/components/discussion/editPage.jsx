'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Editor from './editor';
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';

/**
 * Component EditPage - Hộp thoại chỉnh sửa nội dung bài thảo luận (Discussion).
 * Thực hiện gọi API lấy nội dung chi tiết bài đăng cũ, cho phép người dùng thay đổi tiêu đề
 * và nội dung (thông qua bộ soạn thảo Rich Text Editor), sau đó gọi API PUT để lưu lại.
 * 
 * @param {string} discussionId - ID của bài thảo luận cần chỉnh sửa.
 * @param {function} onClose - Hàm callback đóng hộp thoại khi nhấn nút Cancel hoặc dấu X.
 */
export default function EditPage({ discussionId, onClose }) {
  // State lưu trữ dữ liệu tiêu đề và nội dung bài thảo luận
  const [postData, setPostData] = useState({
    title: '',
    content: ''
  });
  
  // State quản lý trạng thái tải dữ liệu bài đăng ban đầu
  const [isLoading, setIsLoading] = useState(true);
  
  // State quản lý trạng thái gửi yêu cầu cập nhật lên Server
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State lưu thông tin thông báo lỗi
  const [error, setError] = useState(null);
  const router = useRouter();

  // Effect tải dữ liệu chi tiết của bài thảo luận từ server khi component mount hoặc ID thay đổi
  useEffect(() => {
    const fetchDiscussion = async () => {
      try {
        setIsLoading(true);
        // Gọi API lấy thông tin chi tiết bài thảo luận kèm theo cookie chứng thực (withCredentials)
        const response = await axios.get(`http://localhost:8080/api/v1/discussion/comments/${discussionId}`, {
          withCredentials: true
        });

        if (response.data.status === 'success') {
          // Lấy dữ liệu bài thảo luận từ phản hồi API và cập nhật vào state postData
          const discussionData = response.data.data.discussion;
          setPostData({
            title: discussionData.title || '',
            content: discussionData.content || ''
          });
        }
      } catch (err) {
        console.error('Error fetching discussion:', err);
        setError('Failed to load discussion. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    if (discussionId) {
      fetchDiscussion();
    }
  }, [discussionId]);

  // Xử lý sự kiện khi thay đổi tiêu đề bài đăng
  const handleTitleChange = (e) => {
    setPostData(prev => ({
      ...prev,
      title: e.target.value
    }));
  };

  // Xử lý sự kiện khi thay đổi nội dung soạn thảo từ component Editor (nhận chuỗi HTML)
  const handleContentChange = (html) => {
    setPostData(prev => ({
      ...prev,
      content: html
    }));
  };

  // Gửi dữ liệu cập nhật lên Server khi submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    // Validate dữ liệu tiêu đề không được để trống
    if (!postData.title.trim()) {
      setError('Title is required');
      setIsSubmitting(false);
      return;
    }

    // Validate dữ liệu nội dung bài viết không được để trống
    if (!postData.content.trim()) {
      setError('Content is required');
      setIsSubmitting(false);
      return;
    }

    try {
      // Khởi tạo client axios với cấu hình base URL và credentials để đính kèm cookie session
      const apiClient = axios.create({
        baseURL: 'http://localhost:8080/api/v1',
        headers: {
          'Content-Type': 'application/json',
        },
        withCredentials: true
      });
      
      // Gọi API PUT cập nhật bài viết thảo luận
      const response = await apiClient.put(`/discussion/${discussionId}`, postData);

      console.log('Discussion updated successfully:', response.data);
      toast.success('Discussion updated successfully');
            
      // Đóng modal sau khi cập nhật thành công thông qua callback onClose
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error updating discussion:', error);

      // Hiển thị thông điệp lỗi trả về từ Backend nếu có
      if (error.response && error.response.data && error.response.data.message) {
        setError(error.response.data.message);
      } else {
        setError('An error occurred while updating the discussion. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Màn hình loading phủ mờ khi đang tải thông tin bài đăng
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-white/10 backdrop-blur-md flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 p-6 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading discussion...</p>
        </div>
      </div>
    );
  }

  return (
    // Overlay nền mờ bao phủ toàn màn hình
    <div className="fixed inset-0 bg-white/10 backdrop-blur-md flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-4xl mx-4 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Phần Header của Modal */}
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 flex-shrink-0">
          <h3 className="text-lg font-semibold text-gray-800">Edit Discussion</h3>
          <button 
            type="button"
            className="text-gray-500 hover:text-gray-700 text-xl focus:outline-none"
            onClick={onClose}
          >
            ❌
          </button>
        </div>
        
        {/* Form chỉnh sửa bài viết */}
        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto flex-grow">
          {/* Vùng hiển thị thông báo lỗi nếu có */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-md">
              {error}
            </div>
          )}

          {/* Trường nhập Tiêu đề */}
          <div className="mb-4">
            <label htmlFor="post-title" className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              className="w-full border border-gray-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter discussion title"
              value={postData.title}
              onChange={handleTitleChange}
              required
            />
          </div>
          
          {/* Vùng Rich Text Editor soạn thảo Nội dung */}
          <div className="w-full">
            <label htmlFor="post-content" className="block text-sm font-medium text-gray-700 mb-1">
              Content
            </label>
            <div className="editor-container overflow-y-auto h-[300px] border border-gray-200 rounded-lg">
              <Editor 
                value={postData.content}
                onChange={handleContentChange}
              />
            </div>
          </div>
          
          {/* Các nút bấm hành động */}
          <div className="flex justify-end space-x-2 mt-3">
            <button
              type="button"
              className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition"
              onClick={onClose}
            >
              Cancel
            </button>
            
            <button
              type="submit"
              className={`px-4 py-2 rounded-md bg-blue-500 text-white font-medium hover:bg-blue-600 transition ${
                isSubmitting || !postData.title.trim() || !postData.content.trim()
                  ? 'opacity-70 cursor-not-allowed' 
                  : ''
              }`}
              disabled={isSubmitting || !postData.title.trim() || !postData.content.trim()}
            >
              {isSubmitting ? 'Updating...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}