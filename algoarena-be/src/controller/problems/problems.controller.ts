import { Request, Response, NextFunction } from "express";
import expressAsyncHandler from "express-async-handler";
import problemModel from "../../model/problem.model";
import testcaseModel from "../../model/testcase.model";
import RankModel from "../../model/rank.model";
import mongoose, { Types } from "mongoose";
import { AppError } from "../../utils/AppError";
import { httpCode } from "../../utils/httpCode";
import sendResponse from "../../utils/response";
import algorithmType from "../../model/algorithmType.model";
import Leaderboard from "../../model/leaderboard.model";

// Interface định nghĩa cấu trúc dữ liệu đầu vào của Test Case
interface TestCaseInput {
  input: string;
  expectedOutput: string;
}

/**
 * Controller quản lý các bài toán (Problems) trong hệ thống
 */
class Problems {
  /**
   * Tạo bài toán mới kèm theo các testcases, độ khó (difficulty) và loại thuật toán (algorithmTypes)
   * POST /api/v1/problems
   */
  CreateProblems = expressAsyncHandler(async (req: Request, res: Response) => {
    console.log("CreateProblems function is running...");

    const {
      title,
      description,
      difficulty = [],
      algorithmTypes = [],
      testCases = [],
      timeout = 5000,
      startDate = new Date(),
      endDate,
      source_code,
    } = req.body;

    // Lấy 'author' (người tạo) từ req.user nếu người dùng đã xác thực
    const author = req.user ? req.user._id : undefined;

    console.log("Request body:", req.body);

    // 1. Kiểm tra các trường bắt buộc
    const requiredFields = ["title", "description"];
    const missingFields = requiredFields.filter((field) => !req.body[field]);
    if (missingFields.length > 0) {
      return sendResponse(
        res,
        "error",
        `Thiếu các trường bắt buộc: ${missingFields.join(", ")}`,
        httpCode.BAD_REQUEST,
        {}
      );
    }

    // 2. Validate độ khó truyền lên
    const validRankNames = ["Bronze", "Silver", "Gold", "Platinum"];
    const invalidRanks = difficulty.filter(
      (rank: string) => !validRankNames.includes(rank)
    );

    if (invalidRanks.length > 0) {
      return sendResponse(
        res,
        "error",
        `Các rank không hợp lệ: ${invalidRanks.join(
          ", "
        )}. Sử dụng một trong các rank: ${validRankNames.join(", ")}`,
        httpCode.BAD_REQUEST,
        {}
      );
    }

    // 3. Tìm Object ID của các Rank trong DB
    const validRanks = await RankModel.find({ name: { $in: difficulty } });
    console.log("Difficulty nhận được:", difficulty);
    console.log("Ranks tìm thấy:", validRanks);

    if (validRanks.length !== difficulty.length) {
      return sendResponse(
        res,
        "error",
        "Không tìm thấy đủ các rank trong database. Vui lòng chạy API createRanks trước.",
        httpCode.BAD_REQUEST,
        {}
      );
    }

    // 4. Tìm Object ID các loại thuật toán (Algorithm Types) trong DB
    const algorithmIds = await algorithmType
      .find({ name: { $in: algorithmTypes } })
      .select("_id")
      .then((algorithms) => algorithms.map((algo) => algo._id));

    if (algorithmIds.length !== algorithmTypes.length) {
      return sendResponse(
        res,
        "error",
        "Không tìm thấy thuật toán. Vui lòng kiểm tra lại.",
        httpCode.BAD_REQUEST,
        {}
      );
    }

    // 5. Validate định dạng của các Test Cases
    if (testCases.length > 0) {
      console.log(testCases);
      
      const invalidTestCases = testCases.filter(
        (testCase: TestCaseInput) =>
          testCase.input === undefined  ||
          testCase.expectedOutput === undefined
      );

      console.log("invalid", invalidTestCases);
      

      if (invalidTestCases.length > 0) {
        res.status(400).json({
          message: "Invalid test cases",
          details: "Each test case must have both input and expectedOutput",
        });
        return;
      }
    }

    // 6. Tạo bài toán mới trong cơ sở dữ liệu
    const newProblem = await problemModel.create({
      title,
      description,
      difficulty: validRanks.map((rank) => rank._id),
      algorithmTypes: algorithmIds,
      author,
      testCases: [],
      timeout,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: null,
      source_code,
    });

    // 7. Tạo và lưu hàng loạt các Test Cases liên kết với bài toán vừa tạo
    const savedTestCases = await Promise.all(
      testCases.map((test: TestCaseInput) =>
        new testcaseModel({
          problem: newProblem._id,
          input: test.input,
          expectedOutput: test.expectedOutput,
        }).save()
      )
    );
    
    // Gán danh sách ID các testcases vào problem và lưu lại
    newProblem.testCases = savedTestCases.map((test) => test._id);
    await newProblem.save();
    
    const populatedProblem = await problemModel
      .findById(newProblem._id)
      .populate("difficulty", "name")
      .populate("author")
      .populate("testCases", "input")
      .populate("algorithmTypes", "name");

    sendResponse(res, "success", "Problem created successfully", httpCode.OK, {
      problem: populatedProblem,
    });
  });

  /**
   * Lấy danh sách tất cả các bài toán thường (luyện tập) kèm theo trạng thái đã làm xong chưa (isSolved)
   * GET /api/v1/problems
   */
  ViewAllProblems = expressAsyncHandler(
    async (req: Request, res: Response) => {
      try {
        const { page = 1, limit = 10, difficulty, title, userId } = req.query;

        // Chỉ lấy các bài toán luyện tập thường (không thuộc Contest, endDate = null)
        const filter: any = { endDate: null };
        if (difficulty) filter.difficulty = difficulty;
        if (title) filter.title = { $regex: title as string, $options: "i" };

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        // Lấy lịch sử giải bài của user từ bảng Leaderboard để kiểm tra trạng thái solved
        let solvedProblems: string[] = [];
        if (userId) {
          const history = await Leaderboard.find({ user: userId }).select("problem").lean();
          solvedProblems = history.map((item) => item.problem.toString());
        }

        // Lấy danh sách bài toán
        const problems = await problemModel
          .find(filter)
          .select("title description difficulty author createdAt")
          .populate("difficulty", "name")
          .populate("algorithmTypes", "name")
          .populate("author", "username")
          .populate("testCases", "input expectedOutput")
          .sort({ createdAt: -1 })
          .lean();

        // Gắn cờ isSolved = true nếu bài toán này nằm trong lịch sử giải của user
        const problemsWithStatus = problems.map((problem) => ({
          ...problem,
          isSolved: solvedProblems.includes(problem._id.toString()),
        }));

        const total = await problemModel.countDocuments(filter);

        res.status(200).json({
          userId:userId,
          success: true,
          message: "Problems retrieved successfully",
          problems: problemsWithStatus,
          pagination: {
            currentPage: pageNumber,
            totalPages: Math.ceil(total / limitNumber),
            totalProblems: total,
          },
        });
      } catch (error) {
        console.error("Error retrieving problems:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  /**
   * Xem chi tiết một bài toán cụ thể theo ID
   * GET /api/v1/problems/:id
   */
  ViewOneProblems = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { id } = req.params;

        // Validate định dạng ObjectId của MongoDB
        if (!Types.ObjectId.isValid(id)) {
          res.status(400).json({
            success: false,
            message: "ID bài toán không hợp lệ",
          });
          return;
        }

        const problem = await problemModel
          .findById(id)
          .select(
            "_id title description difficulty author createdAt timeout startDate endDate testCases"
          )
          .populate("difficulty", "name")
          .populate("algorithmTypes", "name")
          .populate("author", "username")
          .populate("testCases");

        if (!problem) {
          res.status(404).json({
            success: false,
            message: "Không tìm thấy bài toán",
          });
          return;
        }

        res.status(200).json({
          success: true,
          message: "Lấy thông tin bài toán thành công",
          problem: {
            _id: problem._id,
            title: problem.title,
            description: problem.description,
            difficulty: problem.difficulty,
            author: problem.author,
            createdAt: problem.createdAt,
            timeout: problem.timeout,
            startDate: problem.startDate,
            endDate: problem.endDate,
            testCases: problem.testCases,
          },
        });
      } catch (error) {
        console.error("Error retrieving problem:", error);
        res.status(500).json({
          success: false,
          message: "Lỗi server",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  /**
   * Cập nhật thông tin bài toán và ghi đè test cases mới nếu được gửi lên
   * PUT /api/v1/problems/:id
   */
  UpdateProblem = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { id } = req.params;
        const updateData = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
          res.status(400).json({ message: "Invalid problem ID" });
          return;
        }

        // Tách biệt test cases, author, createdAt để tránh cập nhật trực tiếp trái phép
        const { testCases, author, createdAt, ...allowedUpdates } = updateData;

        const updatedProblem = await problemModel
          .findByIdAndUpdate(id, allowedUpdates, {
            new: true,
            runValidators: true,
          })
          .populate("difficulty")
          .populate("algorithmTypes")
          .populate("author");

        if (!updatedProblem) {
          res.status(404).json({ message: "Problem not found" });
          return;
        }

        // Nếu có cập nhật testcases, xóa các testcase cũ liên kết và tạo mới hoàn toàn
        if (testCases && testCases.length > 0) {
          await testcaseModel.deleteMany({ problem: id });

          const savedTestCases = await Promise.all(
            testCases.map(async (test: TestCaseInput) => {
              const newTestCase = new testcaseModel({
                problem: id,
                input: test.input,
                expectedOutput: test.expectedOutput,
              });
              return await newTestCase.save();
            })
          );

          updatedProblem.testCases = savedTestCases.map((test) => test._id);
          await updatedProblem.save();
        }

        res.status(200).json({
          message: "Problem updated successfully",
          problem: updatedProblem,
        });
      } catch (error) {
        console.error("Error updating problem:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  /**
   * Xóa một bài toán khỏi DB và đồng thời xóa toàn bộ test cases liên kết
   * DELETE /api/v1/problems/:id
   */
  DeleteProblem = expressAsyncHandler(
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
          res.status(400).json({ message: "Invalid problem ID" });
          return;
        }

        const deletedProblem = await problemModel
          .findByIdAndDelete(id)
          .populate("difficulty")
          .populate("author");

        if (!deletedProblem) {
          res.status(404).json({ message: "Problem not found" });
          return;
        }

        // Xóa tất cả các test cases của bài toán này
        await testcaseModel.deleteMany({ problem: id });

        res.status(200).json({
          message: "Problem deleted successfully",
          problem: deletedProblem,
        });
      } catch (error) {
        console.error("Error deleting problem:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  /**
   * Lấy thông tin cơ bản của bài toán (tiêu đề, mô tả, độ khó) để hiển thị nhanh
   * GET /api/v1/problems/basic/:id
   */
  get = expressAsyncHandler(async (req: Request, res: Response) => {
    const problemId = req.params.id;
    if (!problemId) {
      throw new AppError("Problem id is empty", httpCode.FORBIDDEN, "warning");
    }
    const problem = await problemModel
      .findById(problemId)
      .select("title description difficulty");
    if (!problem)
      throw new AppError(
        "Not found the problem",
        httpCode.FORBIDDEN,
        "warning"
      );
    sendResponse(res, "success", "successfully", httpCode.OK, problem);
  });

  // Chọn ngẫu nhiên một bài toán (chưa cài đặt chi tiết)
  RandomProblems = expressAsyncHandler(async (req, res) => {
    console.log("abc");
  });
}

export default new Problems();
