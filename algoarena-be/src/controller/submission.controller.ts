import { Request, Response } from "express";
import testcaseModel from "../model/testcase.model";
import sendResponse from "../utils/response";
import { httpCode } from "../utils/httpCode";
import { URL_JUDGE0 } from "../utils/secret";
import expressAsyncHandler from "express-async-handler";
import { Judge0Status } from "../utils/judge0Status";
import problemModel from "../model/problem.model";
import { AppError } from "../utils/AppError";
import Leaderboard from "../model/leaderboard.model";
import userModel from "../model/user.model";
import runCode from "../utils/runCode";
import mongoose from "mongoose";
import RoomBattle, { IRoomBattle } from "../model/room.model";
import submissionModel from "../model/submission.model";
import { time } from "console";

// ========================= Interface Types =========================

// Bài toán đã populate từ DB (chứa đủ thông tin cần dùng)
interface IPopulatedProblem {
  _id: mongoose.Types.ObjectId;
  timeout: number;
  title: string;
  description: string;
}

// Phòng battle với field problems đã populate
interface IPopulatedRoom extends Omit<IRoomBattle, "problems"> {
  problems: IPopulatedProblem;
}

// Kiểu xếp hạng người chơi sau khi trận kết thúc
interface IRanking {
  username: string;
  points: number;
  executionTime: number;
  memoryUsage: number;
  status: string;
  duration: number;
  submittedAt?: Date;
  rank: number;
}

class SubmissionController {
  /**
   * API nộp bài luyện tập thường (POST /submission)
   * - Lấy tất cả test case của bài từ DB
   * - Chấm bài qua Judge0 bằng hàm runCode()
   * - Lưu kết quả vào Leaderboard
   * - Cộng 1 XP cho người dùng
   */
  evaluation = expressAsyncHandler(async (req: Request, res: Response) => {
    const { languageId, sourceCode, problemId } = req.body;
    const testcases = await testcaseModel
      .find({ problem: problemId })
      .select("expectedOutput input problem");
    const problem = await problemModel.findById(problemId);

    if (!problem) {
      throw new AppError("Not found problem", httpCode.BAD_REQUEST, "warning");
    }

    const userId = req.user._id;

    // Chấm bài: gửi từng test case lên Judge0
    const evaluate = await runCode(
      languageId,
      sourceCode,
      testcases,
      problem.timeout
    );

    // Lưu kết quả vào bảng Leaderboard
    const leaderboard = await Leaderboard.create({
      user: userId,
      problem: problemId,
      score: evaluate.point,
      time: evaluate.time,
      memory: evaluate.memory,
      oldSource: sourceCode,
      languageId: languageId,
    });

    // Cộng 1 XP cho người dùng khi nộp bài
    await userModel.updateOne({ _id: userId }, { $inc: { xp: 1 } });

    sendResponse(res, "success", "check ", httpCode.OK, leaderboard);
  });

  /**
   * API chạy thử code (POST /submission/run) — không lưu kết quả
   * - Chạy code với tất cả test case
   * - Trả về điểm, thời gian, bộ nhớ mà không lưu vào DB
   */
  run = expressAsyncHandler(async (req: Request, res: Response) => {
    const { sourceCode = null, languageId = null, problemId = null } = req.body;
    if (!sourceCode || !languageId || !problemId)
      throw new AppError("Miss information", httpCode.BAD_REQUEST, "warning");

    const testcases = await testcaseModel
      .find({ problem: problemId })
      .select("expectedOutput input problem");
    const problem = await problemModel.findById(problemId);

    if (!problem) {
      throw new AppError("Not found problem", httpCode.BAD_REQUEST, "warning");
    }

    const evaluate: any = await runCode(
      languageId,
      sourceCode,
      testcases,
      problem.timeout
    );

    evaluate.score = evaluate.point;
    sendResponse(res, "success", "done", httpCode.OK, evaluate);
  });

  /**
   * API lấy lịch sử nộp bài của user cho 1 bài tập (GET /submission/history/:problemId)
   */
  historySubmit = expressAsyncHandler(async (req: Request, res: Response) => {
    const userId = req.user._id;
    const problemId = req.params.problemId;

    if (!problemId)
      throw new AppError("Miss problemId", httpCode.FORBIDDEN, "warning");

    const histories = await Leaderboard.find({
      user: userId,
      problem: problemId,
    });
    sendResponse(res, "success", "done", httpCode.OK, histories);
  });

  /**
   * API lấy top 3 người có kết quả tốt nhất cho 1 bài tập (GET /submission/leaderboard/:problemId)
   * Dùng MongoDB Aggregation Pipeline:
   * 1. Lọc theo problemId
   * 2. Sắp xếp: score cao nhất, time thấp nhất, memory thấp nhất, nộp sớm nhất
   * 3. Group theo user (chỉ giữ record tốt nhất của mỗi user)
   * 4. Populate thông tin user
   * 5. Giới hạn top 3
   */
  getTop3Leaderboard = expressAsyncHandler(
    async (req: Request, res: Response) => {
      const { problemId } = req.params;

      const problem = await problemModel.findById(problemId);
      if (!problem) {
        throw new AppError(
          "Problem not found",
          httpCode.BAD_REQUEST,
          "warning"
        );
      }

      const top3 = await Leaderboard.aggregate([
        { $match: { problem: new mongoose.Types.ObjectId(problemId) } },
        { $sort: { score: -1, time: 1, memory: 1, timeSubmission: 1 } },
        {
          $group: {
            _id: "$user",
            doc: { $first: "$$ROOT" }, // Chỉ lấy record đầu tiên (tốt nhất) của mỗi user
          },
        },
        { $replaceRoot: { newRoot: "$doc" } },
        {
          $lookup: {
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        {
          $project: {
            user: { username: 1, email: 1 },
            score: 1,
            time: 1,
            memory: 1,
            timeSubmission: 1,
            attempts: 1,
          },
        },
        { $sort: { score: -1, time: 1, memory: 1, timeSubmission: 1 } },
        { $limit: 3 },
      ]);

      sendResponse(res, "success", "Top 3 leaderboard", httpCode.OK, top3);
    }
  );

  /**
   * API nộp bài trong Room Battle (POST /submission/room)
   * Luồng:
   * 1. Kiểm tra user, room, trạng thái phòng
   * 2. Dùng atomic update (findOneAndUpdate với $ne) để tránh race condition
   * 3. Chấm bài qua Judge0
   * 4. Lưu submission vào DB
   * 5. Cập nhật danh sách submissions trong phòng
   * 6. Nếu tất cả player đã nộp → đổi status phòng thành "finished"
   * 7. Lưu kết quả vào Leaderboard
   */
  submitRoomBattle = expressAsyncHandler(
    async (req: Request, res: Response) => {
      try {
        const { sourceCode, languageId, roomId } = req.body;

        if (!req.user?._id || !req.user?.username) {
          throw new AppError("Unauthorized", httpCode.UNAUTHORIZED, "warning");
        }
        const userId = req.user._id;
        const username = req.user.username;

        if (!sourceCode || !languageId || !roomId) {
          throw new AppError(
            "Thiếu thông tin",
            httpCode.BAD_REQUEST,
            "warning"
          );
        }

        // Tìm phòng và populate thông tin bài tập
        const room = await RoomBattle.findOne({ roomId }).populate<{
          problems: IPopulatedProblem;
        }>({
          path: "problems",
          select: "timeout title description",
        });

        if (!room) {
          throw new AppError(
            "Phòng không tồn tại",
            httpCode.NOT_FOUND,
            "warning"
          );
        }

        // Chỉ cho phép nộp khi trận đang diễn ra
        if (room.status !== "ongoing") {
          throw new AppError(
            "Phòng đã kết thúc",
            httpCode.BAD_REQUEST,
            "warning"
          );
        }

        // Không cho nộp lại nếu đã nộp rồi
        if (room.submissions.some((sub) => sub.username === username)) {
          throw new AppError(
            "Bạn đã nộp bài rồi",
            httpCode.BAD_REQUEST,
            "warning"
          );
        }

        // Atomic lock: thêm username vào mảng "submitting" để tránh race condition
        // (2 request cùng nộp 1 lúc) — chỉ 1 request thành công
        const lockedRoom = await RoomBattle.findOneAndUpdate(
          {
            _id: room._id,
            status: "ongoing",
            "submissions.username": { $ne: username },
            submitting: { $ne: username },
          },
          { $addToSet: { submitting: username } },
          { new: true }
        );

        if (!lockedRoom) {
          throw new AppError(
            "Không thể nộp bài lúc này",
            httpCode.BAD_REQUEST,
            "warning"
          );
        }

        try {
          // Lấy tất cả test case của bài tập
          const testcases = await testcaseModel
            .find({ problem: room.problems._id })
            .select("input expectedOutput");

          if (!testcases.length) {
            throw new AppError(
              "Không có testcase nào",
              httpCode.BAD_REQUEST,
              "warning"
            );
          }

          // Chấm bài qua Judge0
          const evaluation = await runCode(
            languageId,
            sourceCode,
            testcases,
            room.problems.timeout || 180000
          );

          // Lưu submission vào DB
          const submission = await submissionModel.create({
            user: userId,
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
            username: username,
          });

          // Thêm submission vào phòng, đồng thời kiểm tra nếu tất cả đã nộp thì kết thúc trận
          const updatedRoom = await RoomBattle.findOneAndUpdate(
            {
              _id: room._id,
              status: "ongoing",
              submitting: username,
            },
            {
              $push: {
                submissions: {
                  username,
                  submission: submission._id,
                  submittedAt: new Date(),
                },
              },
              $pull: { submitting: username }, // Xóa khỏi danh sách đang xử lý
              ...(room.submissions.length + 1 === room.players.length
                ? {
                    $set: {
                      status: "finished",
                      endedAt: new Date(),
                      winner: username, 
                    },
                  }
                : {}),
            },
            { new: true }
          );

          if (!updatedRoom) {
            await submissionModel.findByIdAndDelete(submission._id);
            throw new AppError(
              "Không thể thêm bài nộp",
              httpCode.BAD_REQUEST,
              "warning"
            );
          }

          // Nếu trận kết thúc → lưu kết quả vào Leaderboard
          if (updatedRoom.status === "finished") {
            await Promise.all(
              updatedRoom.submissions.map((sub) =>
                Leaderboard.create({
                  user: userId,
                  problem: room.problems._id,
                  score: evaluation.point,
                  time: evaluation.time,
                  memory: evaluation.memory,
                  timeSubmission: new Date(),
                })
              )
            );
          }

          return sendResponse(
            res,
            "success",
            "Nộp bài thành công",
            httpCode.OK,
            {
              isComplete: updatedRoom.status === "finished",
              submission: {
                grade: evaluation.point,
                total: testcases.length,
                executionTime: evaluation.time,
                memoryUsage: evaluation.memory,
                status:
                  evaluation.point === testcases.length
                    ? "Accepted"
                    : "Wrong Answer",
              },
              // Nếu trận kết thúc → trả về URL redirect cho client
              ...(updatedRoom.status === "finished"
                ? {
                    redirect: `/battleOngoing/matchResult/${roomId}`,
                  }
                : {}),
            }
          );
        } catch (error) {
          throw error;
        } finally {
          // Luôn xóa username khỏi "submitting" dù thành công hay thất bại
          await RoomBattle.updateOne(
            { _id: room._id },
            { $pull: { submitting: username } }
          );
        }
      } catch (error) {
        if (error instanceof AppError) {
          return sendResponse(res, "error", error.message, error.statusCode);
        }
        console.error("Submission error:", error);
        return sendResponse(
          res,
          "error",
          "Lỗi server",
          httpCode.INTERNAL_SERVER_ERROR
        );
      }
    }
  );

  /**
   * API lấy kết quả trận battle (GET /submission/battle/:roomId)
   * - Populate thông tin bài tập và submissions
   * - Tính xếp hạng: ưu tiên điểm cao → thời gian nộp sớm → memory thấp
   * - Trả về danh sách xếp hạng với thứ tự rank
   */
  getBattleResult = expressAsyncHandler(async (req: Request, res: Response) => {
    try {
      const { roomId } = req.params;
      const room = await RoomBattle.findOne({ roomId })
        .populate({
          path: "problems",
          select: "title description",
        })
        .populate({
          path: "submissions.submission",
          select: "grade executionTime memoryUsage status timeSubmission",
        })
        .select(
          "roomId players status rankings winner startedAt endedAt submissions"
        );

      if (!room) {
        return sendResponse(
          res,
          "error",
          "Không tìm thấy thông tin trận đấu",
          httpCode.NOT_FOUND
        );
      }

      // Format lại danh sách xếp hạng từ room.rankings + thêm submittedAt
      const formattedRankings: IRanking[] = (room.rankings || []).map(
        (rank) => {
          const submission = room.submissions.find(
            (sub) => sub.username === rank.username
          );

          return {
            username: rank.username,
            points: rank.points,
            executionTime: rank.executionTime,
            memoryUsage: rank.memoryUsage,
            status: rank.status,
            duration: rank.duration,
            submittedAt: submission?.submittedAt,
            rank: rank.rank,
          };
        }
      );

      // Sắp xếp: điểm cao → thời gian thấp → bộ nhớ thấp
      const sortedRankings = formattedRankings.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (a.executionTime !== b.executionTime)
          return a.executionTime - b.executionTime;
        return a.memoryUsage - b.memoryUsage;
      });

      return sendResponse(
        res,
        "success",
        "Lấy thông tin trận đấu thành công",
        httpCode.OK,
        {
          roomId: room.roomId,
          players: room.players,
          status: room.status,
          winner: room.winner,
          startedAt: room.startedAt,
          endedAt: room.endedAt,
          rankings: sortedRankings.map((r, index) => ({
            ...r,
            rank: index + 1, // Cập nhật rank theo thứ tự sau khi sort
          })),
        }
      );
    } catch (error) {
      console.error("Get battle result error:", error);
      return sendResponse(
        res,
        "error",
        "Lỗi server",
        httpCode.INTERNAL_SERVER_ERROR
      );
    }
  });
}

export default new SubmissionController();
