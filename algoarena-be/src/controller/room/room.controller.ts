import { Request, Response, NextFunction } from "express";
import expressAsyncHandler from "express-async-handler";
import RoomBattleModel from "../../model/room.model";
import { AppError } from "../../utils/AppError";
import { httpCode } from "../../utils/httpCode";
import { comparePassword, hashPassword } from "../../utils/hashPassword";
import sendResponse from "../../utils/response";
import testcaseModel from "../../model/testcase.model";
import problemModel from "../../model/problem.model";
import runCode from "../../utils/runCode";
import submissionModel, { ISubmission } from "../../model/submission.model";
import roomModel from "../../model/room.model";
import mongoose from "mongoose";

/**
 * Controller quản lý Phòng Đấu (Room Battle) do người dùng tự tạo
 */
class RoomBattleController {
  /**
   * Lấy danh sách các phòng đấu đang ở trạng thái chờ người chơi (waiting)
   * GET /api/v1/rooms
   */
  getRooms = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const rooms = await RoomBattleModel.find({ status: "waiting" });

      res.json({
        status: "success",
        data: rooms,
      });
    }
  );

  /**
   * Tạo phòng đấu mới
   * POST /api/v1/rooms/create
   */
  createRoom = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const { maxPlayers, isPrivate, password } = req.body;
      const username = req.body.username; // Username người tạo phòng

      // Hash mật khẩu phòng nếu là phòng riêng tư (Private)
      const hashedPassword = password
        ? await hashPassword(password)
        : undefined;

      // Hàm generate mã phòng gồm 5 chữ số ngẫu nhiên
      const generateRoomId = () => {
        return Math.floor(10000 + Math.random() * 90000).toString();
      };

      const newRoom = await RoomBattleModel.create({
        roomId: generateRoomId(),
        players: [username],
        maxPlayers: maxPlayers || 4,
        createdBy: username,
        isPrivate,
        password: hashedPassword,
        status: "waiting",
      });
      console.log("infor room", newRoom);

      res.status(httpCode.OK).json({
        status: "success",
        data: newRoom,
      });
    }
  );

  /**
   * Tham gia vào phòng đấu hiện có bằng mã phòng (roomId)
   * POST /api/v1/rooms/join
   */
  joinRoom = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const { roomId, password } = req.body;
      const username = req.body.username;

      if (!username) {
        throw new AppError(
          "Username is required",
          httpCode.UNAUTHORIZED,
          "error"
        );
      }

      const room = await RoomBattleModel.findOne({ roomId });

      if (!room) {
        throw new AppError("Room not found", httpCode.NOT_FOUND, "error");
      }

      // Chỉ cho phép tham gia khi phòng đang ở trạng thái chờ (waiting)
      if (room.status !== "waiting") {
        throw new AppError(
          "Room is not available",
          httpCode.BAD_REQUEST,
          "error"
        );
      }

      // Kiểm tra phòng đầy
      if (room.players.length >= room.maxPlayers) {
        throw new AppError("Room is full", httpCode.BAD_REQUEST, "error");
      }

      // Tránh việc tham gia lặp lại nhiều lần
      if (room.players.includes(username)) {
        throw new AppError("Already in room", httpCode.BAD_REQUEST, "error");
      }

      // Xác thực mật khẩu đối với phòng private
      if (room.isPrivate) {
        if (!password) {
          throw new AppError("Password is required for private room", httpCode.BAD_REQUEST, "error");
        }
        const isMatch = await comparePassword(password, room.password);
        if (!isMatch) {
          throw new AppError(
            "Invalid password",
            httpCode.UNAUTHORIZED,
            "error"
          );
        }
      }

      // Thêm người chơi mới vào mảng players của phòng
      room.players.push(username);
      await room.save();

      res.json({
        status: "success",
        data: room,
      });
    }
  );

  /**
   * Rời khỏi phòng đấu hiện tại
   * POST /api/v1/rooms/leave
   */
  leaveRoom = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const { roomId } = req.body;
      const username = req.body.username;

      const room = await RoomBattleModel.findOne({ roomId });

      if (!room) {
        throw new AppError("Room not found", httpCode.NOT_FOUND, "error");
      }

      if (!room.players.includes(username)) {
        throw new AppError("Not in room", httpCode.BAD_REQUEST, "error");
      }

      // Nếu chủ phòng rời đi, tiến hành hủy (xóa) luôn cả phòng đấu
      if (room.createdBy === username) {
        await RoomBattleModel.deleteOne({ roomId });
        res.json({
          status: "success",
          message: "Room deleted as creator left",
        });
        return;
      }

      // Không cho phép rời khi trận đấu đã bắt đầu chạy
      if (room.status !== "waiting") {
        throw new AppError(
          "Cannot leave after game started",
          httpCode.BAD_REQUEST,
          "error"
        );
      }

      // Lọc bỏ username khỏi mảng players
      room.players = room.players.filter((player) => player !== username);
      await room.save();

      res.json({
        status: "success",
        data: room,
      });
    }
  );

  /**
   * Lấy thông tin chi tiết phòng đấu theo mã phòng.
   * Nếu phòng đã kết thúc (finished), thực hiện sắp xếp thứ hạng (rankings) dựa trên:
   * 1. Điểm số (grade) giảm dần
   * 2. Thời gian chạy (executionTime) tăng dần
   * 3. Bộ nhớ tiêu thụ (memoryUsage) tăng dần
   * GET /api/v1/rooms/:roomId
   */
  getRoomById = expressAsyncHandler(async (req: Request, res: Response) => {
    try {
      const { roomId } = req.params;

      const room = await RoomBattleModel.findOne({ roomId }).populate({
        path: "submissions.submission",
        select: "grade executionTime memoryUsage status",
      });

      if (!room) {
        return sendResponse(
          res,
          "error",
          "Phòng không tồn tại",
          httpCode.NOT_FOUND
        );
      }

      // Nếu phòng đã kết thúc, tính toán bảng xếp hạng realtime
      if (room.status === "finished") {
        const submissions = await submissionModel
          .find({ room: room._id })
          .select("username grade executionTime memoryUsage status")
          .lean();

        // Thuật toán sắp xếp thứ hạng
        const rankings = submissions.sort((a, b) => {
          if (b.grade !== a.grade) return b.grade - a.grade;
          if (a.executionTime !== b.executionTime)
            return a.executionTime - b.executionTime;
          return a.memoryUsage - b.memoryUsage;
        });

        const responseData = {
          ...room.toObject(),
          submissions: rankings.map((sub, index) => ({
            ...sub,
            rank: index + 1,
          })),
          rankings: rankings.map((sub, index) => ({
            ...sub,
            rank: index + 1,
          })),
          submitting: room.submitting,
          winner: room.winner,
        };

        return sendResponse(
          res,
          "success",
          "Lấy thông tin phòng thành công",
          httpCode.OK,
          responseData
        );
      }

      // Nếu phòng chưa kết thúc, trả về thông tin phòng bình thường
      return sendResponse(
        res,
        "success",
        "Lấy thông tin phòng thành công",
        httpCode.OK,
        room
      );
    } catch (error) {
      console.error("Get room error:", error);
      return sendResponse(
        res,
        "error",
        "Lỗi server",
        httpCode.INTERNAL_SERVER_ERROR
      );
    }
  });

  /**
   * Submit bài giải trong phòng đấu (Xử lý chấm bài và kiểm tra hoàn thành phòng)
   * POST /api/v1/rooms/submit
   */
  submit = expressAsyncHandler(async (req: Request, res: Response) => {
    const { languageId, sourceCode, problemId, roomId, roomMatch } = req.body;
    
    // Lấy danh sách testcases của bài toán
    const testcases = await testcaseModel
      .find({ problem: problemId })
      .select("expectedOutput input problem");
    const problem = await problemModel.findById(problemId);

    if (!problem) {
      throw new AppError("Not found problem", httpCode.BAD_REQUEST, "warning");
    }

    const userId = req.user._id;

    let evaluation;
    let submission: ISubmission;

    try {
      // Gửi code lên Judge0 để chấm điểm
      evaluation = await runCode(
        languageId,
        sourceCode,
        testcases,
        problem?.timeout || 3 * 60
      );
      
      // Tạo submission thành công
      submission = await submissionModel.create({
        user: userId,
        problem: problemId,
        code: sourceCode,
        language: languageId,
        grade: evaluation.point,
        memoryUsage: evaluation.memory,
        executionTime: evaluation.time,
      });
    } catch (error: any) {
      console.log(error.message, error);
      
      // Lưu submission thất bại (Wrong Answer) nếu có lỗi xảy ra trong quá trình chấm
      submission = await submissionModel.create({
        user: userId,
        problem: problemId,
        code: sourceCode,
        language: languageId,
        grade: 0,
        memoryUsage: 0,
        executionTime: 0,
        status: "Wrong Answer",
      });
    }

    if (!submission) throw new AppError("error", httpCode.BAD_REQUEST, "error");
    
    const room = await roomModel.findById(roomId);
    if (!room) throw new AppError("error", httpCode.BAD_REQUEST, "error");
    
    // Đẩy submission mới vào mảng submissions của phòng đấu
    room?.submissions.push({
      username: req.user.username,
      submission: submission._id as mongoose.Types.ObjectId,
    });

    // Nếu TẤT CẢ người chơi trong phòng đã nộp bài, tiến hành tìm Winner và phát sự kiện hoàn thành qua Socket.IO
    if (room?.submissions.length === room?.players.length) {
      const arr = [];
      for (let i = 0; i < room?.submissions.length; i++) {
        let item = room?.submissions[i];
        const s = await submissionModel.findById(item.submission);
        if (!s) throw new AppError("error", httpCode.BAD_REQUEST, "error");
        arr.push({
          username: item.username,
          grade: s?.grade,
          time: s?.executionTime,
          memory: s?.memoryUsage,
        });
      }
      
      // Sắp xếp thứ hạng nộp bài của phòng đấu
      arr.sort((a, b) => {
        if (b.grade !== a.grade) return b.grade - a.grade; // Điểm cao xếp trước
        if (a.time !== b.time) return a.time - b.time; // Thời gian chạy ngắn xếp trước
        return a.memory - b.memory; // Bộ nhớ tiêu thụ ít xếp trước
      });
      
      // Người đứng đầu mảng là Winner
      room.winner = arr[0].username;
      
      // Emit socket event thông báo cho toàn phòng là game đã kết thúc
      req.io?.to(roomMatch).emit("finish_room", {
        room: room,
      });
    }
    
    await room.save();
    sendResponse(res, "success", "success", httpCode.OK, room);
  });
}

export default new RoomBattleController();
