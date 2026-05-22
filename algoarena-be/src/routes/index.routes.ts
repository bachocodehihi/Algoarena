import { Application } from "express";
import userRouter from "./user.routes";
import submissionRouter from "./submission.routes";
import leaderboardRouter from "./leadboard.routes";
import problemRoutes from "./problems.routes";
import contestRoutes from "./contests.routes";
import matchRoutes from "./match.routes";
import room from "./room.routes";
import discussion from "./discussion.routes";
import algorithmTypes from "./algorithmTypes.routes";
import rankRouter from "./rank.routes";

/**
 * Đăng ký tất cả REST API routes vào ứng dụng Express
 * Prefix /api/v1/ cho tất cả routes
 * 
 * Danh sách routes:
 * - /api/v1/problems      → Quản lý bài tập (CRUD, xem bài)
 * - /api/v1/user          → Xác thực & quản lý người dùng (login, register, profile)
 * - /api/v1/submission    → Nộp bài, chạy thử, xem lịch sử
 * - /api/v1/leaderboard   → Bảng xếp hạng theo bài tập
 * - /api/v1/contest       → Quản lý cuộc thi
 * - /api/v1/match         → Quản lý trận đấu Online Match
 * - /api/v1/rooms         → Quản lý phòng Room Battle
 * - /api/v1/rank          → Quản lý rank (Bronze, Silver, Gold, Platinum)
 * - /api/v1/discussion    → Diễn đàn thảo luận
 * - /api/v1/algorithmTypes → Loại thuật toán
 */
function router(app: Application) {
  app.use("/api/v1/problems", problemRoutes);
  app.use("/api/v1/user", userRouter);
  app.use("/api/v1/submission", submissionRouter);
  app.use("/api/v1/leaderboard", leaderboardRouter);
  app.use("/api/v1/contest", contestRoutes);
  app.use("/api/v1/match", matchRoutes);
  app.use("/api/v1/rooms", room);
  app.use("/api/v1/rank", rankRouter);
  app.use("/api/v1/discussion", discussion);
  app.use("/api/v1/algorithmTypes", algorithmTypes);
}

export default router;
