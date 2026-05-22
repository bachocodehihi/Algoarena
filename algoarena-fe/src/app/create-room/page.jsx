'use client';

import CreateRoomForm from '@/components/create-roombattle/CreateRoomForm';
import JoinRoomForm from '@/components/create-roombattle/JoinRoomForm';
import { useState } from 'react';

export default function CreateRoomPage() {
    const [error, setError] = useState(null);    // Thông báo lỗi từ form (nếu có)
    const [loading, setLoading] = useState(false); // Trạng thái đang xử lý (tạo / vào phòng)

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="max-w-2xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-center">AlgoArena</h1>

                {/* Hiển thị thông báo lỗi nếu có (do CreateRoomForm hoặc JoinRoomForm truyền lên) */}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {error}
                    </div>
                )}

                {/* Chia 2 cột: trái = tạo phòng mới, phải = vào phòng bằng mã */}
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Form tạo phòng battle mới */}
                    <CreateRoomForm onError={setError} loading={loading} setLoading={setLoading} />

                    {/* Form tham gia phòng battle bằng mã phòng */}
                    <JoinRoomForm onError={setError} loading={loading} setLoading={setLoading} />
                </div>
            </div>
        </div>
    );
}
