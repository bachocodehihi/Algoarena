import expressAsyncHandler from "express-async-handler";
import { NextFunction, Request, Response } from "express";
import { ObjectId, Schema } from "mongoose";
import jwt from 'jsonwebtoken'
import { TOKEN_KEY } from "../utils/secret";
import { AppError } from "../utils/AppError";
import { httpCode } from "../utils/httpCode";
import userModel from "../model/user.model";

// Kiểu dữ liệu người dùng lấy từ JWT payload
type User = {
  _id:string,
  username: string,
  role:string,
  exp?:string
}

// Mở rộng Express Request interface để thêm thuộc tính user
declare module 'express-serve-static-core' {
  interface Request {
      user: User; 
  }
}

/**
 * Middleware xác thực người dùng qua JWT
 * - Đọc token từ cookie "token"
 * - Giải mã token và gắn thông tin user vào req.user
 * - Nếu token hết hạn hoặc không hợp lệ → throw lỗi 401
 */
export const auth = expressAsyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
    const token = req.cookies["token"]
    console.log("Token:", req.cookies);
    const decoded = jwt.verify(token,TOKEN_KEY)
    if(!decoded)
      throw new AppError("token was expired",httpCode.UNAUTHORIZED,"error")
    req.user = decoded as User
    next()
})


/**
 * Middleware kiểm tra quyền Admin
 * PHẢI dùng SAU middleware auth (auth → admin → handler)
 * Ví dụ: router.post('/abc', auth, admin, handler)
 * - Tìm user trong DB theo ID từ req.user
 * - Nếu role không phải 'admin' → throw lỗi 401
 */
export const admin = expressAsyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
  const userId = req.user._id
  const user = await userModel.findById(userId)
  if(!user)
    throw new AppError("Dont find this user",httpCode.UNAUTHORIZED,"error")
  if(user.role !== 'admin')
    throw new AppError("You are not admin",httpCode.UNAUTHORIZED,"error")
  next()
})

// Middleware xác thực cho Socket (chưa implement)
export const authSocket = expressAsyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
  
})