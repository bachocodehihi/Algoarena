'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Edit, Save, X } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import MyDiscussions from '../../components/discussion/myDiscussion';
import request from '@/utils/server';
import AvatarUploadForm from './avatar/page';
/**
 * Component trang cá nhân của người dùng (Profile Page)
 * Hiển thị thông tin cơ bản, điểm Elo, thứ hạng và danh sách bài thảo luận cá nhân
 */
const ProfilePage = () => {
    // Trạng thái lưu trữ thông tin người dùng hiện tại
    const [user, setUser] = useState({
        username: '',
        gender: '',
        location: '',
        birthday: '',
        summary: '',
        avatar: '/user_1.jpg',
        elo: 0,
    });

    // Trạng thái cho biết trường nào đang được chỉnh sửa (null nếu không có)
    const [editingField, setEditingField] = useState(null);
    // Lưu trữ giá trị tạm thời của trường đang chỉnh sửa trước khi lưu
    const [tempValue, setTempValue] = useState('');
    // Trạng thái tải dữ liệu
    const [loading, setLoading] = useState(true);
    // Trạng thái lỗi nếu có trong quá trình gọi API
    const [error, setError] = useState(null);
    // Lưu ảnh đại diện dưới dạng chuỗi base64
    const [base64Image, setBase64Image] = useState('');
    // Trạng thái hiển thị modal/form tải ảnh đại diện lên
    const [showAvatarUploadForm, setShowAvatarUploadForm] = useState(false);

    // Tự động gọi API lấy thông tin người dùng khi component được mount
    useEffect(() => {
        fetchUserInfo();
    }, []);

    /**
     * Hàm gọi API lấy thông tin chi tiết của người dùng hiện tại
     */
    const fetchUserInfo = async () => {
        try {
            setLoading(true);

            const response = await axios.get('http://localhost:8080/api/v1/user/info', {
                withCredentials: true,
            });

            if (response.data.status === 'success') {
                const userData = response.data.data;
                setUser({
                    username: userData.username || '',
                    gender: userData.gender || 'Select Gender',
                    location: userData.location || 'Your location',
                    birthday: formatBirthday(userData.birthday) || 'Your birthday',
                    summary: userData.summary || 'Tell us about yourself',
                    avatar: userData.avatarImage || '/user_1.jpg',
                    elo: userData.elo,
                });
            }
        } catch (err) {
            console.error('Error fetching user info:', err);
            setError('Failed to load user information');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Hàm định dạng ngày sinh từ kiểu ISO MongoDB sang định dạng DD/MM/YYYY
     */
    const formatBirthday = (dateString) => {
        if (!dateString) return '';

        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return dateString; // Trả về chuỗi gốc nếu ngày không hợp lệ

            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Tháng trong JS bắt đầu từ 0
            const year = date.getFullYear();

            return `${day}/${month}/${year}`;
        } catch (error) {
            console.error('Error formatting date:', error);
            return dateString;
        }
    };

    /**
     * Hàm chuyển đổi chuỗi ngày sinh DD/MM/YYYY thành chuỗi định dạng ISO của MongoDB
     * Đồng thời kiểm tra tính hợp lệ của ngày, tháng, năm đã nhập
     */
    const parseBirthday = (formattedDate) => {
        if (!formattedDate || formattedDate === 'Your birthday') return null;

        try {
            // Tách chuỗi ngày sinh theo dấu '/' và kiểm tra cấu trúc có đủ 3 phần
            const parts = formattedDate.split('/');
            if (parts.length !== 3) {
                throw new Error('Invalid date format. Expected DD/MM/YYYY');
            }

            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10);
            const year = parseInt(parts[2], 10);

            // Kiểm tra tính hợp lệ của các giá trị ngày, tháng, năm
            if (isNaN(day) || day < 1 || day > 31) {
                throw new Error('Invalid day value');
            }
            if (isNaN(month) || month < 1 || month > 12) {
                throw new Error('Invalid month value');
            }
            if (isNaN(year) || year < 1900 || year > new Date().getFullYear()) {
                throw new Error('Invalid year value');
            }

            // Tạo đối tượng Date (lưu ý: tháng trong JS giảm đi 1)
            const date = new Date(year, month - 1, day);

            // Kiểm tra tính thực tế của ngày (ví dụ: ngày 31 cho các tháng chỉ có 30 ngày)
            if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
                throw new Error('Invalid date combination');
            }

            // Trả về chuỗi ISO định dạng thời gian lưu trữ vào DB
            return date.toISOString();
        } catch (error) {
            console.error('Error parsing date:', error);
            alert('Định dạng ngày sinh không hợp lệ. Vui lòng nhập theo định dạng DD/MM/YYYY.');
            return null;
        }
    };

    /**
     * Xác định tên phân hạng và màu sắc tương ứng dựa vào điểm Elo hiện tại
     */
    const getRank = (elo) => {
        if (elo >= 3000) return { name: 'Platinum', color: 'bg-cyan-500' };
        if (elo >= 2000) return { name: 'Gold', color: 'bg-yellow-500' };
        if (elo >= 1000) return { name: 'Silver', color: 'bg-gray-400' };
        return { name: 'Bronze', color: 'bg-amber-700' };
    };

    /**
     * Tính toán phần trăm tiến trình đạt được để thăng cấp hạng tiếp theo
     */
    const getProgressToNextRank = (elo) => {
        if (elo >= 3000) return 100; // Rank cao nhất
        if (elo >= 2000) return ((elo - 2000) / 1000) * 100; // Tiến trình lên Platinum
        if (elo >= 1000) return ((elo - 1000) / 1000) * 100; // Tiến trình lên Gold
        return (elo / 1000) * 100; // Tiến trình lên Silver
    };

    /**
     * Lấy tên của phân hạng tiếp theo cần chinh phục
     */
    const getNextRank = (elo) => {
        if (elo >= 3000) return 'Max Rank';
        if (elo >= 2000) return 'Platinum';
        if (elo >= 1000) return 'Gold';
        return 'Silver';
    };

    /**
     * Tính toán số điểm Elo còn thiếu để thăng hạng tiếp theo
     */
    const getPointsToNextRank = (elo) => {
        if (elo >= 3000) return 0;
        if (elo >= 2000) return 3000 - elo;
        if (elo >= 1000) return 2000 - elo;
        return 1000 - elo;
    };

    /**
     * Bật chế độ chỉnh sửa cho một trường thông tin cụ thể
     */
    const handleEdit = (field, value) => {
        setEditingField(field);
        setTempValue(value);
    };

    /**
     * Lưu ảnh đại diện mới sau khi tải lên thành công dưới dạng Base64
     * Đồng thời lưu vào cả DB của server và LocalStorage để tránh reload lại trang
     */
    const handleSaveAvatar = async (file) => {
        try {
            const base64 = await convertToBase64(file);
            setBase64Image(base64);
            await request.post('/user/update-image', {
                image: base64,
            });
            localStorage.setItem('avatar', base64);
            setShowAvatarUploadForm(false);
        } catch (error) {
            console.error('Error uploading avatar:', error);
        }
    };

    /**
     * Gửi yêu cầu cập nhật thông tin cá nhân (PATCH) lên máy chủ
     */
    const handleSave = async (field) => {
        try {
            let valueToSend = tempValue;

            // Xử lý riêng trường ngày sinh để định dạng lại trước khi lưu
            if (field === 'birthday') {
                valueToSend = parseBirthday(tempValue);

                // Nếu ngày sinh không đúng định dạng, hủy gửi yêu cầu
                if (valueToSend === null) {
                    return;
                }
            }

            let updateData = { [field]: valueToSend };

            const response = await axios.patch('http://localhost:8080/api/v1/user/updateProfile', updateData, {
                withCredentials: true,
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (response.data.status === 'success') {
                // Cập nhật trạng thái hiển thị trên giao diện người dùng
                if (field === 'birthday') {
                    setUser((prev) => ({
                        ...prev,
                        [field]: tempValue, // Lưu định dạng DD/MM/YYYY để hiển thị trực tiếp
                    }));
                } else {
                    setUser((prev) => ({
                        ...prev,
                        [field]: tempValue,
                    }));
                }
                setEditingField(null);
            }
        } catch (err) {
            console.error('Error updating profile:', err);

            if (err.response && err.response.data && err.response.data.message) {
                alert(err.response.data.message);
            } else {
                alert('Không thể cập nhật hồ sơ cá nhân. Vui lòng thử lại.');
            }
        }
    };

    /**
     * Hủy bỏ quá trình chỉnh sửa thông tin
     */
    const handleCancel = () => {
        setEditingField(null);
    };

    /**
     * Hàm hiển thị phần tử input tương ứng với loại thông tin cần cập nhật
     * - Gender: dropdown select
     * - Birthday: input text có tự động format DD/MM/YYYY
     * - Các trường khác: input text thông thường
     */
    const renderFieldInput = (field, value) => {
        if (field === 'gender') {
            return (
                <select
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm flex-grow"
                    autoFocus
                >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                </select>
            );
        } else if (field === 'birthday') {
            return (
                <input
                    type="text"
                    value={tempValue}
                    onChange={(e) => {
                        // Chỉ nhận vào ký tự số hoặc ký tự dấu gạch chéo '/'
                        const newValue = e.target.value.replace(/[^\d/]/g, '');

                        // Tự động thêm dấu '/' sau khi điền đầy đủ 2 chữ số của ngày và tháng
                        if (newValue.length === 2 && tempValue.length === 1 && !newValue.includes('/')) {
                            setTempValue(newValue + '/');
                        } else if (
                            newValue.length === 5 &&
                            tempValue.length === 4 &&
                            newValue.charAt(2) === '/' &&
                            !newValue.includes('/', 3)
                        ) {
                            setTempValue(newValue + '/');
                        } else {
                            // Giới hạn chiều dài của input tối đa là 10 ký tự (DD/MM/YYYY)
                            if (newValue.length <= 10) {
                                setTempValue(newValue);
                            }
                        }
                    }}
                    placeholder="DD/MM/YYYY"
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm flex-grow"
                    autoFocus
                />
            );
        } else {
            return (
                <input
                    type="text"
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm flex-grow"
                    autoFocus
                />
            );
        }
    };

    /**
     * Component hiển thị từng hàng thông tin trong hồ sơ cá nhân
     */
    const InfoItem = ({ label, field, value, editable = true }) => (
        <div className="flex flex-row items-center justify-between py-3 border-b border-gray-200">
            <div className="font-bold text-gray-700 ml-10 w-1/5">{label}:</div>
            <div className="flex items-center gap-2 ml-5 w-9/10">
                {editingField === field ? (
                    <div className="flex items-center gap-2 w-full">
                        {renderFieldInput(field, value)}
                        <button onClick={() => handleSave(field)} className="text-green-500 hover:text-green-700 p-2">
                            <Save size={18} />
                        </button>
                        <button onClick={handleCancel} className="text-red-500 hover:text-red-700 p-2">
                            <X size={18} />
                        </button>
                    </div>
                ) : (
                    <>
                        <span className="text-gray-500 flex-grow">{value}</span>
                        {editable && (
                            <button
                                onClick={() => handleEdit(field, value)}
                                className="text-blue-500 hover:text-blue-700 ml-2"
                            >
                                <span className="flex items-center gap-1">
                                    <Edit size={16} />
                                    <span>Edit</span>
                                </span>
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );

    /**
     * Component Layout đóng gói theo từng phân vùng (Section) nội dung
     */
    const Section = ({ title, children }) => (
        <div className="mb-6">
            <h2 className="text-lg font-semibold mb-2">{title}</h2>
            <div className="bg-white rounded-md shadow-sm p-4">{children}</div>
        </div>
    );

    // Tính toán thứ hạng và tiến trình thăng hạng của người dùng
    const rank = getRank(user.elo);
    const progress = getProgressToNextRank(user.elo);
    const nextRank = getNextRank(user.elo);
    const pointsToNext = getPointsToNextRank(user.elo);

    // Hiển thị màn hình Loading khi đang chờ dữ liệu trả về từ API
    if (loading) {
        return <div className="flex justify-center items-center h-screen">Loading...</div>;
    }

    // Hiển thị lỗi nếu quá trình gọi API gặp sự cố
    if (error) {
        return <div className="flex justify-center items-center h-screen text-red-500">{error}</div>;
    }

    /**
     * Hàm hỗ trợ chuyển đổi tệp hình ảnh tải lên thành chuỗi định dạng Base64
     */
    const convertToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                {/* Profile Header with Avatar */}
                <div className="bg-white rounded-md shadow-sm p-6 mb-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    <div className="relative">
                        <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-200">
                            <Image
                                src={
                                    base64Image
                                        ? base64Image
                                        : localStorage.getItem('avatar')
                                          ? localStorage.getItem('avatar')
                                          : '/user_1.png'
                                }
                                alt="Profile avatar"
                                width={128}
                                height={128}
                                className="object-cover"
                            />
                        </div>
                        {showAvatarUploadForm && (
                            <AvatarUploadForm
                                onSave={handleSaveAvatar}
                                onCancel={() => setShowAvatarUploadForm(false)}
                            />
                        )}
                        <label
                            onClick={() => setShowAvatarUploadForm(true)}
                            className="absolute bottom-0 right-0 bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600"
                        >
                            <Edit size={16} />
                        </label>
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <h1 className="text-2xl font-bold">{user.username}</h1>
                            <span className={`px-3 py-1 text-sm font-semibold text-white rounded-full ${rank.color}`}>
                                {rank.name}
                            </span>
                        </div>

                        <p className="text-gray-500 mt-1">{user.summary}</p>

                        <div className="mt-4">
                            <div className="flex justify-between mb-1 text-sm">
                                <span className="font-medium">ELO Points: {user.elo}</span>
                                {nextRank !== 'Max Rank' && (
                                    <span className="text-gray-600">
                                        {pointsToNext} points to {nextRank}
                                    </span>
                                )}
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                    className={`h-2.5 rounded-full ${rank.color}`}
                                    style={{ width: `${progress}%` }}
                                ></div>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
                            <Link
                                href="/account/password/set"
                                className="inline-flex justify-center py-1.5 px-3 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Change Password
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Rank Information */}
                <Section title="Rank Information">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
                        <div className="p-3 rounded-lg border border-amber-700">
                            <p className="text-sm text-gray-500">Bronze</p>
                            <p className="font-medium">0-999 points</p>
                        </div>
                        <div className="p-3 rounded-lg border border-gray-400">
                            <p className="text-sm text-gray-500">Silver</p>
                            <p className="font-medium">1000-1999 points</p>
                        </div>
                        <div className="p-3 rounded-lg border border-yellow-500">
                            <p className="text-sm text-gray-500">Gold</p>
                            <p className="font-medium">2000-2999 points</p>
                        </div>
                        <div className="p-3 rounded-lg border border-cyan-500">
                            <p className="text-sm text-gray-500">Platinum</p>
                            <p className="font-medium">3000+ points</p>
                        </div>
                    </div>
                </Section>

                {/* Basic Info Section */}
                <Section title="Basic Info">
                    <InfoItem label="Name" field="username" value={user.username} editable={false} />
                    <InfoItem label="Gender" field="gender" value={user.gender} />
                    <InfoItem label="Location" field="location" value={user.location} />
                    <InfoItem label="Birthday" field="birthday" value={user.birthday} />
                    <InfoItem label="Summary" field="summary" value={user.summary} />
                </Section>

                {/* My Discussions Section */}
                <Section title="My Discussions">
                    <MyDiscussions />
                </Section>
            </div>
        </div>
    );
};

export default ProfilePage;
