import { toast } from 'react-toastify';

/**
 * Các hàm wrapper để hiển thị thông báo toast (popup nhỏ ở góc màn hình)
 * Sử dụng thư viện react-toastify
 * 
 * Sử dụng:
 *   toastSuccess('Nộp bài thành công!');   → popup xanh lá
 *   toastInfo('Điền code trước đã!');       → popup xanh dương
 *   toastError('Lỗi server!');              → popup đỏ
 */

/** Hiển thị thông báo thành công (màu xanh lá) */
export const toastSuccess = (message) => {
    toast.success(message);
};

/** Hiển thị thông báo thông tin / cảnh báo nhẹ (màu xanh dương) */
export const toastInfo = (message) => {
    toast.info(message);
};

/** Hiển thị thông báo lỗi (màu đỏ) */
export const toastError = (message) => {
    toast.error(message);
};
