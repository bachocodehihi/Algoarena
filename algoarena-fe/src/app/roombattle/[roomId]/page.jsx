import RoomBattleClient from './RoomBattleClient';

/**
 * Trang chi tiết phòng thi đấu (Room Battle) theo Room ID.
 * Đây là Server Component trung gian để đón nhận tham số động `roomId` từ URL,
 * sau đó truyền sang Client Component `RoomBattleClient` để xử lý logic Socket và hiển thị giao diện phòng chờ đấu.
 */
export default async function Page({ params }) {
    const { roomId } = await params;
    return <RoomBattleClient roomId={roomId} />;
}
