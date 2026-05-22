import { AIKEY } from "../utils/secret";
import { httpCode } from "../utils/httpCode";
import sendResponse from "../utils/response";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";

/**
 * Controller xử lý chatbot AI hỗ trợ lập trình
 * Sử dụng thư viện @google/generative-ai kết nối với model Gemini
 * POST /api/v1/ai/chatbot
 */
const chatbot = expressAsyncHandler(async (req: Request, res: Response) => {
    // Khởi tạo Gemini AI client với API Key từ biến môi trường
    const genAI = new GoogleGenerativeAI(AIKEY);
    const text = req.body.text; // Câu hỏi hoặc đoạn code cần giải thích từ client

    // Gọi model Gemini 2.5 Flash để sinh nội dung phản hồi nhanh chóng
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    let result = await model.generateContent([text]);

    // Trả kết quả sinh từ AI về cho client
    sendResponse(res, "success", "take success", httpCode.OK, result);
});

export { chatbot };
