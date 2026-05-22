import { status } from "./response";

/**
 * Lớp lỗi tuỳ chỉnh của ứng dụng (extends Error chuẩn của Node.js)
 * Dùng để throw lỗi với đầy đủ thông tin: message, HTTP status code, trạng thái, và data kèm theo
 * 
 * Cách dùng:
 *   throw new AppError("Not found", 404, "error")
 *   throw new AppError("Wrong answer", 200, "warning", { testcase, result })
 * 
 * Được bắt bởi errorHandler middleware và sendResponse với đúng HTTP code
 */
class AppError extends Error{
    public readonly statusCode: number  // HTTP status code (200, 400, 401, 404, 500...)
    public readonly status: status      // Trạng thái: "success" | "error" | "warning"
    public readonly data:any           // Dữ liệu bổ sung kèm theo lỗi (vd: testcase sai)


    constructor(message: string, statusCode: number, status:status, data?:any) {
        super(message);
        this.statusCode = statusCode;
        this.status = status
        if(data){
            this.data = data
        }
    }
}

export {AppError}