"use client"
import Link from 'next/link';
import React, { useState, useEffect } from 'react';

/**
 * Component Form Đặt lại mật khẩu (Reset Password)
 * Trang này cho phép người dùng nhập mật khẩu mới sau khi nhấp vào liên kết reset từ email
 */
const ResetPasswordForm = () => {
  // Quản lý dữ liệu form: mật khẩu mới và xác nhận mật khẩu
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  
  // Quản lý lỗi validation cho các trường dữ liệu và form
  const [errors, setErrors] = useState({});
  // Trạng thái đang gửi yêu cầu lên server (để disable nút bấm, hiển thị loading)
  const [loading, setLoading] = useState(false);
  // Trạng thái đổi mật khẩu thành công
  const [success, setSuccess] = useState(false);
  // Trạng thái token reset password có hợp lệ hay không
  const [tokenValid, setTokenValid] = useState(true);
  // Trạng thái đang kiểm tra tính hợp lệ của token
  const [tokenChecking, setTokenChecking] = useState(true);

  /**
   * Lấy reset token từ URL path
   * Định dạng đường dẫn mong đợi: /account/password/[token]/reset
   */
  const getToken = () => {
    if (typeof window !== 'undefined') {
      const urlPath = window.location.pathname;
      const segments = urlPath.split('/');
      // Token nằm ở phần tử sát cuối cùng trước chữ 'reset'
      if (segments.length >= 2 && segments[segments.length - 1] === 'reset') {
        return segments[segments.length - 2] || '';
      }
      return '';
    }
    return '';
  }

  const token = getToken();

  // Kiểm tra tính hợp lệ của token khi component mount hoặc token thay đổi
  useEffect(() => {
    const validateToken = async () => {
      try {
        const response = await fetch(`http://localhost:8080/api/v1/user/validateResetToken/${token}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          setTokenValid(true);
        } else {
          setTokenValid(false);
        }
      } catch (error) {
        setTokenValid(false);
      } finally {
        setTokenChecking(false);
      }
    };

    if (token) {
      validateToken();
    } else {
      setTokenValid(false);
      setTokenChecking(false);
    }
  }, [token]);

  /**
   * Xử lý thay đổi dữ liệu trong các input field
   */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Nếu trước đó có lỗi của trường này, xóa lỗi đi khi user bắt đầu gõ lại
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  /**
   * Kiểm tra tính hợp lệ của dữ liệu trước khi gửi lên server
   */
  const validateForm = () => {
    const newErrors = {};
    
    // Regex kiểm tra mật khẩu: tối thiểu 6 ký tự, bao gồm cả chữ cái và chữ số
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;
    
    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (!passwordRegex.test(formData.newPassword)) {
      newErrors.newPassword = 'Password must be at least 6 characters and include both letters and numbers';
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Xử lý gửi form reset password
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      const response = await fetch(`http://localhost:8080/api/v1/user/resetPassword/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          newPassword: formData.newPassword,
          confirmPassword: formData.confirmPassword
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        setFormData({
          newPassword: '',
          confirmPassword: ''
        });
      } else {
        setErrors({ 
          form: data.message || 'Unable to reset password'
        });
      }
    } catch (error) {
      setErrors({ form: 'Connection error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  // 1. Trường hợp đang kiểm tra tính hợp lệ của Token
  if (tokenChecking) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="mt-8 text-center">
            {/* Vòng xoay Loading */}
            <svg className="animate-spin h-10 w-10 mx-auto text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-4 text-gray-600">Checking token...</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Trường hợp Token không hợp lệ hoặc đã hết hạn
  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Invalid or expired token</h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>Your password reset link is invalid or has expired.</p>
                  </div>
                  <div className="mt-4">
                    <Link
                      href="/account/password/forgot-password"
                      className="w-full inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      Request a new link
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Trường hợp Token hợp lệ, hiển thị Form nhập mật khẩu mới
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Reset Password
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Please enter your new password
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {success ? (
            // Hiển thị thông báo đổi mật khẩu thành công
            <div className="rounded-md bg-green-50 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-800">Success!</h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>Your password has been reset successfully.</p>
                  </div>
                  <div className="flex justify-center mt-4">
                    <button
                      type="button"
                      className="items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      onClick={() => window.location.href = "/account/signin"}
                    >
                      Go to login page
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Form đổi mật khẩu
            <form className="space-y-6" onSubmit={handleSubmit}>
              {errors.form && (
                <div className="rounded-md bg-red-50 p-4">
                  <div className="flex">
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">Error</h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>{errors.form}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Input mật khẩu mới */}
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
                    required
                    value={formData.newPassword}
                    onChange={handleChange}
                    className={`appearance-none block w-full px-3 py-2 border ${
                      errors.newPassword ? 'border-red-300' : 'border-gray-300'
                    } rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                  />
                  {errors.newPassword && (
                    <p className="mt-2 text-sm text-red-600">{errors.newPassword}</p>
                  )}
                </div>
              </div>

              {/* Input xác nhận mật khẩu mới */}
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
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className={`appearance-none block w-full px-3 py-2 border ${
                      errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                    } rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                  />
                  {errors.confirmPassword && (
                    <p className="mt-2 text-sm text-red-600">{errors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <div className="text-xs text-gray-500">
                <p>Password must be at least 6 characters and include both letters and numbers</p>
              </div>

              {/* Nút bấm gửi yêu cầu */}
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : 'Reset Password'}
                </button>
              </div>
            </form>
          )}

          {/* Các nút chuyển trang phụ */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div>
                <Link
                  href="/account/signin"
                  className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Back to login
                </Link>
              </div>
              <div>
                <Link
                  href="/account/password/forgot-password"
                  className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Forgot password
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordForm;