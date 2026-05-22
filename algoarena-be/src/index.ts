import express, { NextFunction, Request, Response } from "express";
import morgan from "morgan";
import bodyParser from "body-parser";
import { PORT, TOKEN_KEY } from "./utils/secret";
import cors from "cors";
import path from "path";
import logger from "./utils/logger";
import connectDB from "./database";
import router from "./routes/index.routes";
import errorHandler from "./utils/errorHandler";
import http from "http";
import { Server } from "socket.io";
import socketApp from "./socket";
import { Socket } from "dgram";
import { ObjectId } from "mongoose";
import { AppError } from "./utils/AppError";
import { httpCode } from "./utils/httpCode";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import connection from "./database/database";
import problemModel from "./model/problem.model";
import rankController from "./controller/rank.controller";

// ========================= Khởi tạo ứng dụng Express =========================
const app = express();

// Cho phép CORS từ frontend (http://localhost:3000), bật gửi cookie
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// Tạo HTTP server từ Express (cần thiết để tích hợp Socket.IO)
const server = http.createServer(app);

// Khởi tạo Socket.IO server, cho phép kết nối từ frontend
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    credentials: true,
  },
});

// Mở rộng kiểu Socket để thêm thuộc tính user (thông tin người dùng sau khi xác thực)
declare module "socket.io" {
  interface Socket {
    user?: any;
  }
}

// Đăng ký tất cả socket event handlers (findMatch, roomBattle, chatInMatch...)
socketApp(io);

// ========================= Middleware =========================
app.use(morgan("dev"));                                        // Log HTTP request ra console
app.use(express.static(path.join(__dirname, "public")));       // Serve file tĩnh từ thư mục public
app.use(bodyParser.json({ limit: "10mb" }));                  // Parse JSON body, tối đa 10MB
app.use(bodyParser.urlencoded({ limit: "10mb", extended: true })); // Parse URL-encoded body
app.use(cookieParser());                                       // Parse cookie từ request

// Định nghĩa kiểu User cho JWT payload
type User = {
  _id: string;
  username: string;
  role: string;
  exp?: number;
  iat?: number;
};

let index = 0;

// Mở rộng Express Request để thêm thuộc tính io (dùng để emit socket từ controller)
declare global {
  namespace Express {
    interface Request {
      io?: Server;
    }
  }
}

// Gắn io instance vào req để controller có thể dùng socket (vd: emit realtime update)
app.use((req: Request, res: Response, next: NextFunction) => {
  req.io = io;
  next();
});

// ========================= Xác thực Socket.IO =========================
// Middleware kiểm tra JWT trong cookie khi client kết nối Socket.IO
io.use((socket, next) => {
  let cookies: string[] = socket.request.headers.cookie?.split(";") as string[];
  if (!cookies) {
    throw new AppError("Unauthentication", httpCode.UNAUTHORIZED, "error");
  }
  // Tìm cookie có tên chứa "token"
  const cookie = cookies.filter((item) => item.split("=")[0].includes("token"));
  const token = cookie[0].split("=")[1];
  const decoded = jwt.verify(token, TOKEN_KEY);
  console.log("hah");
  if (!decoded) {
    throw new AppError("token was expired", httpCode.UNAUTHORIZED, "error");
  }
  console.log(decoded);

  // Lưu thông tin user đã xác thực vào socket để dùng trong event handler
  socket.user = decoded;
  index++;
  if (socket.user) next();
});

// ========================= Khởi động ứng dụng =========================
connectDB(); // Kết nối MongoDB

router(app); // Đăng ký tất cả REST API routes

app.use(errorHandler); // Middleware xử lý lỗi toàn cục

// Log mỗi HTTP request (chạy sau router)
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info(`HTTP ${req.method} ${req.url}`);
  next();
});

// Lắng nghe cổng PORT (lấy từ biến môi trường)
server.listen(PORT, () => {
  console.log("listening on port: ", PORT);
  logger.info("listening on port: " + PORT);
});
