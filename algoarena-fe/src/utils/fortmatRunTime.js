/**
 * Chuyển đổi số giây thành định dạng MM:SS để hiển thị thời gian chờ tìm trận
 * 
 * @param second - Số giây (integer)
 * @returns Chuỗi định dạng "MM:SS" (vd: "02:05", "10:30")
 * 
 * Ví dụ:
 *   fortmantRunTime(65)  → "01:05"
 *   fortmantRunTime(600) → "10:00"
 *   fortmantRunTime(5)   → "00:05"
 */
function fortmantRunTime(second) {
    let minus = Math.floor(second / 60);  // Tính số phút
    let _second = second % 60;            // Tính số giây còn lại

    // Thêm số 0 ở đầu nếu nhỏ hơn 10 (vd: 5 → "05")
    if (minus < 10) {
        minus = `0${minus}`;
    }
    if (_second < 10) {
        _second = `0${_second}`;
    }
    return `${minus}:${_second}`;
}

export default fortmantRunTime;
