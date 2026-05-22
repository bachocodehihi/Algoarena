import { Server, Socket } from "socket.io";
import RoomBattle from "../model/room.model";
import problemModel, { IProblem } from "../model/problem.model";
import mongoose, { Types } from "mongoose";
import testcaseModel from "../model/testcase.model";
import submissionModel, { ISubmission } from "../model/submission.model";
import runCode_Room from "../utils/runCode_Room";
import runCode from "../utils/runCode";
import { time } from "console";

// Kiểu bài toán đã populate từ DB
interface IProblemPopulated {
  _id: Types.ObjectId;
  timeout?: number;
  title?: string;
  description?: string;
}

/**
 * Hàm tính xếp hạng sau khi trận kết thúc
 * Tiêu chí sắp xếp (ưu tiên giảm dần):
 * 1. Điểm (grade) cao hơn
 * 2. Thời gian nộp (timeSubmission) sớm hơn
 * 3. Thời gian thực thi (executionTime) thấp hơn
 * 4. Bộ nhớ (memoryUsage) thấp hơn
 */
function calculateRankings(submissions: any[], startedAt: Date) {
  return submissions
    .map((sub) => ({
      ...sub,
      // Tính khoảng thời gian từ lúc bắt đầu đến lúc nộp (ms)
      duration:
        new Date(sub.submittedAt).getTime() - new Date(startedAt).getTime(),
    }))
    .sort((a, b) => {
      if (b.grade !== a.grade) {
        return b.grade - a.grade;
      }
      if (a.timeSubmission !== b.timeSubmission) {
        return a.timeSubmission - b.timeSubmission;
      }
      if (a.executionTime !== b.executionTime) {
        return a.executionTime - b.executionTime;
      }
      return a.memoryUsage - b.memoryUsage;
    })
    .map((sub, index) => ({
      ...sub,
      rank: index + 1, // Gán rank bắt đầu từ 1
    }));
}

/**
 * Handler chính cho tất cả Socket event của Room Battle
 * Đăng ký các event: join_room, leave_room, start_battle, submit_code
 */
function handleRoomBattle(client: Socket, server: Server) {
  /**
   * Sự kiện: client muốn tham gia phòng
   * - Kiểm tra phòng tồn tại và còn chỗ
   * - Thêm player vào danh sách nếu chưa có
   * - Join Socket room và thông báo cho tất cả trong phòng
   */
  client.on("join_room", async ({ roomId, username }) => {
    try {
      console.log("join_room", roomId, username);
      if (!roomId || !username) {
        client.emit("room_join_error", {
          message: "Thiếu thông tin phòng hoặc tên người chơi",
        });
        return;
      }

      const room = await RoomBattle.findOne({ roomId });

      if (!room) {
        client.emit("room_join_error", { message: "Phòng không tồn tại" });
        return;
      }
      console.log("debug");
      console.log(room);

      // Kiểm tra phòng đã đầy chưa
      if (room.players.length > room.maxPlayers) {
        client.emit("room_join_error", {
          message: "Phòng đã đầy, không thể tham gia",
        });
        return;
      }

      // Thêm player nếu chưa có trong danh sách
      if (!room.players.includes(username)) {
        room.players.push(username);
        await room.save();
      }

      // Đưa client vào Socket room
      client.join(roomId);
      client.emit("room_joined", room);                          // Xác nhận cho người vừa vào
      server.to(roomId).emit("player_joined", { room, username }); // Thông báo cho tất cả trong phòng

      const updatedRoom = await RoomBattle.findOne({ roomId });
      server.to(roomId).emit("room_updated", updatedRoom);       // Đồng bộ trạng thái phòng
    } catch (err) {
      console.error("Error in join_room:", err);
      client.emit("room_join_error", { message: "Lỗi khi tham gia phòng" });
    }
  });

  /**
   * Sự kiện: client muốn rời phòng
   * - Xóa player khỏi danh sách
   * - Nếu chủ phòng rời hoặc phòng rỗng → xóa phòng khỏi DB và thông báo toàn server
   * - Nếu còn người → cập nhật danh sách và thông báo
   */
  client.on("leave_room", async ({ roomId, username }) => {
    try {
      const room = await RoomBattle.findOne({ roomId });
      if (!room) {
        client.emit("error", { message: "Phòng không tồn tại" });
        return;
      }

      client.leave(roomId);
      room.players = room.players.filter((player) => player !== username);

      // Nếu phòng rỗng hoặc chủ phòng rời → xóa phòng
      if (room.players.length === 0 || room.createdBy === username) {
        await RoomBattle.deleteOne({ roomId });
        server.emit("room_deleted", roomId); // Thông báo toàn server
      } else {
        await room.save();
        server.to(roomId).emit("player_left", { room, username });
      }
    } catch (err) {
      console.error("Error in leave_room:", err);
      client.emit("error", { message: "Lỗi khi rời phòng" });
    }
  });

  /**
   * Sự kiện: chủ phòng bắt đầu trận đấu
   * - Chỉ chủ phòng mới có quyền start
   * - Cần tối thiểu 2 người chơi
   * - Chọn bài tập ngẫu nhiên từ DB
   * - Cập nhật status phòng thành "ongoing"
   * - Emit "battle_started" cho tất cả trong phòng
   * - Đặt timer timeout: nếu hết giờ → kết thúc trận
   */
  client.on("start_battle", async ({ roomId, username }) => {
    try {
      const room = await RoomBattle.findOne({ roomId });
      if (!room) {
        return client.emit("error", { message: "Phòng không tồn tại" });
      }
      if (room.createdBy !== username) {
        return client.emit("error", {
          message: "Không có quyền bắt đầu trận đấu",
        });
      }
      if (room.players.length < 2) {
        return client.emit("error", { message: "Cần ít nhất 2 người chơi" });
      }

      // Chọn bài tập ngẫu nhiên
      const count = await problemModel.countDocuments();
      if (count === 0) {
        return client.emit("error", { message: "Không có bài toán nào" });
      }

      const random = Math.floor(Math.random() * count);
      const randomProblem = await problemModel
        .findOne()
        .skip(random)
        .select("_id title description difficulty timeout startDate endDate");

      if (!randomProblem) {
        return client.emit("error", { message: "Không thể lấy bài toán" });
      }

      // Cập nhật phòng: gắn bài tập, bắt đầu trận
      room.problems = randomProblem._id as Types.ObjectId;
      room.status = "ongoing";
      room.startedAt = new Date();
      await room.save();

      // Thông báo trận bắt đầu cho tất cả trong phòng
      server.to(roomId).emit("battle_started", {
        room,
        problemId: randomProblem._id,
        battleUrl: `/battle?matchId=${roomId}&problemId=${randomProblem._id}`,
      });

      // Đặt timer timeout: sau khi hết giờ → tự kết thúc trận
      setTimeout(async () => {
        if (room.status === "ongoing") {
          room.status = "finished";
          await room.save();
          server.to(roomId).emit("battle_timeout", {
            message: "Hết thời gian",
            room,
          });
        }
      }, (randomProblem.timeout || 3600) * 1000);
    } catch (err) {
      console.error("Error in start_battle:", err);
      client.emit("error", { message: "Lỗi khi bắt đầu trận đấu" });
    }
  });

  /**
   * Sự kiện: player nộp bài trong Room Battle
   * Luồng:
   * 1. Validate dữ liệu đầu vào
   * 2. Kiểm tra phòng tồn tại, đang ongoing, chưa nộp
   * 3. Chấm bài qua Judge0 (runCode)
   * 4. Tạo submission trong DB
   * 5. Cập nhật phòng: thêm submission, kiểm tra nếu tất cả nộp → "finished"
   * 6. Emit "submission_success" cho người nộp
   * 7. Broadcast "submission_update" cho tất cả trong phòng
   * 8. Nếu trận kết thúc → tính xếp hạng, lưu vào DB, emit "battle_finished"
   */
  client.on(
    "submit_code",
    async ({ roomId, username, sourceCode, languageId }) => {
      try {
        if (!roomId || !username || !sourceCode || !languageId) {
          return client.emit("submission_error", {
            message: "Thiếu thông tin",
          });
        }

        const room = await RoomBattle.findOne({ roomId }).populate<{
          problems: IProblemPopulated;
        }>({
          path: "problems",
          select: "timeout",
        });
        if (!room) {
          return client.emit("submission_error", {
            message: "Phòng không tồn tại",
          });
        }

        if (room.status !== "ongoing") {
          return client.emit("submission_error", {
            message: "Phòng đã kết thúc",
          });
        }

        // Kiểm tra đã nộp rồi chưa
        if (room.submissions.some((sub) => sub.username === username)) {
          return client.emit("submission_error", {
            message: "Bạn đã nộp bài rồi",
          });
        }

        try {
          // Lấy tất cả test case của bài
          const testcases = await testcaseModel
            .find({ problem: room.problems._id })
            .select("input expectedOutput");

          if (!testcases.length) {
            throw new Error("Không có testcase nào");
          }

          // Chấm bài qua Judge0
          const evaluation = await runCode(
            languageId,
            sourceCode,
            testcases,
            room.problems?.timeout || 180000
          );

          const submittedAt = new Date();
          if (!room.startedAt) {
            throw new Error("Thời gian bắt đầu không hợp lệ");
          }
          // Tính thời gian nộp bài tính từ khi trận bắt đầu (ms)
          const timeSubmission =
            submittedAt.getTime() - room.startedAt.getTime();

          // Lưu submission vào DB
          const submission = await submissionModel.create({
            user: client.data?.userId || null,
            username,
            problem: room.problems._id,
            room: room._id,
            code: sourceCode,
            language: languageId,
            grade: evaluation.point,
            memoryUsage: evaluation.memory,
            executionTime: evaluation.time,
            status:
              evaluation.point === testcases.length
                ? "Accepted"
                : "Wrong Answer",
            timeSubmission,
          });

          // Cập nhật phòng: thêm submission
          // Nếu tất cả player đã nộp → đổi status thành "finished"
          const updatedRoom = await RoomBattle.findOneAndUpdate(
            { _id: room._id, status: "ongoing" },
            {
              $push: {
                submissions: {
                  username,
                  submission: submission._id,
                  submittedAt,
                },
              },
              ...(room.submissions.length + 1 === room.players.length
                ? {
                    $set: {
                      status: "finished",
                      endedAt: submittedAt,
                      winner: username,
                    },
                  }
                : {}),
            },
            { new: true }
          );

          if (!updatedRoom) {
            await submissionModel.findByIdAndDelete(submission._id);
            throw new Error("Không thể cập nhật phòng");
          }

          const submissionResult = {
            username,
            grade: evaluation.point,
            total: testcases.length,
            executionTime: evaluation.time,
            memoryUsage: evaluation.memory,
            status:
              evaluation.point === testcases.length
                ? "Accepted"
                : "Wrong Answer",
            timeSubmission,
          };

          // Broadcast kết quả nộp bài cho tất cả trong phòng (để hiển thị real-time)
          server.to(roomId).emit("submission_update", {
            submission: submissionResult,
            isComplete: updatedRoom.status === "finished",
          });

          // Xác nhận riêng cho người vừa nộp
          client.emit("submission_success", submissionResult);

          // Nếu trận kết thúc → tính xếp hạng và thông báo
          if (updatedRoom.status === "finished") {
            const allSubmissions = await submissionModel
              .find({ room: room._id })
              .select(
                "username grade executionTime memoryUsage status timeSubmission"
              )
              .lean();

            // Tính xếp hạng dựa trên điểm, thời gian, bộ nhớ
            const rankings = calculateRankings(allSubmissions, room.startedAt);
            const winner = rankings[0]; // Người xếp hạng 1 là người thắng

            // Lưu xếp hạng vào DB
            await RoomBattle.findByIdAndUpdate(room._id, {
              winner: winner.username,
              rankings: rankings.map((r) => ({
                username: r.username,
                points: r.grade,
                executionTime: r.executionTime,
                memoryUsage: r.memoryUsage,
                status: r.status,
                duration: r.timeSubmission,
                rank: r.rank,
              })),
            });

            // Thông báo trận kết thúc cho tất cả trong phòng
            server.to(roomId).emit("battle_finished", {
              message: "Trận đấu đã kết thúc",
              redirectUrl: `/battle-result/${roomId}`,
            });

            // Kick tất cả client ra khỏi Socket room
            server.in(roomId).socketsLeave(roomId);
          }
        } catch (error: any) {
          client.emit("submission_error", {
            message: error.message || "Lỗi khi xử lý bài nộp",
          });
        }
      } catch (err) {
        console.error("Error in submit_code:", err);
        client.emit("submission_error", { message: "Lỗi server" });
      }
    }
  );
}

export default handleRoomBattle;
