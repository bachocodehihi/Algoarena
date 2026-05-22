/**
 * Danh sách mã trạng thái (status ID) trả về từ Judge0 API
 * Dùng để so sánh kết quả sau khi chấm bài
 * 
 * ID 3 (Accepted) = Code đúng và chạy trong thời gian cho phép
 * Các ID khác = Code sai / lỗi
 * 
 * Tài liệu: https://ce.judge0.com/#statuses-and-languages-status-get
 */
export enum Judge0Status {
    InQueue = 1,                // Đang trong hàng chờ xử lý
    Processing = 2,             // Đang xử lý
    Accepted = 3,               // ✅ Chấp nhận (đúng và đủ nhanh)
    WrongAnswer = 4,            // ❌ Kết quả sai
    TimeLimitExceeded = 5,      // ⏱ Vượt quá thời gian giới hạn (TLE)
    CompilationError = 6,       // 🔧 Lỗi biên dịch
    RuntimeError_SIGSEGV = 7,   // 💥 Lỗi runtime: Segmentation Fault
    RuntimeError_SIGXFSZ = 8,   // 💥 Lỗi runtime: File quá lớn
    RuntimeError_SIGFPE = 9,    // 💥 Lỗi runtime: Chia cho 0
    RuntimeError_SIGABRT = 10,  // 💥 Lỗi runtime: Abort
    RuntimeError_NZEC = 11,     // 💥 Lỗi runtime: Non-zero Exit Code
    RuntimeError_Other = 12,    // 💥 Lỗi runtime khác
    InternalError = 13,         // ⚠️ Lỗi nội bộ Judge0
    ExecFormatError = 14        // ⚠️ Lỗi định dạng thực thi
  }
  