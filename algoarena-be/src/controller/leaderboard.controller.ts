import { Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";
import Leaderboard from "../model/leaderboard.model";
import sendResponse from "../utils/response";
import { httpCode } from "../utils/httpCode";

/**
 * Controller quản lý bảng xếp hạng (Leaderboard) cho từng bài toán
 */
class LeaderboardSController{
    /**
     * Lấy danh sách xếp hạng của một bài toán cụ thể
     * GET /api/v1/leaderboard/:problemId
     * 
     * Sắp xếp kết quả theo các tiêu chí:
     * 1. Điểm số (score) giảm dần
     * 2. Thời gian chạy (time) tăng dần
     * 3. Bộ nhớ tiêu thụ (memory) tăng dần
     * 4. Số lần thử (attempts) tăng dần
     */
    get = expressAsyncHandler(async(req: Request,res:Response)=>{
        const {problemId} = req.params
        
        // Tìm kiếm các bản ghi của bài toán và populate thông tin người dùng
        const leaderboard = await Leaderboard.find({problem:problemId})
            .sort({ score: -1, time: 1, memory: 1, attempts: 1 })
            .populate("user");
            
        sendResponse(res,"success","Get leaderboard successfully",httpCode.OK,leaderboard)
    })
}

export default new LeaderboardSController();