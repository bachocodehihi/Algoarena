import axios from 'axios';

/**
 * Axios instance được cấu hình sẵn cho toàn bộ frontend
 * Thay vì dùng axios.get('http://localhost:8080/api/v1/...') ở mỗi chỗ,
 * chỉ cần dùng request.get('/...') là đủ
 * 
 * Cấu hình:
 * - baseURL: URL gốc của backend API
 * - timeout: 50 giây (đủ cho các tác vụ nặng như chấm bài qua Judge0)
 * - withCredentials: true → gửi cookie (JWT token) kèm theo mọi request
 *   → Cần thiết để server xác thực người dùng
 * 
 * Sử dụng:
 *   import request from '@/utils/server';
 *   const res = await request.get('/problems');
 *   const res = await request.post('/submission', { ... });
 */
const request = axios.create({
    baseURL: 'http://localhost:8080/api/v1',
    timeout: 50000,
    withCredentials: true,
});

export default request;
