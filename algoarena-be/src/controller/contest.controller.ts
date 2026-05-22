import mongoose from "mongoose";
import { Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";
import contestModel from "../model/problem.model";
import testcaseModel from "../model/testcase.model";
import rankModel from "../model/rank.model";
import { httpCode } from "../utils/httpCode";
import { AppError } from "../utils/AppError";
import sendResponse from "../utils/response";

/**
 * Controller quản lý Kỳ thi/Cuộc thi (Contest)
 * Trong DB, Kỳ thi/Cuộc thi thực chất được lưu chung model với Problem nhưng có startDate và endDate
 */
class ContestController {
    /**
     * Tạo kỳ thi mới cùng với danh sách các testcases
     * POST /api/v1/contests
     */
    createContest = expressAsyncHandler(async (req: Request, res: Response) => {
        const { title, description, difficulty = [], testCases = [], startDate, endDate, source_code } = req.body;
        const author = req.user._id;

        // 1. Kiểm tra các trường bắt buộc
        if (!title || !description) {
            throw new AppError("Missing required fields", httpCode.BAD_REQUEST, "error");
        }

        // 2. Xử lý độ khó (difficulty)
        let finalDifficulty = difficulty;
        if (difficulty.length > 0) {
            // Tìm Object ID của các Rank tương ứng từ DB (Bronze, Silver, Gold, Platinum...)
            const rankDocs = await rankModel.find({ name: { $in: difficulty } }).select("_id");
            finalDifficulty = rankDocs.map((rank) => rank._id);
        } else {
            // Mặc định gán cấp độ Bronze nếu không truyền độ khó
            const goldRank = await rankModel.findOne({ name: "Brozen" }).select("_id");
            if (goldRank) {
                finalDifficulty = [goldRank._id];
            }
        }

        // 3. Khởi tạo Contest
        const newContest = await contestModel.create({
            title,
            description,
            difficulty: finalDifficulty,
            author,
            startDate,
            endDate,
            source_code,
            testCases: [],
        });

        // 4. Lưu từng testcase cho contest này
        const savedTestCases = await Promise.all(
            testCases.map(async (test: { input: string; expectedOutput: string }) => {
                const newTestCase = await testcaseModel.create({
                    problem: newContest._id,
                    input: test.input,
                    expectedOutput: test.expectedOutput,
                });
                return newTestCase._id;
            })
        );

        // 5. Cập nhật mảng testCases của contest với ID các testcase vừa tạo
        newContest.testCases = savedTestCases;
        await newContest.save();

        sendResponse(res, "success", "Contest created successfully", httpCode.OK, { contest: newContest });
    });

    /**
     * Lấy danh sách tất cả các kỳ thi có filter theo tiêu đề và độ khó
     * GET /api/v1/contests
     */
    viewAllContests = expressAsyncHandler(async (req: Request, res: Response) => {
        const { title, difficulty } = req.query;

        const query: any = {};

        // Tìm kiếm theo tiêu đề không phân biệt hoa thường
        if (title) {
            query.title = { $regex: title, $options: "i" };
        }

        // Lọc theo độ khó
        if (difficulty) {
            query.difficulty = difficulty;
        }

        query.startDate != null;
        query.endDate != null;

        // Chỉ lấy các kỳ thi có thời gian kết thúc xác định (để phân biệt với bài tập thường)
        const contests = await contestModel
            .find({ ...query, endDate: { $ne: null } })
            .sort({ createdAt: 1 })
            .select("title description difficulty startDate endDate source_code")
            .populate("difficulty", "name")
            .populate({
                path: "author",
                select: "username role",
                match: { role: "user" },
            })
            .populate("testCases", "input expectedOutput");

        sendResponse(res, "success", "Contests retrieved successfully", httpCode.OK, { contests });
    });

    /**
     * Lấy danh sách kỳ thi do chính User hiện tại tạo ra
     * GET /api/v1/contests/my-contests
     */
    viewAllMyContests = expressAsyncHandler(async (req: Request, res: Response) => {
        const userId = req.user._id;
        const contests = await contestModel
            .find({ author: userId, endDate: { $ne: null }, startDate: { $ne: null } })
            .sort({ createdAt: -1 })
            .select("title description difficulty startDate endDate source_code")
            .populate("difficulty", "name")
            .populate("testCases", "input expectedOutput");

        sendResponse(res, "success", "Contests của bạn đã được truy xuất thành công", httpCode.OK, { contests });
    });

    /**
     * Lấy 3 kỳ thi mới nhất
     * GET /api/v1/contests/latest
     */
    GetLatestContests = expressAsyncHandler(async (req: Request, res: Response) => {
        const allContests = await contestModel
            .find({ endDate: { $ne: null } })
            .sort({ createdAt: -1 })
            .populate("difficulty", "name")
            .populate({
                path: "author",
                select: "username role",
                match: { role: "user" },
            });

        const latestContests = allContests.slice(0, 3);

        sendResponse(res, "success", "Latest contests retrieved successfully", httpCode.OK, {
            contests: latestContests,
        });
    });

    /**
     * Xem thông tin chi tiết của một kỳ thi
     * GET /api/v1/contests/:id
     */
    viewContestDetail = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const contest = await contestModel
            .findById(id)
            .populate("difficulty", "name")
            .populate("author", "username")
            .populate("testCases", "input expectedOutput");

        if (!contest) {
            throw new AppError("Contest not found", httpCode.NOT_FOUND, "error");
        }

        sendResponse(res, "success", "Contest details retrieved", httpCode.OK, { contest });
    });

    /**
     * Cập nhật thông tin kỳ thi (bao gồm cả việc ghi đè testcases nếu có gửi lên)
     * PUT /api/v1/contests/:id
     */
    updateContest = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;

        const { title, description, difficulty = [], startDate, endDate, source_code, testCases } = req.body;
        const contest = await contestModel.findById(id);
        console.log(difficulty);
        if (!contest) {
            throw new AppError("Contest not found", httpCode.NOT_FOUND, "error");
        }

        // Cập nhật độ khó
        let finalDifficulty = difficulty;
        if (difficulty && difficulty.length > 0) {
            const rankDocs = await rankModel.find({ _id: { $in: difficulty } }).select("_id");
            finalDifficulty = rankDocs.length > 0 ? rankDocs.map((rank) => rank._id) : contest.difficulty;
        }

        // Cập nhật và ghi đè testcases (xóa cái cũ, tạo cái mới)
        let formattedTestCases = [];
        if (Array.isArray(testCases) && testCases.length > 0) {
            await testcaseModel.deleteMany({ problem: id });

            formattedTestCases = await Promise.all(
                testCases.map(async (tc) => {
                    const newTestCase = await testcaseModel.create({
                        problem: id,
                        input: tc.input?.trim() || "",
                        expectedOutput: tc.expectedOutput?.trim() || "",
                    });
                    return newTestCase._id;
                })
            );
        } else {
            formattedTestCases = contest.testCases;
        }

        const updates = {
            title: title || contest.title,
            description: description || contest.description,
            difficulty: finalDifficulty,
            startDate: startDate || contest.startDate,
            endDate: endDate || contest.endDate,
            source_code: source_code || contest.source_code,
            testCases: formattedTestCases,
        };

        const updatedContest = await contestModel
            .findByIdAndUpdate(id, updates, { new: true, runValidators: true })
            .populate("difficulty", "name")
            .populate("testCases");

        sendResponse(res, "success", "Contest updated successfully", httpCode.OK, { contest: updatedContest });
    });

    /**
     * Xóa kỳ thi theo ID
     * DELETE /api/v1/contests/:id
     */
    deleteContest = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const contest = await contestModel.findByIdAndDelete(id);

        if (!contest) {
            throw new AppError("Contest not found", httpCode.NOT_FOUND, "error");
        }

        sendResponse(res, "success", "Contest deleted successfully", httpCode.OK, {});
    });
}

export default new ContestController();
