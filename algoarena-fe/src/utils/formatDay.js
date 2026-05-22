/**
 * Chuyển đổi chuỗi ISO date thành định dạng DD/MM/YYYY
 * Dùng để hiển thị ngày giờ thân thiện trong UI (vd: ngày thi, ngày nộp bài)
 * 
 * @param isoString - Chuỗi ISO 8601 (vd: "2024-01-15T10:30:00.000Z")
 * @returns Chuỗi ngày định dạng "15/01/2024"
 * 
 * Ví dụ:
 *   formatDate("2024-01-15T00:00:00.000Z") → "15/01/2024"
 */
const formatDate = (isoString) => {
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');       // Ngày: 2 chữ số (vd: "05")
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Tháng: +1 vì getMonth() bắt đầu từ 0
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

export default formatDate;
