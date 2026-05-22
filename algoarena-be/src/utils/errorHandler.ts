import { NextFunction, Request, Response } from "express";
import { AppError } from "./AppError";
import sendResponse from "./response";
import { httpCode } from "./httpCode";

/**
 * Middleware xử lý lỗi toàn cục của Express (4 tham số: err, req, res, next)
 * Được đăng ký sau tất cả routes trong index.ts: app.use(errorHandler)
 * 
 * Cách hoạt động:
 * - Nếu lỗi là AppError (lỗi có kiểm soát từ controller) → trả về với status và statusCode tương ứng
 * - Nếu là lỗi không xác định (JavaScript Error) → trả về HTTP 500 Internal Server Error
 * 
 * Dùng sendResponse để đảm bảo format response nhất quán
 */
function errorHandler(err:Error,req:Request,res:Response,next:NextFunction):void {
    if( err instanceof AppError){
        // Lỗi có kiểm soát: trả về đúng status code và message
        return sendResponse(res,err.status,err.message,err.statusCode,err.data)
    }
    // Lỗi không xác định: báo lỗi 500
    sendResponse(res,"error",err.message,httpCode.INTERNAL_SERVER_ERROR)
}

export default errorHandler;