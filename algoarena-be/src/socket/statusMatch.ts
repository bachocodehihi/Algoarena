import { Server, Socket } from "socket.io";
import matchModel, { IMatch } from "../model/match.model";
import problemModel from "../model/problem.model";
import runCode from "../utils/runCode";
import testcaseModel from "../model/testcase.model";
import submissionModel, { ISubmission } from "../model/submission.model";
import mongoose from "mongoose";
import userModel from "../model/user.model";
import { AppError } from "../utils/AppError";

// Map lưu timer kết thúc của từng match (matchId → NodeJS timer)
// Dùng để hủy timer khi cần
const matches = new Map<string, NodeJS.Timeout>();

type IMatchSubmission = {
  matchId: string;
  languageId: number;
  sourceCode: string;
};

// Map lưu submission đang được xử lý (tránh race condition khi 2 người nộp cùng lúc)
const matchSumission = new Map<String, IMatchSubmission>();

/**
 * Hàm xử lý nộp bài cho Online Match (1v1)
 * Luồng:
 * 1. Lưu submission vào matchSumission map (lock)
 * 2. Tìm match và lấy bài tập, test case
 * 3. Chấm bài qua Judge0 (runCode)
 * 4. Lưu submission vào DB (kết quả đúng hoặc sai)
 * 5. Gắn submission vào player1 hoặc player2 của match
 * 6. Nếu cả 2 đã nộp:
 *    - Tính winner/loser dựa theo điểm + thời gian
 *    - Cộng 100 Elo cho winner, trừ 100 Elo cho loser (tối thiểu 0)
 *    - Emit "finish_match" cho cả 2
 * 7. Nếu chỉ 1 người nộp → emit "competitor_submission" cho đối thủ
 */
const submission = async (
  matchId: string,
  languageId: number,
  sourceCode: string,
  socket: Socket,
  io: Server
) => {
  // Lock: đánh dấu đang xử lý submission của match này
  matchSumission.set(matchId, {
    matchId,
    languageId,
    sourceCode,
  });

  const match = await matchModel.findById(matchId);

  if (!match) return;

  const problemId = match?.problems;
  const testcases = await testcaseModel.find({ problem: problemId });
  const problem = await problemModel.findById(problemId);
  console.log("submission");
  let evaluation;
  let submission;
  try {
    // Chấm bài qua Judge0
    evaluation = await runCode(
      languageId,
      sourceCode,
      testcases,
      problem?.timeout || 3 * 60
    );
    // Tạo submission thành công (Accepted)
    submission = await submissionModel.create({
      user: socket.user._id,
      problem: problemId,
      code: sourceCode,
      match: matchId,
      language: languageId,
      grade: evaluation.point,
      memoryUsage: evaluation.memory,
      executionTime: evaluation.time,
      // timeSubmission = thời gian còn lại khi nộp (giây)
      timeSubmission: Math.floor(
        (new Date(match.endedAt || "").getTime() - Date.now()) / 1000
      ),
      status: "Accepted",
    });
  } catch (error: any) {
    console.log(error.message, error);
    // Nếu chấm bài thất bại (sai / lỗi compile) → lưu submission với status Wrong Answer
    submission = await submissionModel.create({
      user: socket.user._id,
      problem: problemId,
      code: sourceCode,
      match: matchId,
      language: languageId,
      grade: 0,
      memoryUsage: 0,
      executionTime: 0,
      timeSubmission: Math.floor(
        (new Date(match.endedAt || "").getTime() - Date.now()) / 1000
      ),
      status: "Wrong Answer",
    });
  }

  // Gán submission cho đúng player (player1 hoặc player2)
  if (match.player1.toString() === socket.user._id) {
    match.player1Submissions = submission._id as mongoose.Types.ObjectId;
  }
  if (match.player2.toString() === socket.user._id) {
    match.player2Submissions = submission._id as mongoose.Types.ObjectId;
  }

  // Nếu cả 2 đã nộp → tính kết quả trận
  if (match.player2Submissions && match.player1Submissions) {
    // Lấy tất cả submission của match, sắp xếp: điểm cao → thời gian thấp → bộ nhớ thấp
    const submissions = await submissionModel
      .find({ match: matchId })
      .sort({ grade: -1, executionTime: 1, memoryUsage: 1, timeSubmission: 1 });
    const s1 = submissions[0];
    const s2 = submissions[1];
    let winner, loser;

    // Xác định winner/loser dựa theo status Accepted
    if (s1.status !== "Accepted" && s2.status !== "Accepted") {
      winner = null; // Cả 2 đều sai → hòa
      loser = null;
    } else if (s1.status === "Accepted" && s2.status !== "Accepted") {
      winner = s1.user;
      loser = s2.user;
    } else if (s1.status !== "Accepted" && s2.status === "Accepted") {
      winner = s2.user;
      loser = s1.user;
    } else {
      winner = s1.user; // Cả 2 đúng → người có điểm/thời gian tốt hơn (s1) thắng
      loser = s2.user;
    }

    match.winner = winner;
    // Cộng 100 Elo cho winner
    await userModel.updateOne({ _id: winner }, { $inc: { elo: 100 } });
    // Trừ 100 Elo cho loser (không để dưới 0)
    const loserDetail = await userModel.findById(loser);
    if (loserDetail) {
      if (loserDetail?.elo > 100) {
        loserDetail.elo = loserDetail.elo - 100;
      } else {
        loserDetail.elo = 0; // Elo tối thiểu là 0
      }
      await loserDetail.save();
    }
    match.status = "Completed";
    // Thông báo kết thúc match cho cả 2 người
    io.to(matchId).emit("finish_match", {
      matchId: matchId,
    });
  } else {
    // Chỉ có 1 người nộp → thông báo cho đối thủ biết
    console.log("competitor_submission");
    socket.to(matchId).emit("competitor_submission", submission);
  }
  await match.save();
  // Unlock: xóa khỏi map sau khi xử lý xong
  matchSumission.delete(matchId);
};

/**
 * Handler cho các sự kiện Socket liên quan đến trạng thái trận đấu Online Match
 * Bao gồm: accept_match, cancelMatch, reject_match, submit_match
 */
function statusMatch(socket: Socket, io: Server) {
  /**
   * Sự kiện: player chấp nhận trận
   * - Player đầu tiên accept → lưu vào match.player1
   * - Player thứ 2 accept → lưu vào match.player2, thiết lập thời gian kết thúc (10 phút)
   *   → emit "start_match" cho cả 2 player
   *   → đặt timer: sau 10 phút emit "match_ended" nếu chưa kết thúc
   */
  socket.on("accept_match", async (data) => {
    const userId = socket.user._id;
    const { matchId, roomId } = data;
    const match = await matchModel.findById(matchId);
    if (match === null) {
      socket.send({ sucess: false, message: "Dont find the match" });
      return;
    }
    if (match.player1 === null) {
      match.player1 = userId; // Người đầu tiên accept
    } else {
      const period = 10 * 60 * 1000; // 10 phút (ms)
      const endTime = new Date(Date.now() + period);
      match.player2 = userId;
      match.endedAt = endTime;
      console.log("debug1");

      // Thông báo bắt đầu trận cho cả 2 người
      io.to(roomId).emit("start_match", {
        matchId,
        roomId,
        success: true,
        endTime: endTime,
      });
      console.log("debug2");

      // Đặt timer: sau 10 phút → emit "match_ended" để buộc nộp bài
      const timer = setTimeout(() => {
        console.log("calll  me");
        io.to(matchId).emit("match_ended", { matchId });
        matches.delete(matchId);
      }, period);
      matches.set(matchId, timer);
    }
    await match.save();
  });

  /**
   * Sự kiện: hủy trận (admin/dev dùng)
   * - Xóa timer countdown của match
   */
  socket.on("cancelMatch", (matchId) => {
    if (matches.has(matchId)) {
      clearTimeout(matches.get(matchId));
      matches.delete(matchId);
    }
  });

  /**
   * Sự kiện: từ chối trận
   * - Xóa match khỏi DB
   * - Emit "reject_match" cho cả 2 người trong room
   */
  socket.on("reject_match", async (data) => {
    const userId = socket.user._id;
    const { matchId, roomId } = data;
    const isDeleted = await matchModel.deleteOne({ _id: matchId });
    if (isDeleted.deletedCount > 0 && isDeleted.acknowledged) {
      io.to(roomId).emit("reject_match", {
        success: true,
        userId,
        matchId,
        roomId,
      });
    }
  });

  /**
   * Sự kiện: nộp bài trong Online Match
   * - Nếu match chưa đang xử lý → gọi submission() ngay
   * - Nếu match đang xử lý (người kia đang nộp) → polling mỗi 100ms đến khi xong
   *   (tránh race condition 2 người nộp cùng lúc)
   */
  socket.on("submit_match", async (data) => {
    try {
      const { matchId, languageId, sourceCode } = data;
      if (!matchSumission.get(matchId)) {
        // Match không bị lock → xử lý ngay
        await submission(matchId, languageId, sourceCode, socket, io);
      } else {
        // Match đang bị lock → chờ unlock rồi xử lý
        let id = setInterval(() => {
          (async () => {
            if (!matchSumission.get(matchId)) {
              await submission(matchId, languageId, sourceCode, socket, io);
              clearInterval(id);
            }
          })();
        }, 100);
      }
    } catch (error) {
      console.log(error);
    } finally {
    }
  });
}

export default statusMatch;
