import { Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";
import sendResponse from "../utils/response";
import { httpCode } from "../utils/httpCode";
import { AppError } from "../utils/AppError";
import userModel, { IUser } from "../model/user.model";
import problemModel from "../model/problem.model";
import testcaseModel from "../model/testcase.model";
import { registerService, loginService } from "../service/user.service";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { EMAIL_USER, EMAIL_PASS, TOKEN_KEY } from "../utils/secret";
import crypto from "crypto";
import rankModel from "../model/rank.model";
import Leaderboard from "../model/leaderboard.model";
import submissionModel from "../model/submission.model";

/**
 * API test: Tạo dữ liệu mẫu (user, problem, testcase) — chỉ dùng khi dev/test
 * GET /api/v1/user/test
 */
export const getUser = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const user = await userModel.create({
      username: "admin",
      password: "testpass",
      role: "admin",
    });
    const data = await problemModel.create({
      title: "test problem",
      description: "test problem description",
      author: user._id,
    });

    const testcase = await testcaseModel.create({
      problem: data._id,
      input: "test input",
      expectedOutput: "test output",
    });
    sendResponse(res, "success", "get user success", httpCode.OK, {
      data,
      testcase,
    });
  }
);

/**
 * Đăng ký tài khoản mới (POST /api/v1/user/register)
 * Validation:
 * - Kiểm tra đầy đủ các field: username, email, password, repeatPassword
 * - Email đúng định dạng (regex)
 * - Password ≥ 6 ký tự, có chữ và số
 * - Password và repeatPassword phải khớp
 * → Gọi registerService để tạo user trong DB
 */
export const register = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { username, email, password, repeatPassword } = req.body;

    if (!username || !email || !password || !repeatPassword) {
      throw new AppError(
        "Missing required fields",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    // Kiểm tra email có đúng định dạng hay không
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      throw new AppError("Invalid email format", httpCode.BAD_REQUEST, "error");
    }

    // Kiểm tra mật khẩu có đủ mạnh hay không (≥6 ký tự, có chữ và số)
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;
    if (!passwordRegex.test(password)) {
      throw new AppError(
        "Password must be at least 6 characters long and contain at least one letter and one number",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    if (password !== repeatPassword) {
      throw new AppError(
        "Passwords do not match",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    // Gọi service đăng ký và tạo token
    const token = await registerService(username, email, password);
    if (!token) {
      throw new AppError(
        "Failed to generate token",
        httpCode.INTERNAL_SERVER_ERROR,
        "error"
      );
    }

    sendResponse(res, "success", "Register successfully", httpCode.OK);
  }
);

/**
 * Đăng nhập (POST /api/v1/user/login)
 * - Validate email + password có đầy đủ không
 * - Gọi loginService để kiểm tra credentials
 * - Nếu hợp lệ → set cookie "token" (httpOnly) và trả về thông tin user
 */
export const login = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError(
        "Missing required fields",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    const { token, user } = await loginService(email, password);
    if (!token) {
      throw new AppError(
        "Invalid username or password",
        httpCode.UNAUTHORIZED,
        "error"
      );
    }
    // Set JWT token vào cookie httpOnly (không đọc được từ JavaScript phía client)
    res.cookie("token", token, {
      secure: false,
      httpOnly: true,
      sameSite: "lax",
    });
    sendResponse(res, "success", "Login successfully", httpCode.OK, user);
  }
);

/**
 * Đổi mật khẩu (POST /api/v1/user/change-password)
 * Yêu cầu: đã đăng nhập (middleware auth)
 * - Validate oldPassword, newPassword, confirmPassword
 * - Kiểm tra format mật khẩu mới
 * - So sánh oldPassword với hash trong DB (user.comparePassword)
 * - Cập nhật mật khẩu mới (hash tự động trong model)
 */
export const changePassword = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmPassword) {
      throw new AppError(
        "Vui lòng điền đầy đủ thông tin",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    if (newPassword !== confirmPassword) {
      throw new AppError(
        "Mật khẩu mới không khớp",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    // Kiểm tra định dạng mật khẩu mới (ít nhất 6 ký tự, chứa chữ và số)
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;
    if (!passwordRegex.test(newPassword)) {
      throw new AppError(
        "Mật khẩu phải có ít nhất 6 ký tự, bao gồm chữ và số",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    console.log("User from auth middleware:", req.user);
    const user = await userModel.findById(req.user._id);

    if (!user) {
      throw new AppError(
        "Người dùng không tồn tại",
        httpCode.NOT_FOUND,
        "error"
      );
    }

    // So sánh mật khẩu cũ với hash lưu trong DB
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      throw new AppError(
        "Mật khẩu cũ không chính xác",
        httpCode.UNAUTHORIZED,
        "error"
      );
    }

    user.password = newPassword;
    await user.save(); // Model tự hash mật khẩu mới trước khi lưu

    sendResponse(res, "success", "Đổi mật khẩu thành công", httpCode.OK);
  }
);

/**
 * Quên mật khẩu (POST /api/v1/user/forgot-password)
 * - Tìm user theo email
 * - Tạo token ngẫu nhiên (crypto.randomBytes) có hiệu lực 15 phút
 * - Lưu token vào DB (resetPasswordToken, resetPasswordExpires)
 * - Gửi email chứa link reset qua Nodemailer (Gmail)
 */
export const forgotPassword = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { email } = req.body;

    const user = await userModel.findOne({ email });
    if (!user) {
      throw new AppError("Email không tồn tại", httpCode.NOT_FOUND, "error");
    }

    // Tạo token bảo mật ngẫu nhiên 32 bytes
    const token = crypto.randomBytes(32).toString("hex");
    const resetLink = `http://localhost:3000/account/password/${token}/reset`;

    // Lưu token và thời gian hết hạn (15 phút) vào DB
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    // Cấu hình transporter Nodemailer (Gmail)
    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });

    // Template email HTML với button và link reset
    const mailOptions = {
      from: {
        name: "CodeWars",
        address: EMAIL_USER,
      },
      to: user.email,
      subject: "Reset your password CodeWars",
      html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Reset Your Password</title>
                <style>
                body {
                    font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                    margin: 0;
                    padding: 0;
                    background-color: #f3f4f6;
                    color: #374151;
                    line-height: 1.5;
                }
                .container {
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                }
                .card {
                    background-color: #ffffff;
                    border-radius: 0.5rem;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
                    overflow: hidden;
                }
                .header {
                    background-color: #4f46e5;
                    padding: 1.5rem;
                    text-align: center;
                }
                .header-text {
                    color: #ffffff;
                    font-size: 1.5rem;
                    font-weight: 600;
                    margin: 0;
                }
                .content {
                    padding: 1.5rem;
                }
                .text {
                    margin-bottom: 1rem;
                    color: #4b5563;
                }
                .btn {
                    display: inline-block;
                    background-color:rgb(139, 134, 239);
                    color: #ffffff;
                    text-decoration: none;
                    padding: 0.75rem 1.5rem;
                    border-radius: 0.375rem;
                    font-weight: 500;
                    text-align: center;
                    margin: 1rem 0;
                    transition-property: background-color;
                    transition-duration: 150ms;
                }
                .btn:hover {
                    background-color:rgb(87, 84, 118);
                }
                .link-container {
                    margin-top: 1rem;
                    padding: 0.75rem;
                    background-color: #f9fafb;
                    border-radius: 0.375rem;
                    border: 1px solid #e5e7eb;
                    word-break: break-all;
                }
                .footer {
                    margin-top: 1rem;
                    text-align: center;
                    font-size: 0.875rem;
                    color: #6b7280;
                }
                </style>
            </head>
            <body>
                <div class="container">
                <div class="card">
                    <div class="header">
                    <h1 class="header-text">Reset Your Password</h1>
                    </div>
                    <div class="content">
                    <p class="text">Hello,</p>
                    <p class="text">We received a request to reset your password for your CodeWars account. Please click the button below to proceed.</p>
                    
                    <a href="${resetLink}" class="btn">Reset Password</a>
                    
                    <p class="text">If you cannot click the button, please copy and paste the link below into your browser:</p>
                    
                    <div class="link-container">
                        ${resetLink}
                    </div>
                    
                    <p class="text" style="margin-top: 1.5rem; font-size: 0.875rem;">This link will expire in 15 minutes. If you did not request a password reset, please ignore this email.</p>
                    </div>
                </div>
                <div class="footer">
                    <p>&copy; 2025 CodeWars. All rights reserved.</p>
                </div>
                </div>
            </body>
            </html>
            `,
    };
    await transporter.sendMail(mailOptions);

    sendResponse(
      res,
      "success",
      "Link đặt lại mật khẩu đã được gửi qua email",
      httpCode.OK,
      { token }
    );
  }
);

/**
 * Đặt lại mật khẩu qua link email (POST /api/v1/user/reset-password/:token)
 * - Validate token, newPassword, confirmPassword
 * - Tìm user có token hợp lệ và chưa hết hạn
 * - Cập nhật mật khẩu mới, xóa token khỏi DB
 */
export const resetPassword = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { token } = req.params;
    const { newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      throw new AppError("Thiếu thông tin", httpCode.BAD_REQUEST, "error");
    }
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;
    if (!passwordRegex.test(newPassword)) {
      throw new AppError(
        "Mật khẩu phải có ít nhất 6 ký tự, bao gồm chữ và số",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    if (newPassword !== confirmPassword) {
      throw new AppError(
        "Mật khẩu xác nhận không khớp",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    // Tìm user có token hợp lệ và chưa hết hạn ($gt: hiện tại)
    const user = await userModel.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError(
        "Token không hợp lệ hoặc đã hết hạn",
        httpCode.UNAUTHORIZED,
        "error"
      );
    }

    user.password = newPassword;
    // Xóa token và thời gian hết hạn sau khi đã dùng
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    sendResponse(res, "success", "Đặt lại mật khẩu thành công", httpCode.OK);
  }
);

/**
 * Kiểm tra token reset password còn hợp lệ không (GET /api/v1/user/validate-reset-token/:token)
 * Frontend dùng để kiểm tra trước khi hiển thị form đặt mật khẩu mới
 */
export const validateResetToken = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const { token } = req.params;

    if (!token) {
      throw new AppError(
        "Token không được cung cấp",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    const user = await userModel.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError(
        "Token không hợp lệ hoặc đã hết hạn",
        httpCode.UNAUTHORIZED,
        "error"
      );
    }

    sendResponse(res, "success", "Token hợp lệ", httpCode.OK);
  }
);

/**
 * Cập nhật thông tin profile (PATCH /api/v1/user/profile)
 * Cho phép cập nhật: gender, location, birthday, summary
 * - Validate định dạng birthday nếu có
 * - Dùng $set để chỉ update các field được gửi lên (không ghi đè cả document)
 * - Loại bỏ field password khỏi response
 */
export const updateProfile = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user._id;

    if (!userId) {
      throw new AppError(
        "Người dùng chưa đăng nhập",
        httpCode.UNAUTHORIZED,
        "error"
      );
    }

    const { gender, location, birthday, summary } = req.body;

    // Validate định dạng ngày sinh nếu có
    if (birthday && !isValidISODate(birthday)) {
      throw new AppError(
        "Định dạng ngày sinh không hợp lệ",
        httpCode.BAD_REQUEST,
        "error"
      );
    }

    // Chỉ update các field được gửi lên (partial update)
    const updateData: Partial<any> = {};
    if (gender !== undefined) updateData.gender = gender;
    if (location !== undefined) updateData.location = location;
    if (birthday !== undefined) updateData.birthday = new Date(birthday);
    if (summary !== undefined) updateData.summary = summary;

    const updatedUser = await userModel
      .findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true, runValidators: true }
      )
      .select("-password"); // Không trả về password

    if (!updatedUser) {
      throw new AppError(
        "Không tìm thấy người dùng",
        httpCode.NOT_FOUND,
        "error"
      );
    }

    sendResponse(
      res,
      "success",
      "Cập nhật thông tin thành công",
      httpCode.OK,
      updatedUser
    );
  }
);

/**
 * Kiểm tra chuỗi có phải ISO date hợp lệ không
 * Ví dụ: "2000-01-15T00:00:00.000Z" → true
 */
const isValidISODate = (dateString: string): boolean => {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
};

/**
 * Kiểm tra chuỗi định dạng DD/MM/YYYY có hợp lệ không (dự phòng, không dùng chính)
 */
const isValidFormattedDate = (dateString: string): boolean => {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
    return false;
  }
  const [day, month, year] = dateString.split("/").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

/**
 * Lấy thông tin chi tiết 1 user (GET /api/v1/user/:id hoặc /api/v1/user/me)
 * - Nếu có id trong params → lấy theo id
 * - Không thì lấy thông tin người dùng đang đăng nhập (req.user._id)
 */
export const getUserDetail = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = id || req.user?._id || req.user?._id;

  console.log("🔍 Tìm user với ID:", userId);

  const user = await userModel.findById(userId).select("-password");

  if (!user) {
    throw new AppError(
      "Không tìm thấy người dùng",
      httpCode.NOT_FOUND,
      "error"
    );
  }

  sendResponse(
    res,
    "success",
    "Lấy thông tin người dùng thành công",
    httpCode.OK,
    user
  );
});

/**
 * Đăng xuất (POST /api/v1/user/logout)
 * - Xóa cookie "token" khỏi browser
 */
export const logout = expressAsyncHandler(
  async (req: Request, res: Response) => {
    res.clearCookie("token", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    sendResponse(res, "success", "Logout successfully", httpCode.OK);
  }
);

/**
 * Lấy top 10 người dùng có Elo cao nhất (GET /api/v1/user/top)
 * Dùng để hiển thị bảng xếp hạng toàn cầu
 */
export const getTopUsers = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const topUsers = await userModel
      .find({}, { username: 1, email: 1, elo: 1, avtImage: 1, _id: 0 })
      .sort({ elo: -1 })
      .limit(10);

    sendResponse(
      res,
      "success",
      "Top 10 người dùng có ELO cao nhất",
      httpCode.OK,
      { topUsers }
    );
  }
);

/**
 * Lấy thông tin rank hiện tại của user đang đăng nhập (GET /api/v1/user/rank)
 * Tìm rank có minElo <= user.elo <= maxElo
 */
export const getRank = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const user = await userModel.findById(req.user._id);
    const rank = await rankModel.findOne({
      maxElo: { $gte: user?.elo },
      minElo: { $lte: user?.elo },
    });
    sendResponse(res, "success", "get info user", httpCode.OK, rank);
  }
);

/**
 * Thay đổi avatar (PATCH /api/v1/user/avatar)
 * Nhận ảnh dạng base64 từ body, lưu vào field avtImage
 */
export const changeImage = expressAsyncHandler(
  async (req: Request, res: Response) => {
    const file = req.body.image;
    await userModel.updateOne({ _id: req.user._id }, { avtImage: file });
    sendResponse(res, "success", "change image successfully", httpCode.OK);
  }
);

/**
 * Lấy danh sách tất cả users cho dashboard Admin (GET /api/v1/user/dashboard)
 * Có phân trang, tìm kiếm theo username/email
 * Kết quả bao gồm:
 * - Danh sách users kèm số bài đã giải + tổng lần nộp bài
 * - Tổng số bài đã giải của tất cả users
 * - Số user mới trong 15 ngày gần đây
 * - Tổng số user (trừ admin)
 */
export const getAllUsersDashBoard = expressAsyncHandler(
  async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;

      // Tìm kiếm theo username hoặc email (case-insensitive)
      let query = {};
      if (search) {
        query = {
          $or: [
            { username: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        };
      }

      const total = await userModel.countDocuments(query);
      const users = await userModel
        .find(query)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const usersWithHistory = [];
      let totalProblemsSolvedAllUsers = 0;

      // Lấy thêm thống kê cho từng user
      for (const user of users) {
        try {
          const problemCount = await Leaderboard.countDocuments({
            user: user._id,
          });
          const totalSubmit = await submissionModel.countDocuments({
            user: user._id,
          });
          totalProblemsSolvedAllUsers += problemCount;

          usersWithHistory.push({
            ...user.toObject(),
            problemsSolved: problemCount,
            totalSubmit: totalSubmit,
          });
        } catch (innerErr) {
          console.error("Lỗi khi đếm bài user:", user._id, innerErr);
        }
      }

      // Đếm user mới trong 15 ngày gần đây
      const fifteenDaysAgo = new Date();
      fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

      const newUsersLast15Days = await userModel.countDocuments({
        createdAt: { $gte: fifteenDaysAgo },
      });

      const totalUsersExcludingAdmin = await userModel.countDocuments({
        role: { $ne: "admin" },
      });

      const data = {
        users: usersWithHistory,
        totalProblemsSolvedAllUsers,
        newUsersLast15Days,
        totalUsersExcludingAdmin,
      };

      sendResponse(
        res,
        "success",
        "Lấy danh sách người dùng thành công",
        httpCode.OK,
        data
      );
    } catch (err) {
      console.error("❌ Lỗi getAllUsers:", err);
      res.status(500).json({ message: "Lỗi server", error: err });
    }
  }
);

/**
 * Thống kê số lượng user theo rank và tổng lần nộp bài của từng rank (GET /api/v1/user/count-rank)
 * Dùng cho biểu đồ trong dashboard Admin
 * Rank: Bronze (0-999), Silver (1000-1999), Gold (2000-2999), Platinum (3000-3999)
 */
export const countUserRank = expressAsyncHandler(
  async (req: Request, res: Response) => {
    try {
      const defaultRanks = [
        { name: "Bronze", minElo: 0, maxElo: 999, badge: "bronze.png" },
        { name: "Silver", minElo: 1000, maxElo: 1999, badge: "silver.png" },
        { name: "Gold", minElo: 2000, maxElo: 2999, badge: "gold.png" },
        { name: "Platinum", minElo: 3000, maxElo: 3999, badge: "platinum.png" },
      ];

      // Xử lý song song cho tất cả rank
      const result = await Promise.all(
        defaultRanks.map(async (rank) => {
          // Lấy danh sách user thuộc rank này
          const usersInRank = await userModel
            .find({
              elo: { $gte: rank.minElo, $lte: rank.maxElo },
            })
            .select("_id");

          const userIds = usersInRank.map((u) => u._id);

          // Đếm tổng lần nộp bài của tất cả user trong rank này
          const totalSubmit = await submissionModel.countDocuments({
            user: { $in: userIds },
          });

          return {
            rankName: rank.name,
            userCount: usersInRank.length,
            totalSubmit,
          };
        })
      );

      res.status(200).json({
        status: "success",
        message: "Lấy danh sách người dùng theo rank thành công",
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        status: "error",
        message: "Lỗi server",
      });
    }
  }
);
