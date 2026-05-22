'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';

/**
 * Custom Hook / Component SearchComponent - Quản lý trạng thái và giao diện tìm kiếm các bài viết thảo luận (discussion).
 * Thực hiện tìm kiếm thông qua API với cơ chế tự động tìm kiếm sau khi ngừng nhập (debounce) hoặc khi người dùng click Tìm kiếm.
 */
const SearchComponent = () => {
  // State lưu trữ từ khóa tìm kiếm nhập vào input
  const [searchQuery, setSearchQuery] = useState('');
  
  // State biểu thị trạng thái đang gọi API tìm kiếm để hiển thị vòng xoay loading
  const [isSearching, setIsSearching] = useState(false);
  
  // State lưu trữ danh sách các bài viết thảo luận kết quả tìm thấy
  const [searchResults, setSearchResults] = useState([]);
  
  // State quản lý việc phân trang của kết quả tìm kiếm (trang hiện tại, giới hạn mỗi trang, tổng số bản ghi)
  const [searchPagination, setSearchPagination] = useState({
    page: 1,
    limit: 10,
    total: 0
  });

  // Effect Debounce: Khi người dùng đang nhập từ khóa, hệ thống sẽ đợi 500ms sau khi ngừng gõ mới thực hiện gửi yêu cầu tìm kiếm lên Server
  useEffect(() => {
    if (!searchQuery) return;
    
    const timer = setTimeout(() => {
      handleSearch();
    }, 500);
    
    // Hủy bỏ bộ hẹn giờ cũ nếu searchQuery thay đổi trước khi thời gian 500ms kết thúc
    return () => clearTimeout(timer);
  }, [searchQuery]);

  /**
   * Hàm xử lý tìm kiếm bài viết từ API Backend.
   * @param {Event} e - Sự kiện onSubmit form (nếu có)
   */
  const handleSearch = async (e) => {
    if (e) {
      e.preventDefault(); // Ngăn chặn hành động tải lại trang mặc định của form
    }
    
    if (!searchQuery.trim()) return; // Không tìm kiếm nếu từ khóa chỉ chứa toàn dấu cách
    
    setIsSearching(true);
    
    try {
      // Gửi yêu cầu GET API đến endpoint `/discussion` kèm query parameters tìm kiếm và phân trang
      const response = await axios.get('http://localhost:8080/api/v1/discussion', {
        params: {
          search: searchQuery,
          page: searchPagination.page,
          limit: searchPagination.limit
        }
      });
      
      if (response.data && response.data.status === "success" && response.data.data) {
        // Chuẩn hóa và làm giàu dữ liệu (bổ sung commentsCount, avatar mặc định, số likes) cho danh sách kết quả trả về
        const formattedResults = response.data.data.result.map(post => ({
          ...post,
          commentsCount: post.comments ? post.comments.length : 0,
          avatar: post.author && post.author.avtImage ? post.author.avtImage : "/user_1.png",
          likes: post.favourite ? post.favourite.length : 0
        }));
        
        setSearchResults(formattedResults);
        setSearchPagination({
          page: response.data.data.page,
          limit: response.data.data.limit,
          total: response.data.data.total
        });
      }
    } catch (error) {
      console.error('Error performing search:', error);
    } finally {
      setIsSearching(false);
    }
  };

  /**
   * Hàm xử lý khi người dùng đổi trang trên giao diện phân trang.
   * @param {number} newPage - Số trang mới muốn chuyển tới
   */
  const handlePageChange = (newPage) => {
    setSearchPagination(prev => ({
      ...prev,
      page: newPage
    }));
  };

  // Tự động kích hoạt lại việc tìm kiếm bất cứ khi nào số trang hiện tại (page) thay đổi
  useEffect(() => {
    if (searchQuery.trim()) {
      handleSearch();
    }
  }, [searchPagination.page]);

  return {
    searchQuery,
    setSearchQuery,
    isSearching,
    handleSearch,
    searchResults,
    searchPagination,
    
    // Giao diện (Render) của ô nhập tìm kiếm kèm icon kính lúp và hiệu ứng loading xoay tròn
    renderSearchInput: () => (
      <div className="relative">
        <form onSubmit={handleSearch}>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Feed 🔎..." 
            className="pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" 
          />
          <button type="submit" className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
          {/* Hiệu ứng loading dạng xoay tròn khi đang gọi API */}
          {isSearching && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            </div>
          )}
        </form>
      </div>
    ),
    
    // Giao diện (Render) của thanh phân trang bao gồm nút Trang trước, Số trang hiện tại, và Trang kế tiếp
    renderPagination: () => {
      const totalPages = Math.ceil(searchPagination.total / searchPagination.limit);
      
      return (
        <div className="flex justify-center items-center px-6 py-4 mt-4">
          {/* Nút chuyển về trang trước, vô hiệu hóa nếu đang ở trang 1 */}
          <button 
            onClick={() => handlePageChange(searchPagination.page - 1)}
            disabled={searchPagination.page === 1}
            className={`px-3 py-1 rounded-md mr-2 ${
              searchPagination.page === 1 
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed' 
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
            }`}
          >
            Previous
          </button>
          
          {/* Hiển thị số trang hiện tại trên tổng số trang khả dụng */}
          <div className="flex space-x-1">
            <span className="px-3 py-1 bg-blue-500 text-white rounded-md">
              {searchPagination.page}
            </span>
            
            <span className="px-3 py-1 text-gray-600">
              of {totalPages}
            </span>
          </div>
          
          {/* Nút chuyển tới trang tiếp theo, vô hiệu hóa nếu đang ở trang cuối */}
          <button 
            onClick={() => handlePageChange(searchPagination.page + 1)}
            disabled={searchPagination.page >= totalPages}
            className={`px-3 py-1 rounded-md ml-2 ${
              searchPagination.page >= totalPages 
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed' 
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
            }`}
          >
            Next
          </button>
        </div>
      );
    }
  };
};

export default SearchComponent;