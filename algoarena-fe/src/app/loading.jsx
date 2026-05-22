import { FloatButton } from 'antd';

/**
 * Loading Component - Được Next.js tự động gọi khi các trang đang trong trạng thái loading (chờ nạp dữ liệu/component).
 * Sử dụng FloatButton của Ant Design làm biểu tượng xoay tải (loading spinner) căn giữa toàn màn hình.
 */
export default function Loading() {
    return (
        <div className="w-screen h-screen flex justify-center items-center">
            <FloatButton />
        </div>
    );
}
