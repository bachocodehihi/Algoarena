/**
 * Enum các HTTP status code dùng trong toàn dự án
 * Thay vì dùng số cứng (200, 404...), dùng enum để code rõ ràng hơn
 */
export enum httpCode {
  OK = 200,                    // Request thành công
  BAD_REQUEST = 400,           // Dữ liệu gửi lên không hợp lệ
  UNAUTHORIZED = 401,          // Chưa xác thực / token không hợp lệ
  FORBIDDEN = 403,             // Không có quyền truy cập
  NOT_FOUND = 404,             // Không tìm thấy tài nguyên
  REQUEST_TIMEOUT = 408,       // Timeout
  INTERNAL_SERVER_ERROR = 500, // Lỗi server không xác định
  BAD_GATEWAY = 502,           // Lỗi gateway
  SERVICE_UNAVAILABLE = 503,   // Service không khả dụng
}

/** Tên ngắn gọn của từng HTTP code */
export const httpCodeMessage = {
  [httpCode.OK]: "OK",
  [httpCode.BAD_REQUEST]: "Bad Request",
  [httpCode.UNAUTHORIZED]: "Unauthorized",
  [httpCode.FORBIDDEN]: "Forbidden",
  [httpCode.NOT_FOUND]: "Not Found",
  [httpCode.REQUEST_TIMEOUT]: "Request Timeout",
  [httpCode.INTERNAL_SERVER_ERROR]: "Internal Server Error",
  [httpCode.BAD_GATEWAY]: "Bad Gateway",
  [httpCode.SERVICE_UNAVAILABLE]: "Service Unavailable",
};

/** Mô tả chi tiết của từng HTTP code */
export const httpCodeDescription = {
  [httpCode.OK]: "The request has succeeded.",
  [httpCode.BAD_REQUEST]: "The server could not understand the request due to invalid syntax.",
  [httpCode.UNAUTHORIZED]: "The client must authenticate itself to get the requested response.",
  [httpCode.FORBIDDEN]: "The client does not have access rights to the content.",
  [httpCode.NOT_FOUND]: "The server can not find the requested resource.",
  [httpCode.REQUEST_TIMEOUT]: "The server timed out waiting for the request.",
  [httpCode.INTERNAL_SERVER_ERROR]: "The server has encountered a situation it doesn't know how to handle.",
  [httpCode.BAD_GATEWAY]: "The server was acting as a gateway or proxy and received an invalid response from the upstream server.",
  [httpCode.SERVICE_UNAVAILABLE]: "The server is not ready to handle the request.",
};