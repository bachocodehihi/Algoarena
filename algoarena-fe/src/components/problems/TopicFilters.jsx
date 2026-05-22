import React from 'react';

/**
 * Component Bộ Lọc Chủ Đề (TopicFilters)
 * Hiển thị các chủ đề lớn của bài tập dưới dạng các thẻ Badge kèm biểu tượng cảm xúc (emoji).
 * 
 * Props:
 * - topics: Mảng chứa danh sách các chủ đề (gồm name và icon dạng chuỗi đại diện)
 */
const TopicFilters = ({ topics }) => {
    return (
        <div className="flex flex-wrap gap-2 mb-6">
            {topics.map((topic, index) => (
                <div
                    key={topic.name}
                    className={`py-2 px-4 rounded-full cursor-pointer flex items-center transition-all ${
                        // Làm nổi bật phần tử đầu tiên (thường là "All Topics")
                        index === 0 ? 'bg-gray-800 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                    {/* Ánh xạ chuỗi định danh icon thành Emoji tương ứng */}
                    <span className="mr-2">
                        {topic.icon === 'list' && <span>📋</span>}
                        {topic.icon === 'network' && <span>🔄</span>}
                        {topic.icon === 'database' && <span>🗄️</span>}
                        {topic.icon === 'terminal' && <span>💻</span>}
                        {topic.icon === 'threads' && <span>🧵</span>}
                        {topic.icon === 'js' && <span>🟨</span>}
                    </span>
                    <span>{topic.name}</span>
                </div>
            ))}
        </div>
    );
};

export default TopicFilters;
