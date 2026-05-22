import React, { useState } from 'react';
import { FaFilter, FaChevronDown, FaChevronUp, FaSearch } from 'react-icons/fa';

/**
 * Component hiển thị danh mục phân loại thuật toán (AlgorithmType)
 * Cho phép người dùng tìm kiếm danh mục, chọn nhiều danh mục cùng lúc (Multi-select)
 * để lọc danh sách các bài tập tương ứng.
 * 
 * Props:
 * - algorithmType: Danh sách tất cả các loại thuật toán có sẵn (nhận từ API backend)
 * - onFilterSelect: Hàm callback truyền mảng danh sách tên danh mục được chọn lên component cha
 */
const AlgorithmType = ({ algorithmType, onFilterSelect }) => {
    // Trạng thái thu gọn/mở rộng danh sách (mặc định thu gọn chỉ hiện tối đa 6 danh mục)
    const [expanded, setExpanded] = useState(false);
    // Lưu trữ từ khóa tìm kiếm danh mục
    const [searchQuery, setSearchQuery] = useState('');
    // Mảng lưu danh sách tên các danh mục thuật toán đang được lựa chọn để lọc
    const [selectedTypes, setSelectedTypes] = useState([]);

    // Lọc danh sách các thể loại dựa trên từ khóa tìm kiếm (không phân biệt hoa thường)
    const filteredTypes = algorithmType.filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

    // Xác định số lượng danh mục sẽ render ra giao diện (nếu mở rộng hiển thị hết, ngược lại chỉ hiện 6 danh mục đầu tiên)
    const displayTypes = expanded ? filteredTypes : filteredTypes.slice(0, 6);

    /**
     * Xử lý khi click vào một danh mục thuật toán.
     * - Nếu danh mục đã được chọn trước đó -> xóa khỏi danh sách selectedTypes (bỏ chọn)
     * - Nếu chưa được chọn -> thêm vào danh sách selectedTypes
     * - Gọi hàm onFilterSelect truyền danh sách mới cập nhật lên cha.
     */
    const handleTypeSelect = (typeName) => {
        const newSelectedTypes = selectedTypes.includes(typeName)
            ? selectedTypes.filter((type) => type !== typeName)
            : [...selectedTypes, typeName];

        setSelectedTypes(newSelectedTypes);
        onFilterSelect(newSelectedTypes); 
    };

    return (
        <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
            {/* Tiêu đề danh mục và Ô tìm kiếm */}
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Algorithm Categories</h2>
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search categories..."
                        className="pl-8 pr-4 py-2 border rounded-lg text-sm focus:ring-blue-500 focus:border-blue-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <FaSearch className="absolute left-3 top-3 text-gray-400" />
                </div>
            </div>

            {/* Danh sách các danh mục dưới dạng các viên thuốc (pill badge) */}
            <div className="flex flex-wrap gap-3 mb-4">
                {displayTypes.map((item) => (
                    <div
                        key={item.id || item.name} // Dùng item.name nếu item.id không tồn tại
                        className={`flex items-center px-3 py-2 rounded-full cursor-pointer transition-all ${
                            selectedTypes.includes(item.name)
                                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200'
                        }`}
                        onClick={() => handleTypeSelect(item.name)}
                    >
                        <span className="font-medium text-sm">{item.name}</span>
                        {/* Hiển thị số lượng bài tập thuộc thể loại này (nếu có) */}
                        {item.count && (
                            <span className="ml-2 text-xs px-2 py-1 rounded-full bg-white text-gray-600">
                                {item.count}
                            </span>
                        )}
                    </div>
                ))}
            </div>

            {/* Nút bấm thu gọn/mở rộng danh sách nếu số lượng danh mục tìm thấy lớn hơn 6 */}
            {filteredTypes.length > 6 && (
                <div
                    className="text-blue-600 flex items-center justify-center cursor-pointer hover:text-blue-800"
                    onClick={() => setExpanded(!expanded)}
                >
                    {expanded ? (
                        <>
                            <span>Show Less</span>
                            <FaChevronUp className="ml-1" />
                        </>
                    ) : (
                        <>
                            <span>Show More</span>
                            <FaChevronDown className="ml-1" />
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default AlgorithmType;
