/**
 * Cắt ngắn nội dung HTML xuống maxLength ký tự (text content)
 * Giữ nguyên cấu trúc HTML (tag mở/đóng đúng), chỉ cắt text bên trong
 * Nếu bị cắt → thêm "..." ở cuối
 * 
 * Dùng khi hiển thị preview bài tập trong danh sách (không muốn hiện toàn bộ mô tả dài)
 * Chú ý: Chỉ dùng ở client-side (dùng document.createElement)
 * 
 * @param html      - Chuỗi HTML đầy đủ
 * @param maxLength - Số ký tự text tối đa được hiển thị
 * @returns         - Chuỗi HTML đã được cắt ngắn
 * 
 * Ví dụ:
 *   truncateHTML('<p>Hello <b>World</b></p>', 7) → '<p>Hello <b>W</b></p>...'
 */
export default function truncateHTML(html, maxLength) {
    // Dùng DOM để parse HTML (không dùng regex để tránh lỗi cấu trúc HTML)
    const div = document.createElement('div');
    div.innerHTML = html;
    let result = '';
    let length = 0; // Đếm số ký tự text đã xử lý

    /**
     * Duyệt đệ quy qua cây DOM
     * - Text node: lấy tối đa maxLength - length ký tự
     * - Element node: giữ nguyên tag, duyệt các node con
     */
    function traverse(node) {
        if (length >= maxLength) return; // Đã đủ ký tự → dừng

        if (node.nodeType === Node.TEXT_NODE) {
            // Node văn bản: cắt theo số ký tự còn lại
            const remaining = maxLength - length;
            const text = node.textContent.slice(0, remaining);
            result += text;
            length += text.length;
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            // Node thẻ HTML: thêm tag mở kèm attributes
            result += `<${node.nodeName.toLowerCase()}${[...node.attributes]
        .map(attr => ` ${attr.name}="${attr.value}"`)
        .join('')}>`;

            // Duyệt đệ quy các node con
            for (const child of node.childNodes) {
                traverse(child);
                if (length >= maxLength) break;
            }

            // Đóng tag
            result += `</${node.nodeName.toLowerCase()}>`;
        }
    }

    // Duyệt qua tất cả node con của div gốc
    for (const child of div.childNodes) {
        traverse(child);
        if (length >= maxLength) break;
    }

    // Thêm "..." nếu nội dung bị cắt
    return result + (length >= maxLength ? '...' : '');
}