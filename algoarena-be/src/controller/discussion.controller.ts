import { Request, Response } from "express"
import Discussion from "../model/discussion.model"
import { AppError } from "../utils/AppError"
import { httpCode } from "../utils/httpCode"
import sendResponse from "../utils/response"
import expressAsyncHandler from "express-async-handler"
import Comment from "../model/comment.model"
import { Types } from "mongoose"

/**
 * Controller xử lý các logic liên quan đến Thảo luận (Discussion) và Bình luận (Comment)
 */
class DiscussionController{
    /**
     * Tạo một bài thảo luận mới
     * POST /api/v1/discussion
     */
    post = expressAsyncHandler(async(req:Request,res:Response)=>{
        const {title,content} = req.body
        const {_id} = req.user
        if(!_id)
            throw new AppError("Dont found you in system",httpCode.UNAUTHORIZED,"error")
        if(!title && !content)
            throw new AppError("Discussion must have content or title",httpCode.BAD_REQUEST,"error")
            
        const discussion = await Discussion.create({title,content,author:_id})
        sendResponse(res,"success","Create successfully",httpCode.OK,"discussion")
    })

    /**
     * Lấy toàn bộ danh sách các bài thảo luận (phân trang, tìm kiếm) kèm theo bình luận của từng bài
     * GET /api/v1/discussion
     */
    getAll = expressAsyncHandler(async (req: Request, res: Response) => {
        const search = (req.query.search as string) || "";
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        
        console.log(search);
        
        // Query tìm kiếm theo tiêu đề hoặc nội dung thảo luận
        const query = {
            $or: [
                { title: { $regex: search, $options: "i" } },
                { content: { $regex: search, $options: "i" } }
            ]
        };
    
        const total = await Discussion.countDocuments(query);
    
        // Lấy danh sách bài thảo luận phân trang, sort mới nhất lên đầu
        const discussions = await Discussion.find(query)
            .populate("author", "-password")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        // Lấy kèm theo tất cả các comment tương ứng cho mỗi thảo luận
        const result = [];
        for (const discussion of discussions) {
            const comments = await Comment.find({ discussionId: discussion._id }).sort({ createdAt: -1 });
            result.push({
                ...discussion.toObject(),
                comments,
            });
        }
    
        sendResponse(res, "success", "Fetched successfully", httpCode.OK, {
            total,
            page,
            limit,
            result,
        });
    });
    
    /**
     * Chỉnh sửa bài thảo luận (chỉ tác giả mới được sửa)
     * PUT /api/v1/discussion/:id
     */
    edit = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { title, content } = req.body;
        const { _id } = req.user ;
    
        const discussion = await Discussion.findById(id);
        if (!discussion) {
            throw new AppError("Discussion not found", httpCode.NOT_FOUND, "error");
        }
    
        // Kiểm tra quyền: tác giả phải trùng khớp với người đang đăng nhập
        if (discussion.author.toString() !== _id) {
            throw new AppError("You are not allowed to edit this discussion", httpCode.FORBIDDEN, "error");
        }
    
        if (!title && !content) {
            throw new AppError("Title or content is required to update", httpCode.BAD_REQUEST, "error");
        }
    
        if (title) discussion.title = title;
        if (content) discussion.content = content;
    
        await discussion.save();
    
        sendResponse(res, "success", "Discussion updated successfully", httpCode.OK, discussion);
    });

    /**
     * Xóa bài thảo luận (chỉ tác giả mới được xóa)
     * DELETE /api/v1/discussion/:id
     */
    delete = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { _id } = req.user;
    
        const discussion = await Discussion.findById(id);
        if (!discussion) {
            throw new AppError("Discussion not found", httpCode.NOT_FOUND, "error");
        }
    
        // Kiểm tra quyền
        if (discussion.author.toString() !== _id) {
            throw new AppError("You are not allowed to delete this discussion", httpCode.FORBIDDEN, "error");
        }
    
        await discussion.deleteOne(); 
    
        sendResponse(res, "success", "Discussion deleted successfully", httpCode.OK, null);
    });

    /**
     * Lấy các bài thảo luận do chính người dùng hiện tại tạo ra
     * GET /api/v1/discussion/my-discussions
     */
    getMyDiscussions = expressAsyncHandler(async (req: Request, res: Response) => {
        const { _id } = req.user;
    
        const discussions = await Discussion.find({ author: _id })
            .sort({ createdAt: -1 });

        const result = [];
        for (const discussion of discussions) {
            // Đếm số lượng comment thay vì lấy chi tiết toàn bộ comment để tối ưu hóa hiệu năng
            const comments = await Comment.find({ discussionId: discussion._id }).countDocuments();
    
            result.push({
                ...discussion.toObject(),
                comments
            });
        }
    
        sendResponse(res, "success", "Fetched your discussions successfully", httpCode.OK, result);
    });

    /**
     * Thích/Bỏ thích (Toggle Like/Favourite) bài thảo luận
     * POST /api/v1/discussion/favourite/:id
     */
    toggleFavourite = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { _id } = req.user;
    
        const discussion = await Discussion.findById(id);
        if (!discussion) {
            throw new AppError("Discussion not found", httpCode.NOT_FOUND, "error");
        }
    
        // Kiểm tra xem user hiện tại đã thả tim bài này chưa
        const index = discussion.favourite.findIndex(userId => userId.toString() === _id);
    
        if (index !== -1) {
            // Đã tim => tiến hành bỏ tim
            discussion.favourite.splice(index, 1);
        } else {
            // Chưa tim => tiến hành thêm tim
            discussion.favourite.push(new Types.ObjectId(_id));
        }
    
        await discussion.save();
    
        sendResponse(
            res,
            "success",
            index !== -1 ? "Unliked successfully" : "Liked successfully",
            httpCode.OK,
            {
                favouriteCount: discussion.favourite.length,
                isFavourited: index === -1
            }
        );
    });
    
    /**
     * Bình luận vào bài thảo luận
     * POST /api/v1/discussion/comment
     */
    comment = expressAsyncHandler(async (req: Request, res: Response) => {
        const { content, discussionId } = req.body;
        const { _id } = req.user;

        if (!content || !discussionId) {
            throw new AppError("Content and discussionId are required", httpCode.BAD_REQUEST, "error");
        }
        
        const discussion = await Discussion.findById(discussionId)
            .populate("author", "username avtImage");
            
        if (!discussion) {
            throw new AppError("Discussion not found", httpCode.NOT_FOUND, "error");
        }
        
        const discussionObj = discussion.toObject();
        
        // Khởi tạo bình luận mới trong DB
        const comment = await Comment.create({
            author: _id,
            content,
            discussionId,
        });
        
        const responseData = {
            discussion: {
                ...discussionObj
            },
            comment,
        };

        sendResponse(res, "success", "Comment created successfully", httpCode.OK, responseData);
    });
        
    /**
     * Lấy toàn bộ bình luận của một bài thảo luận cụ thể kèm theo thông tin bài viết đó
     * GET /api/v1/discussion/:discussionId/comments
     */
    getCommentByDiscussion = expressAsyncHandler(async (req: Request, res: Response) => {
        const { discussionId } = req.params;
    
        if (!discussionId) {
            throw new AppError("Discussion ID is required", httpCode.BAD_REQUEST, "error");
        }
    
        const discussion = await Discussion.findById(discussionId)
            .populate("author", "-password");
    
        if (!discussion) {
            throw new AppError("Discussion not found", httpCode.NOT_FOUND, "error");
        }
    
        // Lấy tất cả comment của bài thảo luận, sắp xếp theo thời gian tăng dần
        const comments = await Comment.find({ discussionId })
            .populate("author", "-password")
            .sort({ createdAt: 1 });
    
        const discussionObj = discussion.toObject();
    
        const responseData = {
            discussion: {
                ...discussionObj,
                likeCount: discussion.favourite?.length || 0,
                commentCount: comments.length,
            },
            comments,
        };
    
        sendResponse(res, "success", "Fetched discussion details and comments successfully", httpCode.OK, responseData);
    });    
    
    /**
     * Chỉnh sửa bình luận (chỉ tác giả mới được sửa)
     * PUT /api/v1/discussion/comment/:id
     */
    editComment = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { content } = req.body;
        const { _id } = req.user;
    
        if (!content) {
            throw new AppError("Content is required", httpCode.BAD_REQUEST, "error");
        }
    
        const comment = await Comment.findById(id);
        if (!comment) {
            throw new AppError("Comment not found", httpCode.NOT_FOUND, "error");
        }
    
        // Kiểm tra quyền sở hữu bình luận
        if (comment.author.toString() !== _id) {
            throw new AppError("You are not allowed to edit this comment", httpCode.FORBIDDEN, "error");
        }
    
        comment.content = content;
        await comment.save();
    
        sendResponse(res, "success", "Comment updated successfully", httpCode.OK, comment);
    });
    
    /**
     * Xóa bình luận (chỉ tác giả mới được xóa)
     * DELETE /api/v1/discussion/comment/:id
     */
    deleteComment = expressAsyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { _id } = req.user as { _id: string };
    
        const comment = await Comment.findById(id);
        if (!comment) {
            throw new AppError("Comment not found", httpCode.NOT_FOUND, "error");
        }
    
        // Kiểm tra quyền sở hữu bình luận
        if (comment.author.toString() !== _id) {
            throw new AppError("You are not allowed to delete this comment", httpCode.FORBIDDEN, "error");
        }
    
        await comment.deleteOne();
    
        sendResponse(res, "success", "Comment deleted successfully", httpCode.OK, null);
    });
    
}

export default new DiscussionController()