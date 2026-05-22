import { Response } from "express";
import { httpCode } from "./httpCode";

// Kiểu trạng thái response được phép
export type status = "success" | "error" | "warning"

// Interface chuẩn cho mọi response của API
interface IResponse{
    status: status;   // Trạng thái: success / error / warning
    message: string;  // Thông điệp mô tả
    data?: any;       // Dữ liệu trả về (tùy chọn)
}

/**
 * Hàm gửi response chuẩn hóa cho tất cả API endpoint
 * Đảm bảo format response nhất quán trên toàn dự án:
 * { status, message, data }
 * 
 * @param res       - Express Response object
 * @param status    - Trạng thái: "success" | "error" | "warning"
 * @param message   - Thông điệp mô tả kết quả
 * @param httpCode  - HTTP status code (200, 400, 401, 404, 500...)
 * @param data      - Dữ liệu trả về (không bắt buộc)
 */
export default function sendResponse(res:Response,status:status, message:string,httpCode:httpCode,data?:any):void {
    const response: IResponse = { status, message, data };
    res.status(httpCode).json(response)
}