import expressAsyncHandler from "express-async-handler";
import problemModel from "../model/problem.model";
import { AppError } from "../utils/AppError";
import { httpCode } from "../utils/httpCode";
import sendResponse from "../utils/response";
import { Request, Response } from "express";
import matchModel from "../model/match.model";

/**
 * Controller xử lý các logic liên quan đến Online Match 1v1
 */
class MatchController{
    /**
     * Lấy thông tin chi tiết của bài tập trong trận đấu
     * GET /api/v1/match/problem/:id
     */
    getProblem = expressAsyncHandler(async (req: Request, res: Response) => {
        const matchId = req.params.id;
        
        // Tìm trận đấu và lấy ID bài tập cùng với trạng thái trận đấu
        const match = await matchModel.findById(matchId).select("problems status")
        const problemId = match?.problems
        if (!problemId) {
          throw new AppError("Problem id is empty", httpCode.FORBIDDEN, "warning");
        }

        // Lấy thông tin tiêu đề, mô tả và độ khó của bài tập
        const problem = await problemModel
          .findById(problemId)
          .select("title description difficulty");
        if (!problem)
          throw new AppError(
            "Not found the problem",
            httpCode.FORBIDDEN,
            "warning"
          );
        
        let data:any = {...problem}
        data = data._doc
        // Gắn thêm trạng thái trận đấu (ongoing, finished...) để frontend xử lý UI
        data.matchStatus = match.status

        sendResponse(res, "success", "successfully", httpCode.OK, data);
      });

      /**
       * Lấy kết quả cuối cùng của trận đấu (dùng sau khi trận đấu kết thúc)
       * GET /api/v1/match/result/:matchId
       * Populate đầy đủ thông tin của 2 đối thủ và các bài nộp (submissions) của họ
       */
      getResult = expressAsyncHandler(async(req: Request, res: Response)=>{
        const matchId = req.params.matchId
        const match = await matchModel.findById(matchId).populate(["player1","player2","player1Submissions","player2Submissions"])
        console.log(match);
        
        sendResponse(res, "success", "successfully", httpCode.OK,match);
      })
      
      /**
       * Chỉ lấy ID bài tập của một trận đấu cụ thể
       * POST /api/v1/match/get-problem-id
       */
      getProblemId = expressAsyncHandler(async(req:Request,res:Response)=>{
        const {matchId} = req.body
        const match = await matchModel.findById(matchId).select("problems")
        sendResponse(res,"success","success",httpCode.OK,
          match?.problems
        )
      })

}

export default new MatchController()
