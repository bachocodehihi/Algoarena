"use client"
import React, { useState } from 'react';
import axios from "axios";
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

/**
 * ChangePasswordPage - Trang đổi mật khẩu cho người dùng đang đăng nhập.
 * Yêu cầu người dùng nhập mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới.
 */
const ChangePasswordPage = () => {
  // Trạng thái lưu trữ dữ liệu biểu mẫu đổi mật khẩu
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  
  // Trạng thái quản lý lỗi của các trường nhập liệu cụ thể
  const [errors, setErrors] = useState({});
  // Trạng thái hiển thị loading khi đang gọi API
  const [loading, setLoading] = useState(false);
  // Trạng thái xác nhận đổi mật khẩu thành công
  const [success, setSuccess] = useState(false);
  // Thông báo lỗi chung nhận về từ server hoặc hệ thống
  const [error, setError] = useState('');

  /**
   * validateForm - Kiểm tra tính hợp lệ của dữ liệu nhập liệu ở Client-side
   * @returns {boolean} True nếu hợp lệ, False nếu có lỗi
   */
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }
    
    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * handleChange - Xử lý sự kiện khi thay đổi giá trị trong các input
   */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  /**
   * handleSubmit - Xử lý gửi biểu mẫu đổi mật khẩu lên máy chủ
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
  
    // Kiểm tra dữ liệu trước khi gửi
    if (!validateForm()) {
      return;
    }
  
    setLoading(true);
    setError('');
    setSuccess(false);
  
    try {
      // Gọi hàm đổi mật khẩu kết nối với API
      const response = await changePassword(formData);
  
      setSuccess(true);
      // Reset form sau khi đổi mật khẩu thành công
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Failed to change password. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * changePassword - Hàm gọi API thay đổi mật khẩu
   * Gửi kèm cookies để xác thực phiên (withCredentials: true)
   */
  const changePassword = async (data) => {
    const res = await axios.post(
      "http://localhost:8080/api/v1/user/changePassword",
      {
        oldPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword
      },
      {
        withCredentials: true, // Đảm bảo cookie session được gửi kèm để xác thực danh tính
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    return res.data;
  };


  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto bg-white rounded-lg shadow-md p-8">
        {/* Back Button added here */}
        <Link 
          href="/account" 
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-4"
        >
          <ArrowLeft size={16} className="mr-1" />
          Back to Account
        </Link>
        
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Change Password</h1>
          <p className="mt-2 text-sm text-gray-600">
            Please enter your current password and a new password
          </p>
        </div>
        
        {success && (
          <div className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
            Password changed successfully!
          </div>
        )}
        
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}
        
        <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
              Current Password
            </label>
            <div className="mt-1">
              <input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                value={formData.currentPassword}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${
                  errors.currentPassword ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.currentPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.currentPassword}</p>
              )}
            </div>
          </div>
          
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
              New Password
            </label>
            <div className="mt-1">
              <input
                id="newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                value={formData.newPassword}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${
                  errors.newPassword ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.newPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.newPassword}</p>
              )}
            </div>
          </div>
          
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
              Confirm New Password
            </label>
            <div className="mt-1">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${
                  errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
              )}
            </div>
          </div>
          
          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
            >
              {loading ? 'Changing Password...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordPage;