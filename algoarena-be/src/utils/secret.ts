import dotenv from "dotenv";

// Tải biến môi trường từ file .env vào process.env
dotenv.config();

// Cổng server lắng nghe (vd: 8080)
const PORT = process.env.PORT;

// URL kết nối MongoDB (vd: mongodb://localhost:27017/algoarena)
const URL_DATABASE = process.env.URL_DATABASE ?? "";

// URL của Judge0 API service để chấm bài (vd: https://ce.judge0.com)
const URL_JUDGE0 = process.env.URL_JUDGE0 ?? "";

// Secret key để ký JWT token (cần giữ bí mật tuyệt đối)
const TOKEN_KEY = process.env.TOKEN_KEY ?? "";

// Email Gmail dùng để gửi email đặt lại mật khẩu
const EMAIL_USER = process.env.EMAIL_USER ?? "";

// App password của Gmail (dùng với 2FA)
const EMAIL_PASS = process.env.EMAIL_PASS ?? "";

// API key của Gemini AI (dùng cho chatbot gợi ý code)
const AIKEY = process.env.AIKEY ?? "";

export {
  PORT,
  URL_DATABASE,
  URL_JUDGE0,
  TOKEN_KEY,
  EMAIL_USER,
  EMAIL_PASS,
  AIKEY,
};
