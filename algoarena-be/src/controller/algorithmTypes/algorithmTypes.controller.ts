import { Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";
import algorithmType from "../../model/algorithmType.model";

// Interface định nghĩa kiểu dữ liệu đầu vào cho Algorithm Type
interface AlgorithmTypeInput {
  name: string;
}

/**
 * Controller quản lý các loại thuật toán (Algorithm Types - vd: Sorting, Dynamic Programming...)
 */
class algorithmTypes {
  /**
   * Tạo danh sách các loại thuật toán mới (hỗ trợ tạo hàng loạt)
   * POST /api/v1/algorithm-types
   * Body nhận vào một mảng chứa thông tin các loại thuật toán [{ name: "Sorting" }, ...]
   */
  createalgorithmTypes = expressAsyncHandler(
    async (req: Request, res: Response) => {
      const data: AlgorithmTypeInput[] = req.body;

      // 1. Kiểm tra đầu vào phải là một mảng
      if (!Array.isArray(data)) {
        res.status(400).json({
          status: "error",
          message: "Request must be an array of algorithm types",
        });
        return;
      }

      // 2. Tìm các loại thuật toán đã tồn tại trong DB dựa trên danh sách tên gửi lên
      const existingAlgorithms = await algorithmType.find({
        name: { $in: data.map((item: AlgorithmTypeInput) => item.name) },
      });
      const existingNames = existingAlgorithms.map((algo) => algo.name);

      // 3. Lọc ra những loại thuật toán chưa có trong hệ thống để tránh trùng lặp
      const newAlgorithms = data.filter(
        (item: AlgorithmTypeInput) => !existingNames.includes(item.name)
      );

      // 4. Nếu tất cả đều đã tồn tại, báo lỗi 400
      if (newAlgorithms.length === 0) {
        res.status(400).json({ message: "All algorithm types already exist" });
        return;
      }

      // 5. Thêm hàng loạt các loại thuật toán mới vào cơ sở dữ liệu
      const createdAlgorithms = await algorithmType.insertMany(newAlgorithms);

      res.status(201).json({ status: "success", data: createdAlgorithms });
    }
  );

  /**
   * Lấy toàn bộ danh sách các loại thuật toán đang có trong hệ thống
   * GET /api/v1/algorithm-types
   */
  viewalgorithmTypes = expressAsyncHandler(
    async (req: Request, res: Response) => {
      // Tìm kiếm tất cả bản ghi loại thuật toán trong DB
      const data = await algorithmType.find();
      res.status(200).json({ status: "success", data: data });
    }
  );
}

export default new algorithmTypes();
