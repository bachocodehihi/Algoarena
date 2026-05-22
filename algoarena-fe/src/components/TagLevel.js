import { Tag } from 'antd';

/**
 * Component hiển thị nhãn độ khó của bài tập (Easy, Medium, Hard).
 * Hiện tại đang hiển thị mặc định là "Medium" với màu "Gold".
 * 
 * @param point - Điểm số/Độ khó của bài tập (dùng để xác định level trong tương lai)
 */
function TagLevel({ point }) {
    // Xử lý xác định nhãn và màu sắc tương ứng với độ khó
    const title = 'medium';
    const status = 'gold';
    return <Tag className='rounded-lg' color={status}>{title}</Tag>;
}

export default TagLevel;
