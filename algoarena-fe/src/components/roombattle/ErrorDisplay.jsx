/**
 * Component hiển thị thông báo lỗi (Error Message Alert)
 * Thường dùng khi có lỗi trong việc tạo hoặc tham gia phòng đấu.
 * 
 * Props:
 * - error: Nội dung thông báo lỗi (string), nếu null/undefined thì không render gì.
 */
export default function ErrorDisplay({ error }) {
    if (!error) return null;
    
    return (
        <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-xl border border-red-200 text-red-800 flex items-start">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
        </div>
    );
}